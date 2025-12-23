/**
 * Control Panel Controller - Main Dashboard
 * ============================================
 */

class ControlPanelController {
    constructor() {
        this.updateInterval = null;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.startAutoUpdate();
    }

    setupEventListeners() {
        // No specific event listeners for control panel
        // Data updates are handled through storage events
    }

    startAutoUpdate() {
        // Update every 30 seconds
        this.updateInterval = setInterval(() => {
            this.refreshData();
        }, 30000);
    }

    stopAutoUpdate() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }
    }

    onPageShow() {
        this.refreshData();
        this.updateDateTime();
    }

    refreshData() {
        if (!window.blockFlowApp?.storage) return;

        this.updateDateTime();
        this.updateMaterialsDisplay();
        this.updateGeneratorDisplay();
    }

    updateDateTime() {
        const now = new Date();
        const dayNameElement = document.getElementById('day-name');
        const currentDateElement = document.getElementById('current-date');

        if (dayNameElement) {
            dayNameElement.textContent = DateUtils.getDayName(now);
        }

        if (currentDateElement) {
            currentDateElement.textContent = this.formatDateDisplay(now);
        }
    }

    formatDateDisplay(date) {
        const day = date.getDate();
        const month = DateUtils.getMonthName(date);
        const year = date.getFullYear();
        
        return `${day} ${month} ${year}`;
    }

    updateMaterialsDisplay() {
        const storage = window.blockFlowApp.storage;
        
        // Update cement bags
        this.updateCementDisplay(storage.data.materials.cementBags);
        
        // Update quarry date
        this.updateQuarryDisplay(storage.data.materials.lastQuarryDate);
        
        // Update stone date
        this.updateStoneDisplay(storage.data.materials.lastStoneDate);
    }

    updateCementDisplay(count) {
        const element = document.getElementById('cement-bags-count');
        if (element) {
            element.textContent = AppUtils.formatNumber(count);
            
            // Add visual indicator for low stock
            if (count < 50) {
                element.parentElement.classList.add('low-stock');
            } else {
                element.parentElement.classList.remove('low-stock');
            }
        }
    }

    updateQuarryDisplay(lastDate) {
        const element = document.getElementById('last-quarry-date');
        if (element) {
            if (lastDate) {
                const daysSince = DateUtils.getDaysBetween(lastDate, new Date());
                element.textContent = AppUtils.formatNumber(daysSince);
                
                // Change color based on days
                if (daysSince > 7) {
                    element.style.color = 'var(--danger-color)';
                } else if (daysSince > 3) {
                    element.style.color = 'var(--warning-color)';
                } else {
                    element.style.color = 'var(--success-color)';
                }
            } else {
                element.textContent = '-';
                element.style.color = 'var(--text-light)';
            }
        }
    }

    updateStoneDisplay(lastDate) {
        const element = document.getElementById('last-stone-date');
        if (element) {
            if (lastDate) {
                const daysSince = DateUtils.getDaysBetween(lastDate, new Date());
                element.textContent = AppUtils.formatNumber(daysSince);
                
                // Change color based on days
                if (daysSince > 7) {
                    element.style.color = 'var(--danger-color)';
                } else if (daysSince > 3) {
                    element.style.color = 'var(--warning-color)';
                } else {
                    element.style.color = 'var(--success-color)';
                }
            } else {
                element.textContent = '-';
                element.style.color = 'var(--text-light)';
            }
        }
    }

    updateGeneratorDisplay() {
        const storage = window.blockFlowApp.storage;
        
        // Update diesel hours
        this.updateDieselHours(storage.data.generator.hoursSinceDiesel);
        
        // Update oil hours
        this.updateOilHours(storage.data.generator.hoursSinceOil);
    }

    updateDieselHours(hours) {
        const element = document.getElementById('genset-diesel-hours');
        const progressBar = document.getElementById('diesel-progress');
        
        if (element) {
            element.textContent = AppUtils.formatNumber(hours) + ' ساعة';
        }
        
        if (progressBar) {
            const percentage = Math.min(100, (hours / 200) * 100);
            progressBar.style.width = percentage + '%';
            progressBar.className = 'progress-fill ' + this.getProgressClass(hours, 200);
        }
    }

    updateOilHours(hours) {
        const element = document.getElementById('genset-oil-hours');
        const progressBar = document.getElementById('oil-progress');
        
        if (element) {
            element.textContent = AppUtils.formatNumber(hours) + ' ساعة';
        }
        
        if (progressBar) {
            const percentage = Math.min(100, (hours / 200) * 100);
            progressBar.style.width = percentage + '%';
            progressBar.className = 'progress-fill oil-progress ' + this.getProgressClass(hours, 200);
        }
    }

    getProgressClass(current, max) {
        const ratio = current / max;
        
        if (ratio <= 0.25) return 'progress-green';
        if (ratio <= 0.5) return 'progress-yellow';
        if (ratio <= 0.75) return 'progress-orange';
        return 'progress-red';
    }

    // Get summary statistics
    getSummary() {
        if (!window.blockFlowApp?.storage) return null;
        
        const storage = window.blockFlowApp.storage;
        const today = DateUtils.formatDate(new Date());
        const weekStart = DateUtils.formatDate(DateUtils.getWeekStart(new Date()));
        const monthStart = DateUtils.formatDate(DateUtils.getMonthStart(new Date()));
        
        return {
            today: this.getDaySummary(today),
            week: this.getPeriodSummary(weekStart, today),
            month: this.getPeriodSummary(monthStart, today),
            materials: storage.data.materials,
            generator: storage.data.generator
        };
    }

    getDaySummary(date) {
        if (!window.blockFlowApp?.storage) return null;
        
        const dayData = window.blockFlowApp.storage.getDayData(date);
        const blocks = dayData.blocks || {};
        
        const totalGoodBlocks = 
            (blocks['4']?.good || 0) + 
            (blocks['6']?.good || 0) + 
            (blocks['8']?.good || 0);
        
        return {
            blocksProduced: totalGoodBlocks,
            cementUsed: dayData.cementUsed || 0,
            gensetHours: dayData.gensetHours || 0,
            dayEnded: dayData.dayEnded
        };
    }

    getPeriodSummary(startDate, endDate) {
        if (!window.blockFlowApp?.storage) return null;
        
        const stats = window.blockFlowApp.storage.getStatistics(startDate, endDate);
        
        const totalBlocks = 
            stats.blocks['4'].good + 
            stats.blocks['6'].good + 
            stats.blocks['8'].good;
        
        return {
            totalBlocks,
            cementUsed: stats.cement.used,
            cementLoaded: stats.cement.loaded,
            dieselLiters: stats.diesel.totalLiters,
            gensetHours: stats.diesel.totalHours
        };
    }

    // Check for alerts and warnings
    checkAlerts() {
        const alerts = [];
        const storage = window.blockFlowApp?.storage;
        
        if (!storage) return alerts;

        // Low cement warning
        if (storage.data.materials.cementBags < 50) {
            alerts.push({
                type: 'warning',
                title: 'مخزون أسمنت منخفض',
                message: `الكمية المتاحة: ${AppUtils.formatNumber(storage.data.materials.cementBags)} كيس`,
                action: 'قم بشراء أسمنت إضافي'
            });
        }

        // Generator maintenance alerts
        if (storage.data.generator.hoursSinceOil >= 180) {
            alerts.push({
                type: 'danger',
                title: 'صيانة زيت المولدة مطلوبة',
                message: `عدد الساعات: ${AppUtils.formatNumber(storage.data.generator.hoursSinceOil)} ساعة`,
                action: 'قم بتبديل زيت المولدة'
            });
        } else if (storage.data.generator.hoursSinceOil >= 150) {
            alerts.push({
                type: 'warning',
                title: 'صيانة زيت المولدة قريبة',
                message: `عدد الساعات: ${AppUtils.formatNumber(storage.data.generator.hoursSinceOil)} ساعة`,
                action: 'خطط لتبديل زيت المولدة قريباً'
            });
        }

        // Check if day is ended
        const today = DateUtils.formatDate(new Date());
        const todayData = storage.getDayData(today);
        const now = new Date();
        
        if (!todayData.dayEnded && now.getHours() >= 21) {
            alerts.push({
                type: 'info',
                title: 'تذكير: إغلاق اليوم',
                message: 'لم يتم إغلاق يوم العمل بعد',
                action: 'اضغط على تبويب "إغلاق اليوم" لتسجيل البيانات'
            });
        }

        return alerts;
    }

    // Show alerts in UI
    displayAlerts() {
        const alerts = this.checkAlerts();
        
        // Remove existing alerts
        document.querySelectorAll('.alert-banner').forEach(alert => alert.remove());
        
        // Add new alerts
        alerts.forEach(alert => {
            const alertElement = this.createAlertElement(alert);
            document.body.appendChild(alertElement);
        });
    }

    createAlertElement(alert) {
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert-banner alert-${alert.type}`;
        alertDiv.innerHTML = `
            <div class="alert-content">
                <strong>${alert.title}</strong>
                <p>${alert.message}</p>
                <small>${alert.action}</small>
            </div>
            <button class="alert-close" onclick="this.parentElement.remove()">×</button>
        `;
        
        return alertDiv;
    }

    // Cleanup
    destroy() {
        this.stopAutoUpdate();
    }
}

// Add CSS for alerts
const alertStyles = `
.alert-banner {
    position: fixed;
    top: 20px;
    left: 50%;
    transform: translateX(-50%);
    background: white;
    border-radius: 8px;
    padding: 16px 20px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    z-index: 1000;
    max-width: 90%;
    display: flex;
    align-items: center;
    gap: 16px;
    border-right: 4px solid var(--primary-color);
}

.alert-warning { border-right-color: var(--warning-color); }
.alert-danger { border-right-color: var(--danger-color); }
.alert-info { border-right-color: var(--info-color); }
.alert-success { border-right-color: var(--success-color); }

.alert-content strong {
    display: block;
    margin-bottom: 4px;
    color: var(--text-primary);
}

.alert-content p {
    margin: 0 0 4px 0;
    color: var(--text-secondary);
}

.alert-content small {
    color: var(--text-light);
}

.alert-close {
    background: none;
    border: none;
    font-size: 20px;
    cursor: pointer;
    color: var(--text-light);
    padding: 0;
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
}

.alert-close:hover {
    background: #f5f5f5;
    color: var(--danger-color);
}

@media (min-width: 768px) {
    .alert-banner {
        max-width: 400px;
        left: auto;
        right: 270px;
        transform: none;
    }
}
`;

// Inject styles
const styleSheet = document.createElement('style');
styleSheet.textContent = alertStyles;
document.head.appendChild(styleSheet);