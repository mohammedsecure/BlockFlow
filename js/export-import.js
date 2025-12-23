/**
 * Export Import Manager - Data Export and Import Utilities
 * ============================================
 */

class ExportImportManager {
    constructor() {
        this.version = '1.0';
        this.supportedFormats = ['json', 'csv'];
        this.init();
    }

    init() {
        // Setup auto export if enabled
        this.setupAutoExport();
    }

    setupAutoExport() {
        // Check if auto export is enabled
        const settings = JSON.parse(localStorage.getItem('blockflow_settings') || '{}');
        
        if (settings.autoExportWeekly) {
            // Schedule weekly export (every Saturday at 11 PM)
            this.scheduleWeeklyExport();
        }
    }

    scheduleWeeklyExport() {
        const now = new Date();
        const saturday = new Date();
        
        // Find next Saturday
        const daysUntilSaturday = (6 - now.getDay()) % 7;
        saturday.setDate(now.getDate() + daysUntilSaturday);
        saturday.setHours(23, 0, 0, 0);
        
        // If today is Saturday and past 11 PM, schedule for next week
        if (now.getDay() === 6 && now.getHours() >= 23) {
            saturday.setDate(saturday.getDate() + 7);
        }
        
        const delay = saturday - now;
        
        setTimeout(() => {
            this.performWeeklyExport();
            // Schedule next week
            setInterval(() => {
                this.performWeeklyExport();
            }, 7 * 24 * 60 * 60 * 1000); // Weekly
        }, delay);
    }

    async performWeeklyExport() {
        try {
            const weekStart = DateUtils.formatDate(DateUtils.getWeekStart(new Date()));
            const weekEnd = DateUtils.formatDate(DateUtils.getWeekEnd(new Date()));
            
            const data = window.blockFlowApp?.storage?.exportData(weekStart, weekEnd);
            if (!data) return;
            
            const filename = `BlockFlow_Auto_Week_${weekStart}_to_${weekEnd}`;
            
            // Store in localStorage for backup (could be extended to cloud storage)
            const backupData = {
                filename,
                data,
                exportedAt: new Date().toISOString(),
                type: 'auto-weekly'
            };
            
            const backups = JSON.parse(localStorage.getItem('blockflow_auto_backups') || '[]');
            backups.push(backupData);
            
            // Keep only last 10 backups
            if (backups.length > 10) {
                backups.splice(0, backups.length - 10);
            }
            
            localStorage.setItem('blockflow_auto_backups', JSON.stringify(backups));
            
            AppUtils.showToast('تم التصدير الأسبوعي التلقائي', 'success');
            
        } catch (error) {
            console.error('Auto export failed:', error);
        }
    }

    // Advanced export with filtering
    exportFilteredData(filters) {
        const {
            startDate,
            endDate,
            includeBlocks = true,
            includeMaterials = true,
            includeGenerator = true,
            minBlocks = 0,
            format = 'json'
        } = filters;

        if (!window.blockFlowApp?.storage) return null;

        const storage = window.blockFlowApp.storage;
        const dates = storage.getDateRange(startDate, endDate);
        const filteredData = {
            version: this.version,
            exportedAt: new Date().toISOString(),
            filters,
            data: {}
        };

        dates.forEach(date => {
            const dayData = storage.getDayData(date);
            
            // Apply filters
            let include = true;
            
            if (minBlocks > 0) {
                const totalBlocks = this.getTotalBlocks(dayData);
                if (totalBlocks < minBlocks) {
                    include = false;
                }
            }

            if (include) {
                filteredData.data[date] = this.filterDayData(dayData, filters);
            }
        });

        return filteredData;
    }

    filterDayData(dayData, filters) {
        const filtered = { ...dayData };

        if (!filters.includeBlocks) {
            delete filtered.blocks;
        }

        if (!filters.includeMaterials) {
            delete filtered.cementUsed;
            delete filtered.cementBought;
            delete filtered.quarryTrucks;
            delete filtered.stoneTrucks;
        }

        if (!filters.includeGenerator) {
            delete filtered.gensetHours;
            delete filtered.dieselRefill;
            delete filtered.dieselLiters;
            delete filtered.oilChange;
        }

        return filtered;
    }

    getTotalBlocks(dayData) {
        if (!dayData.blocks) return 0;
        
        return ['4', '6', '8'].reduce((total, size) => {
            const blockData = dayData.blocks[size];
            return total + (blockData?.good || 0) + (blockData?.bad || 0);
        }, 0);
    }

    // Import with advanced conflict resolution
    async importWithResolution(file, resolutionStrategy = 'ask') {
        try {
            const content = await this.readFileContent(file);
            const importedData = JSON.parse(content);

            // Validate import data
            if (!this.validateImportData(importedData)) {
                throw new Error('Invalid data format');
            }

            const storage = window.blockFlowApp?.storage;
            if (!storage) return null;

            const conflicts = [];
            const imported = importedData.data || {};
            const changes = {
                materials: {
                    cementBags: 0,
                    lastQuarryDate: null,
                    lastStoneDate: null
                },
                generator: {
                    hoursSinceDiesel: 0,
                    hoursSinceOil: 0
                }
            };

            // Process each day
            for (const date of Object.keys(imported).sort()) {
                const existing = storage.getDayData(date);
                const incoming = imported[date];

                // Check for conflicts
                if (existing.dayEnded && this.hasSignificantData(existing)) {
                    if (this.isDifferent(existing, incoming)) {
                        if (resolutionStrategy === 'ask') {
                            conflicts.push({ date, existing, incoming });
                            continue;
                        } else if (resolutionStrategy === 'keep-local') {
                            continue;
                        }
                        // 'replace' continues to import
                    }
                }

                // Calculate material changes
                this.calculateMaterialChanges(existing, incoming, changes);

                // Import the day
                storage.data.days[date] = incoming;
            }

            // Apply material changes
            this.applyMaterialChanges(changes);

            // Save data
            await storage.saveData();

            return {
                success: true,
                conflicts,
                importedCount: Object.keys(imported).length - conflicts.length
            };

        } catch (error) {
            console.error('Import error:', error);
            throw error;
        }
    }

    validateImportData(data) {
        // Basic validation
        if (!data || typeof data !== 'object') return false;
        if (!data.version || !data.data) return false;
        if (typeof data.data !== 'object') return false;

        // Validate day data structure
        for (const [date, dayData] of Object.entries(data.data)) {
            if (!this.validateDayData(dayData)) {
                console.warn(`Invalid data for date: ${date}`);
                return false;
            }
        }

        return true;
    }

    validateDayData(dayData) {
        // Required fields
        if (!dayData.date) return false;
        
        // Validate numeric fields
        const numericFields = ['cementUsed', 'cementBought', 'quarryTrucks', 'stoneTrucks', 'gensetHours'];
        for (const field of numericFields) {
            if (dayData[field] !== undefined && typeof dayData[field] !== 'number') {
                return false;
            }
        }

        // Validate blocks structure
        if (dayData.blocks) {
            for (const [size, blocks] of Object.entries(dayData.blocks)) {
                if (!['4', '6', '8'].includes(size)) return false;
                if (typeof blocks !== 'object' || blocks === null) return false;
                if (typeof blocks.good !== 'number' || typeof blocks.bad !== 'number') {
                    return false;
                }
            }
        }

        return true;
    }

    calculateMaterialChanges(existing, incoming, changes) {
        // Cement changes
        changes.materials.cementBags += (incoming.cementBought || 0) - (existing.cementBought || 0);
        changes.materials.cementBags -= (incoming.cementUsed || 0) - (existing.cementUsed || 0);

        // Quarry/Stone dates
        if ((incoming.quarryTrucks || 0) > 0) {
            changes.materials.lastQuarryDate = incoming.date;
        }
        if ((incoming.stoneTrucks || 0) > 0) {
            changes.materials.lastStoneDate = incoming.date;
        }

        // Generator hours
        if (incoming.dieselRefill) {
            changes.generator.hoursSinceDiesel = incoming.gensetHoursAfterRefill || 0;
        } else {
            changes.generator.hoursSinceDiesel += (incoming.gensetHours || 0) - (existing.gensetHours || 0);
        }

        changes.generator.hoursSinceOil += (incoming.gensetHours || 0) - (existing.gensetHours || 0);

        // Reset oil hours if oil change occurred
        if (incoming.oilChange && !existing.oilChange) {
            changes.generator.hoursSinceOil = 0;
        }
    }

    applyMaterialChanges(changes) {
        const storage = window.blockFlowApp?.storage;
        if (!storage) return;

        // Apply cement changes
        storage.data.materials.cementBags = Math.max(0, 
            storage.data.materials.cementBags + changes.materials.cementBags
        );

        // Update dates
        if (changes.materials.lastQuarryDate) {
            storage.data.materials.lastQuarryDate = changes.materials.lastQuarryDate;
        }
        if (changes.materials.lastStoneDate) {
            storage.data.materials.lastStoneDate = changes.materials.lastStoneDate;
        }

        // Update generator hours
        storage.data.generator.hoursSinceDiesel = Math.max(0, 
            storage.data.generator.hoursSinceDiesel + changes.generator.hoursSinceDiesel
        );
        storage.data.generator.hoursSinceOil = Math.max(0, 
            storage.data.generator.hoursSinceOil + changes.generator.hoursSinceOil
        );
    }

    hasSignificantData(dayData) {
        return (
            (dayData.cementUsed || 0) > 0 ||
            (dayData.cementBought || 0) > 0 ||
            (dayData.quarryTrucks || 0) > 0 ||
            (dayData.stoneTrucks || 0) > 0 ||
            (dayData.gensetHours || 0) > 0 ||
            dayData.dieselRefill ||
            dayData.oilChange ||
            this.getTotalBlocks(dayData) > 0
        );
    }

    isDifferent(data1, data2) {
        const keys = ['cementUsed', 'cementBought', 'quarryTrucks', 'stoneTrucks', 
                     'gensetHours', 'dieselRefill', 'dieselLiters', 'oilChange'];
        
        // Check simple fields
        for (const key of keys) {
            if ((data1[key] || 0) !== (data2[key] || 0)) {
                return true;
            }
        }

        // Check blocks
        for (const size of ['4', '6', '8']) {
            const b1 = data1.blocks?.[size] || { good: 0, bad: 0 };
            const b2 = data2.blocks?.[size] || { good: 0, bad: 0 };
            
            if (b1.good !== b2.good || b1.bad !== b2.bad) {
                return true;
            }
        }

        return false;
    }

    // Data compression for large exports
    compressData(data) {
        // Simple compression by removing redundant data
        const compressed = {
            v: this.version,
            t: data.exportedAt,
            d: {}
        };

        // Abbreviate field names
        const fieldMap = {
            'cementUsed': 'cu',
            'cementBought': 'cb',
            'quarryTrucks': 'qt',
            'stoneTrucks': 'st',
            'gensetHours': 'gh',
            'dieselRefill': 'dr',
            'dieselLiters': 'dl',
            'gensetHoursAfterRefill': 'ga',
            'oilChange': 'oc',
            'dayEnded': 'de',
            'lastModified': 'lm'
        };

        Object.keys(data.data).forEach(date => {
            const day = data.data[date];
            const compressedDay = {};

            Object.keys(fieldMap).forEach(field => {
                if (day[field] !== undefined && day[field] !== 0 && day[field] !== false) {
                    compressedDay[fieldMap[field]] = day[field];
                }
            });

            // Compress blocks
            if (day.blocks) {
                const compressedBlocks = {};
                ['4', '6', '8'].forEach(size => {
                    if (day.blocks[size]) {
                        const block = day.blocks[size];
                        if (block.good > 0 || block.bad > 0) {
                            compressedBlocks[size] = [block.good, block.bad];
                        }
                    }
                });
                if (Object.keys(compressedBlocks).length > 0) {
                    compressedDay.b = compressedBlocks;
                }
            }

            if (Object.keys(compressedDay).length > 0) {
                compressed.d[date] = compressedDay;
            }
        });

        return compressed;
    }

    decompressData(compressed) {
        const decompressed = {
            version: compressed.v,
            exportedAt: compressed.t,
            data: {}
        };

        const reverseFieldMap = {
            'cu': 'cementUsed',
            'cb': 'cementBought',
            'qt': 'quarryTrucks',
            'st': 'stoneTrucks',
            'gh': 'gensetHours',
            'dr': 'dieselRefill',
            'dl': 'dieselLiters',
            'ga': 'gensetHoursAfterRefill',
            'oc': 'oilChange',
            'de': 'dayEnded',
            'lm': 'lastModified'
        };

        Object.keys(compressed.d).forEach(date => {
            const day = compressed.d[date];
            const decompressedDay = { date };

            Object.keys(day).forEach(key => {
                if (key === 'b') {
                    // Decompress blocks
                    decompressedDay.blocks = {};
                    Object.keys(day.b).forEach(size => {
                        decompressedDay.blocks[size] = {
                            good: day.b[size][0],
                            bad: day.b[size][1]
                        };
                    });
                } else if (reverseFieldMap[key]) {
                    decompressedDay[reverseFieldMap[key]] = day[key];
                }
            });

            decompressed.data[date] = decompressedDay;
        });

        return decompressed;
    }

    readFileContent(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = reject;
            reader.readAsText(file);
        });
    }

    // Export statistics
    getExportStats(data) {
        const dates = Object.keys(data.data || {});
        const stats = {
            totalDays: dates.length,
            dateRange: {
                start: dates.length > 0 ? Math.min(...dates) : null,
                end: dates.length > 0 ? Math.max(...dates) : null
            },
            totalBlocks: 0,
            totalCementUsed: 0,
            totalCementBought: 0,
            totalDieselLiters: 0,
            totalGensetHours: 0,
            oilChanges: 0,
            dieselRefills: 0
        };

        dates.forEach(date => {
            const day = data.data[date];
            
            stats.totalCementUsed += day.cementUsed || 0;
            stats.totalCementBought += day.cementBought || 0;
            stats.totalDieselLiters += day.dieselLiters || 0;
            stats.totalGensetHours += day.gensetHours || 0;
            stats.oilChanges += day.oilChange ? 1 : 0;
            stats.dieselRefills += day.dieselRefill ? 1 : 0;
            
            if (day.blocks) {
                ['4', '6', '8'].forEach(size => {
                    if (day.blocks[size]) {
                        stats.totalBlocks += day.blocks[size].good || 0;
                        stats.totalBlocks += day.blocks[size].bad || 0;
                    }
                });
            }
        });

        return stats;
    }
}

// Make it globally available
window.ExportImportManager = ExportImportManager;