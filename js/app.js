/**
 * Block Flow - Main Application Controller
 * ============================================
 */

class BlockFlowApp {
    constructor() {
        this.currentPage = 'control-panel';
        this.currentDate = new Date();
        this.isLoading = true;
        
        this.init();
    }

    async init() {
        try {
            // Initialize storage first
            await this.initializeStorage();
            
            // Setup event listeners
            this.setupEventListeners();
            
            // Initialize components
            this.initializeComponents();
            
            // Setup notifications
            this.setupNotifications();
            
            // Auto-save setup
            this.setupAutoSave();
            
            // Hide loading screen
            this.hideLoadingScreen();
            
        } catch (error) {
            console.error('Failed to initialize app:', error);
            this.showToast('فشل في تحميل التطبيق', 'error');
        }
    }

    async initializeStorage() {
        // Initialize storage system
        if (typeof StorageManager !== 'undefined') {
            this.storage = new StorageManager();
            await this.storage.init();
        }
    }

    setupEventListeners() {
        // Navigation tabs
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.preventDefault();
                const page = tab.dataset.page;
                this.navigateToPage(page);
            });
        });

        // Modal close buttons
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => {
                this.closeModal();
            });
        });

        // Click outside modal to close
        document.getElementById('modal-overlay').addEventListener('click', (e) => {
            if (e.target.id === 'modal-overlay') {
                this.closeModal();
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
            }
            
            // Ctrl/Cmd + S for quick save
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                this.quickSave();
            }
        });

        // Handle online/offline status
        window.addEventListener('online', () => {
            this.showToast('تم الاتصال بالإنترنت', 'success');
        });

        window.addEventListener('offline', () => {
            this.showToast('تم فقد الاتصال بالإنترنت', 'warning');
        });
    }

    initializeComponents() {
        // Initialize page controllers
        if (typeof ControlPanelController !== 'undefined') {
            this.controlPanel = new ControlPanelController();
        }
        
        if (typeof EndDayController !== 'undefined') {
            this.endDay = new EndDayController();
        }
        
        if (typeof SettingsController !== 'undefined') {
            this.settings = new SettingsController();
        }
        
        if (typeof NotificationManager !== 'undefined') {
            this.notifications = new NotificationManager();
        }
    }

    setupNotifications() {
        // Check for daily reminder at 9 PM
        this.checkDailyReminder();
        
        // Set interval to check every hour
        setInterval(() => {
            this.checkDailyReminder();
        }, 3600000); // 1 hour
    }

    checkDailyReminder() {
        const now = new Date();
        const hour = now.getHours();
        const isAfter9PM = hour >= 21;
        
        if (isAfter9PM) {
            const today = DateUtils.formatDate(now);
            const todayData = this.storage?.getDayData(today);
            
            // If no data recorded for today or day not ended
            if (!todayData || !todayData.dayEnded) {
                this.showDailyReminder();
            }
        }
    }

    showDailyReminder() {
        if (typeof NotificationManager !== 'undefined') {
            this.notifications.showReminder('تذكير: لم يتم إغلاق اليوم بعد', 
                'الرجاء إنهاء يوم العمل قبل الساعة 12 ليلاً');
        }
    }

    setupAutoSave() {
        // Auto-save every hour
        setInterval(() => {
            this.autoSave();
        }, 3600000); // 1 hour
    }

    autoSave() {
        try {
            if (this.storage) {
                this.storage.performAutoSave();
                this.showToast('تم الحفظ التلقائي', 'success');
            }
        } catch (error) {
            console.error('Auto-save failed:', error);
        }
    }

    quickSave() {
        this.autoSave();
    }

    navigateToPage(pageName) {
        if (pageName === this.currentPage) return;

        // Update tabs
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.getElementById(`tab-${pageName}`).classList.add('active');

        // Update pages
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
        });
        document.getElementById(`${pageName}-page`).classList.add('active');

        this.currentPage = pageName;

        // Trigger page-specific initialization
        this.onPageChange(pageName);
    }

    onPageChange(pageName) {
        switch (pageName) {
            case 'control-panel':
                this.controlPanel?.onPageShow();
                break;
            case 'end-day':
                this.endDay?.onPageShow();
                break;
            case 'settings':
                this.settings?.onPageShow();
                break;
        }
    }

    showModal(modalId) {
        const overlay = document.getElementById('modal-overlay');
        const modal = document.getElementById(modalId);
        
        if (overlay && modal) {
            overlay.classList.add('show');
            modal.style.display = 'block';
            
            // Focus first input
            const firstInput = modal.querySelector('input, select, button');
            if (firstInput) {
                setTimeout(() => firstInput.focus(), 100);
            }
        }
    }

    closeModal() {
        const overlay = document.getElementById('modal-overlay');
        const modals = document.querySelectorAll('.modal');
        
        overlay.classList.remove('show');
        modals.forEach(modal => {
            modal.style.display = 'none';
        });
    }

    showToast(message, type = 'info', duration = 3000) {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <span>${message}</span>
        `;

        container.appendChild(toast);

        // Auto remove
        setTimeout(() => {
            if (toast.parentNode) {
                toast.style.opacity = '0';
                setTimeout(() => {
                    if (toast.parentNode) {
                        toast.parentNode.removeChild(toast);
                    }
                }, 300);
            }
        }, duration);
    }

    hideLoadingScreen() {
        const loadingScreen = document.getElementById('loading-screen');
        const appContainer = document.getElementById('app-container');
        
        if (loadingScreen) {
            loadingScreen.classList.add('hidden');
        }
        
        if (appContainer) {
            appContainer.classList.remove('hidden');
        }
        
        this.isLoading = false;
    }

    // Utility methods
    formatNumber(number) {
        return new Intl.NumberFormat('ar-SA').format(number);
    }

    formatDate(date) {
        return DateUtils.formatDate(date);
    }

    // Export app instance
    getInstance() {
        return this;
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.blockFlowApp = new BlockFlowApp();
});

// Handle app visibility changes
document.addEventListener('visibilitychange', () => {
    if (!document.hidden && window.blockFlowApp) {
        // App became visible, refresh data
        if (window.blockFlowApp.controlPanel) {
            window.blockFlowApp.controlPanel.refreshData();
        }
    }
});

// Handle before unload to save data
window.addEventListener('beforeunload', (e) => {
    if (window.blockFlowApp && window.blockFlowApp.storage) {
        window.blockFlowApp.storage.performAutoSave();
    }
});

// Global utility functions
window.AppUtils = {
    showToast: (message, type) => {
        if (window.blockFlowApp) {
            window.blockFlowApp.showToast(message, type);
        }
    },
    
    showModal: (modalId) => {
        if (window.blockFlowApp) {
            window.blockFlowApp.showModal(modalId);
        }
    },
    
    closeModal: () => {
        if (window.blockFlowApp) {
            window.blockFlowApp.closeModal();
        }
    },
    
    formatNumber: (number) => {
        if (window.blockFlowApp) {
            return window.blockFlowApp.formatNumber(number);
        }
        return number;
    }
};