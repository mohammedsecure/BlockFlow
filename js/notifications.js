/**
 * Notification Manager - Browser Notifications and Alerts
 * ============================================
 */

class NotificationManager {
    constructor() {
        this.permission = 'default';
        this.activeNotifications = new Map();
        this.init();
    }

    async init() {
        // Check if browser supports notifications
        if ('Notification' in window) {
            this.permission = await this.requestPermission();
        }

        // Setup notification scheduling
        this.setupScheduledNotifications();
    }

    async requestPermission() {
        if ('Notification' in window && 'permission' in Notification) {
            if (Notification.permission === 'default') {
                return await Notification.requestPermission();
            }
            return Notification.permission;
        }
        return 'denied';
    }

    setupScheduledNotifications() {
        // Check for daily reminders every hour
        setInterval(() => {
            this.checkDailyReminders();
        }, 3600000);

        // Check immediately on initialization
        this.checkDailyReminders();
    }

    checkDailyReminders() {
        const now = new Date();
        const hour = now.getHours();

        // 9 PM reminder for ending the day
        if (hour === 21) {
            this.showDailyReminder();
        }

        // Check for low materials (every 4 hours)
        if (hour % 4 === 0) {
            this.checkMaterialAlerts();
        }

        // Check generator maintenance (every 6 hours)
        if (hour % 6 === 0) {
            this.checkGeneratorAlerts();
        }
    }

    showDailyReminder() {
        if (!window.blockFlowApp?.storage) return;

        const today = DateUtils.formatDate(new Date());
        const todayData = window.blockFlowApp.storage.getDayData(today);

        // If day not ended, show reminder
        if (!todayData.dayEnded) {
            this.showReminder(
                'تذكير: إغلاق اليوم',
                'لم يتم إغلاق يوم العمل بعد. الرجاء تسجيل البيانات قبل منتصف الليل.',
                {
                    tag: 'daily-reminder',
                    requireInteraction: true,
                    actions: [
                        { action: 'open-app', title: 'فتح التطبيق' },
                        { action: 'dismiss', title: 'تجاهل' }
                    ]
                }
            );
        }
    }

    checkMaterialAlerts() {
        if (!window.blockFlowApp?.storage) return;

        const storage = window.blockFlowApp.storage;

        // Low cement alert
        if (storage.data.materials.cementBags < 50) {
            this.showAlert(
                'تحذير: مخزون أسمنت منخفض',
                `الكمية المتاحة: ${AppUtils.formatNumber(storage.data.materials.cementBags)} كيس فقط`,
                'material-low'
            );
        }

        // Check last purchase dates
        const now = new Date();
        
        if (storage.data.materials.lastQuarryDate) {
            const daysSince = DateUtils.getDaysBetween(storage.data.materials.lastQuarryDate, now);
            if (daysSince > 7) {
                this.showAlert(
                    'تذكير: شراء رمل',
                    `مر ${daysSince} يوم منذ آخر شراء رمل`,
                    'quarry-reminder'
                );
            }
        }

        if (storage.data.materials.lastStoneDate) {
            const daysSince = DateUtils.getDaysBetween(storage.data.materials.lastStoneDate, now);
            if (daysSince > 7) {
                this.showAlert(
                    'تذكير: شراء أحجار',
                    `مر ${daysSince} يوم منذ آخر شراء أحجار`,
                    'stone-reminder'
                );
            }
        }
    }

    checkGeneratorAlerts() {
        if (!window.blockFlowApp?.storage) return;

        const storage = window.blockFlowApp.storage;

        // Oil change alert
        if (storage.data.generator.hoursSinceOil >= 180) {
            this.showAlert(
                'تحذير: صيانة زيت المولدة',
                `عدد الساعات: ${AppUtils.formatNumber(storage.data.generator.hoursSinceOil)} ساعة - يجب تبديل الزيت فوراً`,
                'generator-oil-critical'
            );
        } else if (storage.data.generator.hoursSinceOil >= 150) {
            this.showAlert(
                'تذكير: صيانة زيت المولدة',
                `عدد الساعات: ${AppUtils.formatNumber(storage.data.generator.hoursSinceOil)} ساعة - خطط للصيانة قريباً`,
                'generator-oil-warning'
            );
        }

        // Diesel hours alert
        if (storage.data.generator.hoursSinceDiesel >= 150) {
            this.showAlert(
                'تذكير: تعبئة مازوت المولدة',
                `عدد الساعات: ${AppUtils.formatNumber(storage.data.generator.hoursSinceDiesel)} ساعة`,
                'generator-diesel-reminder'
            );
        }
    }

    showReminder(title, body, options = {}) {
        // Browser notification
        if (this.permission === 'granted') {
            const notification = new Notification(title, {
                body: body,
                icon: '/icons/icon-192x192.png',
                badge: '/icons/icon-192x192.png',
                tag: options.tag || 'reminder',
                requireInteraction: options.requireInteraction || false,
                actions: options.actions || []
            });

            // Handle notification click
            notification.onclick = () => {
                window.focus();
                this.navigateToApp();
                notification.close();
            };

            // Handle actions
            if (options.actions) {
                notification.onaction = (event) => {
                    if (event.action === 'open-app') {
                        window.focus();
                        this.navigateToApp();
                    }
                    notification.close();
                };
            }

            // Store active notification
            this.activeNotifications.set(options.tag || 'reminder', notification);

            // Auto close after 10 seconds if not requiring interaction
            if (!options.requireInteraction) {
                setTimeout(() => {
                    notification.close();
                    this.activeNotifications.delete(options.tag || 'reminder');
                }, 10000);
            }
        }

        // Show in-app toast notification as fallback
        this.showInAppNotification(title, body, 'info');
    }

    showAlert(title, body, type = 'warning') {
        // Browser notification for alerts
        if (this.permission === 'granted') {
            const notification = new Notification(title, {
                body: body,
                icon: '/icons/icon-192x192.png',
                badge: '/icons/icon-192x192.png',
                tag: type,
                requireInteraction: true
            });

            notification.onclick = () => {
                window.focus();
                this.navigateToApp();
                notification.close();
            };

            // Auto close after 15 seconds
            setTimeout(() => {
                notification.close();
            }, 15000);
        }

        // Show in-app notification
        this.showInAppNotification(title, body, type);
    }

    showInAppNotification(title, body, type = 'info') {
        // Create in-app notification element
        const notification = document.createElement('div');
        notification.className = `in-app-notification notification-${type}`;
        
        const iconMap = {
            'info': 'ℹ️',
            'success': '✅',
            'warning': '⚠️',
            'error': '❌',
            'material-low': '🧱',
            'generator-oil-critical': '🛢️',
            'generator-oil-warning': '⚙️'
        };

        notification.innerHTML = `
            <div class="notification-icon">${iconMap[type] || iconMap.info}</div>
            <div class="notification-content">
                <div class="notification-title">${title}</div>
                <div class="notification-body">${body}</div>
            </div>
            <button class="notification-close">×</button>
        `;

        // Add to container
        const container = document.getElementById('in-app-notifications') || this.createNotificationContainer();
        container.appendChild(notification);

        // Animate in
        setTimeout(() => notification.classList.add('show'), 10);

        // Setup close button
        const closeBtn = notification.querySelector('.notification-close');
        closeBtn.addEventListener('click', () => {
            this.closeInAppNotification(notification);
        });

        // Auto close after 8 seconds
        const autoCloseTimer = setTimeout(() => {
            this.closeInAppNotification(notification);
        }, 8000);

        // Store reference for manual close
        notification.dataset.autoCloseTimer = autoCloseTimer;

        // Handle click to navigate
        notification.addEventListener('click', (e) => {
            if (e.target !== closeBtn) {
                this.navigateToApp();
                this.closeInAppNotification(notification);
            }
        });
    }

    closeInAppNotification(notification) {
        // Clear auto close timer
        const timer = notification.dataset.autoCloseTimer;
        if (timer) {
            clearTimeout(parseInt(timer));
        }

        // Animate out
        notification.classList.add('hide');
        
        // Remove from DOM after animation
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }

    createNotificationContainer() {
        const container = document.createElement('div');
        container.id = 'in-app-notifications';
        container.className = 'in-app-notifications';
        document.body.appendChild(container);
        return container;
    }

    navigateToApp() {
        // Focus the window
        window.focus();
        
        // Navigate to end day tab if not already there
        if (window.blockFlowApp && window.blockFlowApp.currentPage !== 'end-day') {
            window.blockFlowApp.navigateToPage('end-day');
        }
    }

    // Clear all notifications
    clearAllNotifications() {
        // Clear active browser notifications
        this.activeNotifications.forEach((notification, tag) => {
            notification.close();
            this.activeNotifications.delete(tag);
        });

        // Clear in-app notifications
        const container = document.getElementById('in-app-notifications');
        if (container) {
            container.innerHTML = '';
        }
    }

    // Schedule a notification for a specific time
    scheduleNotification(title, body, dateTime, options = {}) {
        const now = new Date();
        const scheduledTime = new Date(dateTime);
        const delay = scheduledTime - now;

        if (delay > 0) {
            setTimeout(() => {
                this.showReminder(title, body, options);
            }, delay);
            
            return true;
        }
        
        return false;
    }

    // Show production milestone notification
    showProductionMilestone(blocksProduced, target) {
        const percentage = (blocksProduced / target) * 100;
        
        if (percentage >= 100) {
            this.showReminder(
                '🎉 تم تحقيق الهدف!',
                `مبروك! تم إنتاج ${AppUtils.formatNumber(blocksProduced)} بلوكة، تجاوزت الهدف المحدد`,
                { tag: 'milestone', requireInteraction: false }
            );
        } else if (percentage >= 80) {
            this.showReminder(
                '💪 اقتربت من الهدف!',
                `تم إنتاج ${AppUtils.formatNumber(blocksProduced)} بلوكة (${Math.round(percentage)}% من الهدف)`,
                { tag: 'milestone', requireInteraction: false }
            );
        }
    }

    // Show weekly summary notification
    showWeeklySummary(weekStats) {
        const totalBlocks = 
            weekStats.blocks['4'].good + 
            weekStats.blocks['6'].good + 
            weekStats.blocks['8'].good;

        this.showReminder(
            '📊 ملخص الأسبوع',
            `إجمالي البلوكات المنتجة: ${AppUtils.formatNumber(totalBlocks)} | الأسمنت المستخدم: ${AppUtils.formatNumber(weekStats.cement.used)} كيس`,
            { tag: 'weekly-summary', requireInteraction: false }
        );
    }
}

// Add CSS for in-app notifications
const notificationStyles = `
.in-app-notifications {
    position: fixed;
    top: 20px;
    left: 20px;
    z-index: 3000;
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.in-app-notification {
    background: white;
    border-radius: 8px;
    padding: 16px 20px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    display: flex;
    align-items: center;
    gap: 12px;
    max-width: 350px;
    cursor: pointer;
    transform: translateX(-100%);
    transition: transform 0.3s ease;
    border-right: 4px solid #2D5016;
}

.in-app-notification.show {
    transform: translateX(0);
}

.in-app-notification.hide {
    transform: translateX(-100%);
}

.in-app-notification.notification-success {
    border-right-color: #4CAF50;
}

.in-app-notification.notification-warning {
    border-right-color: #FF9800;
}

.in-app-notification.notification-error {
    border-right-color: #F44336;
}

.in-app-notification.notification-info {
    border-right-color: #2196F3;
}

.notification-icon {
    font-size: 24px;
    flex-shrink: 0;
}

.notification-content {
    flex: 1;
}

.notification-title {
    font-weight: 600;
    color: #1A1A1A;
    margin-bottom: 4px;
}

.notification-body {
    color: #666666;
    font-size: 14px;
    line-height: 1.4;
}

.notification-close {
    background: none;
    border: none;
    font-size: 20px;
    cursor: pointer;
    color: #999;
    padding: 0;
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    flex-shrink: 0;
}

.notification-close:hover {
    background: #f5f5f5;
    color: #F44336;
}

@media (max-width: 768px) {
    .in-app-notifications {
        left: 10px;
        right: 10px;
        top: 10px;
    }
    
    .in-app-notification {
        max-width: none;
        transform: translateY(-100%);
    }
    
    .in-app-notification.show {
        transform: translateY(0);
    }
    
    .in-app-notification.hide {
        transform: translateY(-100%);
    }
}
`;

// Inject styles
const styleSheet = document.createElement('style');
styleSheet.textContent = notificationStyles;
document.head.appendChild(styleSheet);

// Make it globally available
window.NotificationManager = NotificationManager;