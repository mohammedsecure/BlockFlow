/**
 * Date Utilities - Date and Time Helper Functions
 * ============================================
 */

class DateUtils {
    static formatDate(date) {
        if (!date) return null;
        
        const d = new Date(date);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        
        return `${year}-${month}-${day}`;
    }

    static parseDate(dateString) {
        if (!dateString) return null;
        return new Date(dateString);
    }

    static getDayName(date, locale = 'ar-SA') {
        const d = new Date(date);
        const dayNames = {
            'ar-SA': ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
            'en-US': ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
        };
        
        const names = dayNames[locale] || dayNames['ar-SA'];
        return names[d.getDay()];
    }

    static getMonthName(date, locale = 'ar-SA') {
        const d = new Date(date);
        const monthNames = {
            'ar-SA': [
                'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
                'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
            ],
            'en-US': [
                'January', 'February', 'March', 'April', 'May', 'June',
                'July', 'August', 'September', 'October', 'November', 'December'
            ]
        };
        
        const names = monthNames[locale] || monthNames['ar-SA'];
        return names[d.getMonth()];
    }

    static getWeekStart(date, startOnMonday = true) {
        const d = new Date(date);
        const day = d.getDay();
        const diff = startOnMonday ? 
            (day === 0 ? 6 : day - 1) : // Monday is 0, Sunday is 6
            day; // Sunday is 0
        
        d.setDate(d.getDate() - diff);
        return d;
    }

    static getWeekEnd(date, startOnMonday = true) {
        const start = this.getWeekStart(date, startOnMonday);
        const end = new Date(start);
        end.setDate(start.getDate() + 6);
        return end;
    }

    static getMonthStart(date) {
        const d = new Date(date);
        d.setDate(1);
        return d;
    }

    static getMonthEnd(date) {
        const d = new Date(date);
        d.setMonth(d.getMonth() + 1);
        d.setDate(0);
        return d;
    }

    static addDays(date, days) {
        const d = new Date(date);
        d.setDate(d.getDate() + days);
        return d;
    }

    static addMonths(date, months) {
        const d = new Date(date);
        d.setMonth(d.getMonth() + months);
        return d;
    }

    static getDaysBetween(date1, date2) {
        const oneDay = 24 * 60 * 60 * 1000;
        const firstDate = new Date(date1);
        const secondDate = new Date(date2);
        
        return Math.round(Math.abs((firstDate - secondDate) / oneDay));
    }

    static isToday(date) {
        const today = new Date();
        const compareDate = new Date(date);
        
        return today.toDateString() === compareDate.toDateString();
    }

    static isPast(date) {
        const today = new Date();
        const compareDate = new Date(date);
        
        return compareDate < today;
    }

    static isFuture(date) {
        const today = new Date();
        const compareDate = new Date(date);
        
        return compareDate > today;
    }

    static isSameDay(date1, date2) {
        const d1 = new Date(date1);
        const d2 = new Date(date2);
        
        return d1.toDateString() === d2.toDateString();
    }

    static getHijriDate(date) {
        // This is a simplified version. For production, use a proper Hijri calendar library
        const d = new Date(date);
        return d.toLocaleDateString('ar-SA-u-nu-arab');
    }

    static getDateRange(startDate, endDate) {
        const dates = [];
        const start = new Date(startDate);
        const end = new Date(endDate);
        
        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            dates.push(new Date(d));
        }
        
        return dates;
    }

    static getWeekNumber(date) {
        const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
        const dayNum = d.getUTCDay() || 7;
        d.setUTCDate(d.getUTCDate() + 4 - dayNum);
        const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    }

    static getAge(birthDate) {
        const today = new Date();
        const birth = new Date(birthDate);
        let age = today.getFullYear() - birth.getFullYear();
        const monthDiff = today.getMonth() - birth.getMonth();
        
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
            age--;
        }
        
        return age;
    }

    static formatRelativeTime(date, locale = 'ar-SA') {
        const now = new Date();
        const targetDate = new Date(date);
        const diffMs = targetDate - now;
        const diffSec = Math.round(diffMs / 1000);
        const diffMin = Math.round(diffSec / 60);
        const diffHour = Math.round(diffMin / 60);
        const diffDay = Math.round(diffHour / 24);

        const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

        if (Math.abs(diffSec) < 60) {
            return rtf.format(diffSec, 'second');
        } else if (Math.abs(diffMin) < 60) {
            return rtf.format(diffMin, 'minute');
        } else if (Math.abs(diffHour) < 24) {
            return rtf.format(diffHour, 'hour');
        } else {
            return rtf.format(diffDay, 'day');
        }
    }

    static isWeekend(date, weekendDays = [5, 6]) { // Friday=5, Saturday=6 in Arabic locale
        const day = new Date(date).getDay();
        return weekendDays.includes(day);
    }

    static getBusinessDays(startDate, endDate, excludeWeekends = true) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        let businessDays = 0;

        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            if (!excludeWeekends || !this.isWeekend(d)) {
                businessDays++;
            }
        }

        return businessDays;
    }

    static getTimeOfDay(date) {
        const hour = new Date(date).getHours();
        
        if (hour < 6) return 'ليلاً';
        if (hour < 12) return 'صباحاً';
        if (hour < 18) return 'بعد الظهر';
        return 'مساءً';
    }

    static validateDate(dateString) {
        const date = new Date(dateString);
        return date instanceof Date && !isNaN(date);
    }

    static getCurrentTime() {
        return new Date().toLocaleTimeString('ar-SA', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    }

    static getCurrentDateTime() {
        const now = new Date();
        return {
            date: this.formatDate(now),
            time: this.getCurrentTime(),
            timestamp: now.getTime(),
            iso: now.toISOString()
        };
    }
}

// Make it globally available
window.DateUtils = DateUtils;