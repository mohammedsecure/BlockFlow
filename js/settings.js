/**
 * Settings Controller - Export, Import, and Configuration
 * ============================================
 */

class SettingsController {
    constructor() {
        this.exportData = null;
        this.importConflicts = [];
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadSettings();
    }

    setupEventListeners() {
        // Export buttons
        document.getElementById('export-today')?.addEventListener('click', () => {
            this.exportToday();
        });

        document.getElementById('export-week')?.addEventListener('click', () => {
            this.exportWeek();
        });

        document.getElementById('export-month')?.addEventListener('click', () => {
            this.exportMonth();
        });

        document.getElementById('export-custom')?.addEventListener('click', () => {
            this.showCustomExport();
        });

        // Import button
        document.getElementById('import-btn')?.addEventListener('click', () => {
            document.getElementById('import-file')?.click();
        });

        document.getElementById('import-file')?.addEventListener('change', (e) => {
            this.handleImport(e.target.files);
        });

        // Print button
        document.getElementById('print-btn')?.addEventListener('click', () => {
            this.handlePrint();
        });

        // Settings toggles
        document.getElementById('auto-export-weekly')?.addEventListener('change', (e) => {
            this.updateSetting('autoExportWeekly', e.target.checked);
        });

        document.getElementById('auto-save-hourly')?.addEventListener('change', (e) => {
            this.updateSetting('autoSaveHourly', e.target.checked);
        });

        // Modal event listeners
        this.setupModalListeners();
    }

    setupModalListeners() {
        // Custom export modal
        document.getElementById('confirm-export')?.addEventListener('click', () => {
            this.performCustomExport();
        });

        // Conflict resolution modal
        document.getElementById('keep-local')?.addEventListener('click', () => {
            this.resolveConflict('keep-local');
        });

        document.getElementById('keep-imported')?.addEventListener('click', () => {
            this.resolveConflict('keep-imported');
        });
    }

    loadSettings() {
        if (!window.blockFlowApp?.storage) return;

        const settings = window.blockFlowApp.storage.settings;
        
        // Update UI
        document.getElementById('auto-export-weekly').checked = settings.autoExportWeekly;
        document.getElementById('auto-save-hourly').checked = settings.autoSaveHourly;
        
        // Update backup info
        this.updateBackupInfo();
    }

    updateSetting(key, value) {
        if (!window.blockFlowApp?.storage) return;

        window.blockFlowApp.storage.settings[key] = value;
        window.blockFlowApp.storage.saveSettings();
        
        AppUtils.showToast('تم تحديث الإعدادات', 'success');
    }

    updateBackupInfo() {
        if (!window.blockFlowApp?.storage) return;

        const storage = window.blockFlowApp.storage;
        
        // Update records count
        const recordsElement = document.getElementById('records-count');
        if (recordsElement) {
            recordsElement.textContent = storage.getRecordsCount();
        }
        
        // Update data size
        const sizeElement = document.getElementById('data-size');
        if (sizeElement) {
            sizeElement.textContent = storage.getDataSize() + ' KB';
        }
        
        // Update last export
        const lastExportElement = document.getElementById('last-export');
        if (lastExportElement) {
            const lastExport = localStorage.getItem('blockflow_last_export');
            if (lastExport) {
                const date = new Date(lastExport);
                lastExportElement.textContent = date.toLocaleDateString('ar-SA');
            } else {
                lastExportElement.textContent = 'لم يتم التصدير بعد';
            }
        }
    }

    // Export functions
    async exportToday() {
        const today = DateUtils.formatDate(new Date());
        const data = window.blockFlowApp?.storage?.exportData(today, today);
        
        if (data) {
            const filename = `BlockFlow_${today}`;
            await this.showFormatSelection(data, filename);
        }
    }

    async exportWeek() {
        const weekStart = DateUtils.formatDate(DateUtils.getWeekStart(new Date()));
        const weekEnd = DateUtils.formatDate(DateUtils.getWeekEnd(new Date()));
        const data = window.blockFlowApp?.storage?.exportData(weekStart, weekEnd);
        
        if (data) {
            const filename = `BlockFlow_Week_${weekStart}_to_${weekEnd}`;
            await this.showFormatSelection(data, filename);
        }
    }

    async exportMonth() {
        const monthStart = DateUtils.formatDate(DateUtils.getMonthStart(new Date()));
        const monthEnd = DateUtils.formatDate(DateUtils.getMonthEnd(new Date()));
        const data = window.blockFlowApp?.storage?.exportData(monthStart, monthEnd);
        
        if (data) {
            const monthName = DateUtils.getMonthName(new Date());
            const year = new Date().getFullYear();
            const filename = `BlockFlow_${monthName}_${year}`;
            await this.showFormatSelection(data, filename);
        }
    }

    showCustomExport() {
        // Set default dates
        const today = new Date();
        const lastMonth = DateUtils.addMonths(today, -1);
        
        document.getElementById('export-start-date').value = DateUtils.formatDate(lastMonth);
        document.getElementById('export-end-date').value = DateUtils.formatDate(today);
        
        AppUtils.showModal('custom-export-modal');
    }

    async performCustomExport() {
        const startDate = document.getElementById('export-start-date').value;
        const endDate = document.getElementById('export-end-date').value;
        const format = document.getElementById('export-format').value;
        
        if (!startDate || !endDate) {
            AppUtils.showToast('الرجاء اختيار التواريخ', 'error');
            return;
        }
        
        if (new Date(startDate) > new Date(endDate)) {
            AppUtils.showToast('تاريخ البداية يجب أن يكون قبل تاريخ النهاية', 'error');
            return;
        }
        
        const data = window.blockFlowApp?.storage?.exportData(startDate, endDate);
        if (!data) {
            AppUtils.showToast('لا توجد بيانات للتصدير', 'error');
            return;
        }
        
        const filename = `BlockFlow_${startDate}_to_${endDate}`;
        
        AppUtils.closeModal();
        
        if (format === 'json') {
            this.downloadJSON(data, filename);
        } else {
            await this.downloadCSV(data, filename);
        }
        
        // Update last export time
        localStorage.setItem('blockflow_last_export', new Date().toISOString());
        this.updateBackupInfo();
    }

    async showFormatSelection(data, filename) {
        // For now, default to JSON
        // You can extend this to show a format selection dialog
        this.downloadJSON(data, filename);
    }

    downloadJSON(data, filename) {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `${filename}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(url);
        AppUtils.showToast('تم تصدير البيانات بنجاح', 'success');
    }

    async downloadCSV(data, filename) {
        try {
            const csv = this.convertToCSV(data);
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = `${filename}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            
            URL.revokeObjectURL(url);
            AppUtils.showToast('تم تصدير البيانات بنجاح', 'success');
        } catch (error) {
            console.error('CSV export error:', error);
            AppUtils.showToast('فشل تصدير CSV', 'error');
        }
    }

    convertToCSV(data) {
        const days = data.data || {};
        const headers = [
            'التاريخ',
            'أكياس الأسمنت المستخدمة',
            'أكياس الأسمنت المشتراة',
            'شاحنات الرمل',
            'شاحنات الأحجار',
            'ساعات المولدة',
            'تعبئة مازوت',
            'ليترات المازوت',
            'ساعات بعد التعبئة',
            'تبديل زيت',
            'بلوكات 4 بوصة جيدة',
            'بلوكات 4 بوصة رديئة',
            'بلوكات 6 بوصة جيدة',
            'بلوكات 6 بوصة رديئة',
            'بلوكات 8 بوصة جيدة',
            'بلوكات 8 بوصة رديئة'
        ];

        let csv = headers.join(',') + '\n';

        Object.keys(days).sort().forEach(date => {
            const day = days[date];
            const row = [
                date,
                day.cementUsed || 0,
                day.cementBought || 0,
                day.quarryTrucks || 0,
                day.stoneTrucks || 0,
                day.gensetHours || 0,
                day.dieselRefill ? 'نعم' : 'لا',
                day.dieselLiters || 0,
                day.gensetHoursAfterRefill || 0,
                day.oilChange ? 'نعم' : 'لا',
                day.blocks?.['4']?.good || 0,
                day.blocks?.['4']?.bad || 0,
                day.blocks?.['6']?.good || 0,
                day.blocks?.['6']?.bad || 0,
                day.blocks?.['8']?.good || 0,
                day.blocks?.['8']?.bad || 0
            ];
            
            csv += row.join(',') + '\n';
        });

        return csv;
    }

    // Import functions
    async handleImport(files) {
        if (!files || files.length === 0) return;

        const fileArray = Array.from(files);
        let totalImported = 0;
        let totalConflicts = 0;

        for (const file of fileArray) {
            try {
                const content = await this.readFileContent(file);
                const data = JSON.parse(content);
                
                const result = window.blockFlowApp?.storage?.importData(data, 'ask');
                
                if (result) {
                    if (result.conflicts && result.conflicts.length > 0) {
                        this.importConflicts.push(...result.conflicts);
                        totalConflicts += result.conflicts.length;
                    } else if (result.success) {
                        totalImported++;
                    }
                }
            } catch (error) {
                console.error('Import error:', error);
                AppUtils.showToast(`فشل استيراد ${file.name}`, 'error');
            }
        }

        if (this.importConflicts.length > 0) {
            this.showConflictResolution();
        } else {
            AppUtils.showToast(`تم استيراد ${totalImported} ملفات بنجاح`, 'success');
            this.updateBackupInfo();
            
            // Refresh other components
            if (window.blockFlowApp.controlPanel) {
                window.blockFlowApp.controlPanel.refreshData();
            }
        }
    }

    readFileContent(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = reject;
            reader.readAsText(file);
        });
    }

    showConflictResolution() {
        if (this.importConflicts.length === 0) return;

        const conflict = this.importConflicts[0];
        
        document.getElementById('conflict-date').textContent = conflict.date;
        
        // Display local data
        const localDataDiv = document.getElementById('local-data');
        localDataDiv.innerHTML = this.formatConflictData(conflict.existing);
        
        // Display imported data
        const importedDataDiv = document.getElementById('imported-data');
        importedDataDiv.innerHTML = this.formatConflictData(conflict.incoming);
        
        AppUtils.showModal('conflict-modal');
    }

    formatConflictData(data) {
        return `
            <div class="conflict-item">
                <strong>الأسمنت المستخدم:</strong> ${data.cementUsed || 0}
            </div>
            <div class="conflict-item">
                <strong>الأسمنت المشترى:</strong> ${data.cementBought || 0}
            </div>
            <div class="conflict-item">
                <strong>شاحنات الرمل:</strong> ${data.quarryTrucks || 0}
            </div>
            <div class="conflict-item">
                <strong>شاحنات الأحجار:</strong> ${data.stoneTrucks || 0}
            </div>
            <div class="conflict-item">
                <strong>ساعات المولدة:</strong> ${data.gensetHours || 0}
            </div>
        `;
    }

    resolveConflict(resolution) {
        const conflict = this.importConflicts.shift();
        
        if (resolution === 'keep-imported') {
            window.blockFlowApp.storage.data.days[conflict.date] = conflict.incoming;
        }
        // 'keep-local' means do nothing (keep existing data)
        
        // Process next conflict or finish
        if (this.importConflicts.length > 0) {
            this.showConflictResolution();
        } else {
            AppUtils.closeModal();
            window.blockFlowApp.storage.saveData();
            AppUtils.showToast('تم حل جميع التضاربات', 'success');
            this.updateBackupInfo();
            
            // Refresh other components
            if (window.blockFlowApp.controlPanel) {
                window.blockFlowApp.controlPanel.refreshData();
            }
        }
    }

    // Print functions
    handlePrint() {
        const monthInput = document.getElementById('print-month');
        const selectedMonth = monthInput?.value;
        
        if (!selectedMonth) {
            AppUtils.showToast('الرجاء اختيار الشهر', 'error');
            return;
        }
        
        const [year, month] = selectedMonth.split('-');
        const monthStart = `${year}-${month}-01`;
        const monthEnd = DateUtils.formatDate(DateUtils.getMonthEnd(new Date(selectedMonth)));
        
        this.generatePrintReport(monthStart, monthEnd);
    }

    generatePrintReport(startDate, endDate) {
        const storage = window.blockFlowApp?.storage;
        if (!storage) return;
        
        const stats = storage.getStatistics(startDate, endDate);
        const dates = storage.getDateRange(startDate, endDate);
        
        // Create print window
        const printWindow = window.open('', '_blank');
        
        const html = this.generatePrintHTML(stats, dates, startDate, endDate);
        printWindow.document.write(html);
        printWindow.document.close();
        
        // Auto print after load
        printWindow.onload = () => {
            printWindow.print();
        };
    }

    generatePrintHTML(stats, dates, startDate, endDate) {
        const monthName = DateUtils.getMonthName(new Date(startDate));
        const year = new Date(startDate).getFullYear();
        
        return `
            <!DOCTYPE html>
            <html dir="rtl" lang="ar">
            <head>
                <meta charset="UTF-8">
                <title>تقرير ${monthName} ${year}</title>
                <style>
                    body {
                        font-family: 'Tajawal', Arial, sans-serif;
                        margin: 20px;
                        direction: rtl;
                    }
                    
                    .header {
                        text-align: center;
                        margin-bottom: 30px;
                        border-bottom: 3px solid #2D5016;
                        padding-bottom: 20px;
                    }
                    
                    .header h1 {
                        color: #2D5016;
                        margin: 0;
                    }
                    
                    .header p {
                        color: #666;
                        margin: 10px 0 0 0;
                    }
                    
                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin: 20px 0;
                        font-size: 12px;
                    }
                    
                    th, td {
                        border: 1px solid #ddd;
                        padding: 8px;
                        text-align: center;
                    }
                    
                    th {
                        background-color: #2D5016;
                        color: white;
                        font-weight: bold;
                    }
                    
                    tr:nth-child(even) {
                        background-color: #f9f9f9;
                    }
                    
                    .total-row {
                        background-color: #e8f5e9 !important;
                        font-weight: bold;
                    }
                    
                    .summary-section {
                        margin-top: 30px;
                        padding: 20px;
                        background: #f5f5f5;
                        border-radius: 8px;
                    }
                    
                    .summary-grid {
                        display: grid;
                        grid-template-columns: repeat(2, 1fr);
                        gap: 15px;
                    }
                    
                    .summary-item {
                        display: flex;
                        justify-content: space-between;
                        padding: 10px;
                        background: white;
                        border-radius: 4px;
                    }
                    
                    @media print {
                        body { margin: 0; }
                        .no-print { display: none; }
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>تقرير إنتاج معمل البلوك</h1>
                    <p>${monthName} ${year}</p>
                    <p>من ${startDate} إلى ${endDate}</p>
                </div>
                
                ${this.generateDailyTable(dates, storage)}
                
                <div class="summary-section">
                    <h2>الملخص العام</h2>
                    <div class="summary-grid">
                        <div class="summary-item">
                            <span>إجمالي بلوكات 4 بوصة:</span>
                            <span>${AppUtils.formatNumber(stats.blocks['4'].good)}</span>
                        </div>
                        <div class="summary-item">
                            <span>إجمالي بلوكات 6 بوصة:</span>
                            <span>${AppUtils.formatNumber(stats.blocks['6'].good)}</span>
                        </div>
                        <div class="summary-item">
                            <span>إجمالي بلوكات 8 بوصة:</span>
                            <span>${AppUtils.formatNumber(stats.blocks['8'].good)}</span>
                        </div>
                        <div class="summary-item">
                            <span>إجمالي المازوت:</span>
                            <span>${AppUtils.formatNumber(stats.diesel.totalLiters)} لتر</span>
                        </div>
                        <div class="summary-item">
                            <span>إجمالي ساعات المولدة:</span>
                            <span>${AppUtils.formatNumber(stats.diesel.totalHours)} ساعة</span>
                        </div>
                        <div class="summary-item">
                            <span>الأسمنت المحمل:</span>
                            <span>${AppUtils.formatNumber(stats.cement.loaded)} كيس</span>
                        </div>
                        <div class="summary-item">
                            <span>الأسمنت المستخدم:</span>
                            <span>${AppUtils.formatNumber(stats.cement.used)} كيس</span>
                        </div>
                        <div class="summary-item">
                            <span>شاحنات الرمل:</span>
                            <span>${AppUtils.formatNumber(stats.quarry)}</span>
                        </div>
                        <div class="summary-item">
                            <span>شاحنات الأحجار:</span>
                            <span>${AppUtils.formatNumber(stats.stone)}</span>
                        </div>
                    </div>
                </div>
            </body>
            </html>
        `;
    }

    generateDailyTable(dates, storage) {
        let table = `
            <table>
                <thead>
                    <tr>
                        <th>التاريخ</th>
                        <th>الأسمنت المتبقي</th>
                        <th>المستخدم</th>
                        <th>المشترى</th>
                        <th>الرمل</th>
                        <th>الأحجار</th>
                        <th>المازوت</th>
                        <th>ساعات المولدة</th>
                        <th>البلوكات</th>
                    </tr>
                </thead>
                <tbody>
        `;
        
        dates.forEach(date => {
            const day = storage.getDayData(date);
            const blocks = [];
            
            ['4', '6', '8'].forEach(size => {
                if (day.blocks?.[size] && (day.blocks[size].good > 0 || day.blocks[size].bad > 0)) {
                    blocks.push(`${size}بوصة/${day.blocks[size].good}`);
                }
            });
            
            table += `
                <tr>
                    <td>${date}</td>
                    <td>-</td>
                    <td>${day.cementUsed || 0}</td>
                    <td>${day.cementBought || 0}</td>
                    <td>${day.quarryTrucks || 0}</td>
                    <td>${day.stoneTrucks || 0}</td>
                    <td>${day.dieselRefill ? 'نعم' : ''}</td>
                    <td>${day.gensetHours || 0}</td>
                    <td>${blocks.join(', ')}</td>
                </tr>
            `;
        });
        
        table += `
                </tbody>
            </table>
        `;
        
        return table;
    }

    onPageShow() {
        this.updateBackupInfo();
        
        // Set current month in print input
        const printMonthInput = document.getElementById('print-month');
        if (printMonthInput) {
            const today = new Date();
            printMonthInput.value = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
        }
    }
}

// Make it globally available
window.SettingsController = SettingsController;