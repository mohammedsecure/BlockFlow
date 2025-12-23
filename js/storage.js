/**
 * Storage Manager - Data Persistence Layer
 * ============================================
 */

class StorageManager {
    constructor() {
        this.STORAGE_KEYS = {
            DATA: 'blockflow_data',
            SETTINGS: 'blockflow_settings',
            LAST_EXPORT: 'blockflow_last_export',
            AUTO_SAVE: 'blockflow_auto_save'
        };
        
        this.data = {
            days: {},
            materials: {
                cementBags: 0,
                lastQuarryDate: null,
                lastStoneDate: null
            },
            generator: {
                hoursSinceDiesel: 0,
                hoursSinceOil: 0
            },
            lastModified: null
        };
        
        this.settings = {
            autoExportWeekly: true,
            autoSaveHourly: true,
            weekStartsOnMonday: true,
            language: 'ar'
        };
    }

    async init() {
        await this.loadData();
        await this.loadSettings();
        
        // Initialize default values if first time
        if (!this.data.lastModified) {
            await this.initializeDefaultData();
        }
        
        return true;
    }

    async initializeDefaultData() {
        const today = DateUtils.formatDate(new Date());
        
        // Set default cement bags (you can change this)
        this.data.materials.cementBags = 0;
        
        // Save initial state
        await this.saveData();
    }

    async loadData() {
        try {
            const stored = localStorage.getItem(this.STORAGE_KEYS.DATA);
            if (stored) {
                const parsedData = JSON.parse(stored);
                this.data = this.mergeData(this.data, parsedData);
            }
        } catch (error) {
            console.error('Error loading data:', error);
            this.showDataCorruptionAlert();
        }
    }

    async saveData() {
        try {
            this.data.lastModified = new Date().toISOString();
            localStorage.setItem(this.STORAGE_KEYS.DATA, JSON.stringify(this.data));
            return true;
        } catch (error) {
            console.error('Error saving data:', error);
            AppUtils.showToast('فشل في حفظ البيانات', 'error');
            return false;
        }
    }

    async loadSettings() {
        try {
            const stored = localStorage.getItem(this.STORAGE_KEYS.SETTINGS);
            if (stored) {
                this.settings = { ...this.settings, ...JSON.parse(stored) };
            }
        } catch (error) {
            console.error('Error loading settings:', error);
        }
    }

    async saveSettings() {
        try {
            localStorage.setItem(this.STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
            return true;
        } catch (error) {
            console.error('Error saving settings:', error);
            return false;
        }
    }

    // Day Data Operations
    getDayData(date) {
        return this.data.days[date] || this.createEmptyDayData(date);
    }

    setDayData(date, dayData) {
        this.data.days[date] = { ...this.createEmptyDayData(date), ...dayData };
        return this.saveData();
    }

    createEmptyDayData(date) {
        return {
            date: date,
            cementUsed: 0,
            cementBought: 0,
            quarryTrucks: 0,
            stoneTrucks: 0,
            gensetHours: 0,
            dieselRefill: false,
            dieselLiters: 0,
            gensetHoursAfterRefill: 0,
            oilChange: false,
            blocks: {
                '4': { good: 0, bad: 0 },
                '6': { good: 0, bad: 0 },
                '8': { good: 0, bad: 0 }
            },
            dayEnded: false,
            lastModified: null
        };
    }

    // Materials Management
    updateCementBags(used, bought) {
        if (typeof used === 'number' && used > 0) {
            this.data.materials.cementBags = Math.max(0, this.data.materials.cementBags - used);
        }
        
        if (typeof bought === 'number' && bought > 0) {
            this.data.materials.cementBags += bought;
        }
        
        return this.saveData();
    }

    updateQuarryDate(date) {
        this.data.materials.lastQuarryDate = date;
        return this.saveData();
    }

    updateStoneDate(date) {
        this.data.materials.lastStoneDate = date;
        return this.saveData();
    }

    // Generator Management
    updateGeneratorHours(hours, isAfterRefill = false) {
        if (isAfterRefill) {
            // Reset hours since diesel refill
            this.data.generator.hoursSinceDiesel = hours;
        } else {
            // Add to both counters
            this.data.generator.hoursSinceDiesel += hours;
            this.data.generator.hoursSinceOil += hours;
        }
        
        return this.saveData();
    }

    resetOilHours() {
        this.data.generator.hoursSinceOil = 0;
        return this.saveData();
    }

    resetDieselHours() {
        this.data.generator.hoursSinceDiesel = 0;
        return this.saveData();
    }

    // End Day Process
    async endDay(date, dayData) {
        const finalData = {
            ...dayData,
            dayEnded: true,
            lastModified: new Date().toISOString()
        };

        // Update materials based on day's activities
        await this.updateCementBags(dayData.cementUsed || 0, dayData.cementBought || 0);
        
        // Update generator hours
        if (dayData.dieselRefill && dayData.gensetHoursAfterRefill > 0) {
            // Handle the special case for diesel refill
            await this.updateGeneratorHours(dayData.gensetHoursAfterRefill || 0, true);
        } else {
            await this.updateGeneratorHours(dayData.gensetHours || 0);
        }
        
        // Reset oil hours if oil change happened
        if (dayData.oilChange) {
            await this.resetOilHours();
        }
        
        // Update quarry/stone dates
        if (dayData.quarryTrucks > 0) {
            await this.updateQuarryDate(date);
        }
        
        if (dayData.stoneTrucks > 0) {
            await this.updateStoneDate(date);
        }
        
        // Save day data
        return this.setDayData(date, finalData);
    }

    // Edit existing day (recalculation needed)
    async editDay(date, newData) {
        const oldData = this.getDayData(date);
        
        // Revert old calculations
        await this.revertDayCalculations(oldData);
        
        // Apply new data
        return this.endDay(date, newData);
    }

    async revertDayCalculations(dayData) {
        // Revert cement bags
        if (dayData.cementUsed > 0) {
            this.data.materials.cementBags += dayData.cementUsed;
        }
        if (dayData.cementBought > 0) {
            this.data.materials.cementBags -= dayData.cementBought;
        }
        
        // Revert generator hours
        if (dayData.dieselRefill && dayData.gensetHoursAfterRefill > 0) {
            this.data.generator.hoursSinceDiesel -= dayData.gensetHoursAfterRefill;
        } else {
            this.data.generator.hoursSinceDiesel -= (dayData.gensetHours || 0);
            this.data.generator.hoursSinceOil -= (dayData.gensetHours || 0);
        }
        
        // Ensure no negative values
        this.data.generator.hoursSinceDiesel = Math.max(0, this.data.generator.hoursSinceDiesel);
        this.data.generator.hoursSinceOil = Math.max(0, this.data.generator.hoursSinceOil);
    }

    // Recalculate subsequent days after edit
    async recalculateSubsequentDays(editedDate) {
        const dates = Object.keys(this.data.days).sort();
        const editedIndex = dates.indexOf(editedDate);
        
        if (editedIndex === -1) return;
        
        // Get the state after the edited day
        let currentCement = this.data.materials.cementBags;
        let currentDieselHours = this.data.generator.hoursSinceDiesel;
        let currentOilHours = this.data.generator.hoursSinceOil;
        
        // Process all subsequent days
        for (let i = editedIndex + 1; i < dates.length; i++) {
            const date = dates[i];
            const dayData = this.data.days[date];
            
            // Recalculate cement
            currentCement += (dayData.cementBought || 0);
            currentCement -= (dayData.cementUsed || 0);
            
            // Recalculate generator hours
            if (dayData.dieselRefill) {
                currentDieselHours = dayData.gensetHoursAfterRefill || 0;
            } else {
                currentDieselHours += (dayData.gensetHours || 0);
                currentOilHours += (dayData.gensetHours || 0);
            }
            
            if (dayData.oilChange) {
                currentOilHours = 0;
            }
        }
        
        // Update final state
        this.data.materials.cementBags = Math.max(0, currentCement);
        this.data.generator.hoursSinceDiesel = currentDieselHours;
        this.data.generator.hoursSinceOil = currentOilHours;
        
        await this.saveData();
    }

    // Get statistics
    getStatistics(startDate, endDate) {
        const dates = this.getDateRange(startDate, endDate);
        const stats = {
            cement: {
                loaded: 0,
                used: 0,
                remaining: this.data.materials.cementBags
            },
            stone: 0,
            quarry: 0,
            diesel: {
                totalLiters: 0,
                totalHours: 0
            },
            blocks: {
                '4': { good: 0, bad: 0 },
                '6': { good: 0, bad: 0 },
                '8': { good: 0, bad: 0 }
            },
            genset: {
                totalHours: 0,
                lastOilChange: null
            }
        };

        dates.forEach(date => {
            const dayData = this.getDayData(date);
            
            // Cement stats
            stats.cement.loaded += dayData.cementBought || 0;
            stats.cement.used += dayData.cementUsed || 0;
            
            // Materials
            stats.stone += dayData.stoneTrucks || 0;
            stats.quarry += dayData.quarryTrucks || 0;
            
            // Diesel
            if (dayData.dieselRefill) {
                stats.diesel.totalLiters += dayData.dieselLiters || 0;
            }
            stats.diesel.totalHours += dayData.gensetHours || 0;
            
            // Blocks
            ['4', '6', '8'].forEach(size => {
                if (dayData.blocks[size]) {
                    stats.blocks[size].good += dayData.blocks[size].good || 0;
                    stats.blocks[size].bad += dayData.blocks[size].bad || 0;
                }
            });
            
            // Genset
            stats.genset.totalHours += dayData.gensetHours || 0;
            if (dayData.oilChange) {
                stats.genset.lastOilChange = date;
            }
        });

        return stats;
    }

    getDateRange(startDate, endDate) {
        const dates = [];
        const start = new Date(startDate);
        const end = new Date(endDate);
        
        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            dates.push(DateUtils.formatDate(d));
        }
        
        return dates;
    }

    // Data import/export helpers
    exportData(startDate, endDate) {
        const dates = this.getDateRange(startDate, endDate);
        const exportData = {
            version: '1.0',
            exportedAt: new Date().toISOString(),
            dateRange: { start: startDate, end: endDate },
            data: {}
        };

        dates.forEach(date => {
            if (this.data.days[date]) {
                exportData.data[date] = this.data.days[date];
            }
        });

        return exportData;
    }

    importData(importedData, conflictResolution = 'ask') {
        const conflicts = [];
        const imported = importedData.data || {};
        
        Object.keys(imported).forEach(date => {
            const existing = this.getDayData(date);
            const incoming = imported[date];
            
            // Check for conflicts
            if (existing.dayEnded && this.hasData(existing)) {
                if (this.isDifferent(existing, incoming)) {
                    conflicts.push({ date, existing, incoming });
                }
            } else {
                // No conflict, import directly
                this.data.days[date] = incoming;
            }
        });

        if (conflicts.length > 0 && conflictResolution === 'ask') {
            return { conflicts, success: false };
        }

        // Handle conflicts based on resolution strategy
        if (conflicts.length > 0) {
            conflicts.forEach(conflict => {
                if (conflictResolution === 'replace') {
                    this.data.days[conflict.date] = conflict.incoming;
                }
                // 'keep' means keep existing, so do nothing
            });
        }

        this.saveData();
        return { conflicts: [], success: true };
    }

    hasData(dayData) {
        return (
            (dayData.cementUsed || 0) > 0 ||
            (dayData.cementBought || 0) > 0 ||
            (dayData.quarryTrucks || 0) > 0 ||
            (dayData.stoneTrucks || 0) > 0 ||
            (dayData.gensetHours || 0) > 0 ||
            dayData.dieselRefill ||
            dayData.oilChange ||
            Object.values(dayData.blocks).some(block => (block.good || 0) > 0 || (block.bad || 0) > 0)
        );
    }

    isDifferent(data1, data2) {
        const keys = ['cementUsed', 'cementBought', 'quarryTrucks', 'stoneTrucks', 
                     'gensetHours', 'dieselRefill', 'dieselLiters', 'oilChange'];
        
        return keys.some(key => (data1[key] || 0) !== (data2[key] || 0));
    }

    mergeData(defaultData, userData) {
        return {
            ...defaultData,
            ...userData,
            materials: { ...defaultData.materials, ...userData.materials },
            generator: { ...defaultData.generator, ...userData.generator },
            days: { ...defaultData.days, ...userData.days }
        };
    }

    showDataCorruptionAlert() {
        AppUtils.showToast('تلف في بيانات التطبيق، سيتم إعادة التهيئة', 'error');
        setTimeout(() => {
            localStorage.removeItem(this.STORAGE_KEYS.DATA);
            location.reload();
        }, 3000);
    }

    performAutoSave() {
        // This method is called periodically
        this.saveData();
    }

    // Get data size for display
    getDataSize() {
        try {
            const dataString = JSON.stringify(this.data);
            const sizeInBytes = new Blob([dataString]).size;
            return Math.round(sizeInBytes / 1024); // KB
        } catch (error) {
            return 0;
        }
    }

    // Get records count
    getRecordsCount() {
        return Object.keys(this.data.days).length;
    }
}