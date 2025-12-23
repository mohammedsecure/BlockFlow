/**
 * Print Manager - Report Generation and Printing
 * ============================================
 */

class PrintManager {
    constructor() {
        this.printStyles = null;
        this.init();
    }

    init() {
        this.setupPrintStyles();
    }

    setupPrintStyles() {
        const styles = `
            @media print {
                body {
                    font-family: 'Tajawal', Arial, sans-serif;
                    direction: rtl;
                    margin: 0;
                    padding: 20px;
                    background: white !important;
                }

                .no-print, .main-nav, .modal-overlay, .toast-container {
                    display: none !important;
                }

                .print-container {
                    max-width: 100%;
                    margin: 0;
                    padding: 0;
                }

                .print-header {
                    text-align: center;
                    border-bottom: 3px solid #2D5016;
                    padding-bottom: 20px;
                    margin-bottom: 30px;
                }

                .print-header h1 {
                    color: #2D5016;
                    margin: 0;
                    font-size: 24px;
                }

                .print-header .subtitle {
                    color: #666;
                    margin: 10px 0 0 0;
                    font-size: 14px;
                }

                .print-table {
                    width: 100%;
                    border-collapse: collapse;
                    margin: 20px 0;
                    font-size: 11px;
                }

                .print-table th {
                    background-color: #2D5016 !important;
                    color: white;
                    padding: 8px;
                    text-align: center;
                    font-weight: bold;
                    border: 1px solid #ddd;
                }

                .print-table td {
                    padding: 6px;
                    text-align: center;
                    border: 1px solid #ddd;
                }

                .print-table tr:nth-child(even) {
                    background-color: #f9f9f9;
                }

                .print-table .total-row {
                    background-color: #e8f5e9 !important;
                    font-weight: bold;
                }

                .print-summary {
                    margin-top: 30px;
                    padding: 20px;
                    background: #f5f5f5;
                    border-radius: 8px;
                }

                .print-summary h2 {
                    color: #2D5016;
                    margin-bottom: 20px;
                    font-size: 18px;
                }

                .summary-grid {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 10px;
                }

                .summary-item {
                    display: flex;
                    justify-content: space-between;
                    padding: 8px 12px;
                    background: white;
                    border-radius: 4px;
                    font-size: 12px;
                }

                .summary-item .label {
                    color: #666;
                }

                .summary-item .value {
                    color: #1A1A1A;
                    font-weight: 600;
                }

                .page-break {
                    page-break-before: always;
                }

                .print-footer {
                    margin-top: 40px;
                    padding-top: 20px;
                    border-top: 1px solid #ddd;
                    text-align: center;
                    font-size: 10px;
                    color: #666;
                }
            }
        `;

        const styleSheet = document.createElement('style');
        styleSheet.textContent = styles;
        document.head.appendChild(styleSheet);
        this.printStyles = styleSheet;
    }

    generateReport(options) {
        const {
            type = 'monthly',
            startDate,
            endDate,
            title = 'تقرير إنتاج معمل البلوك',
            showDetails = true,
            showSummary = true
        } = options;

        if (!window.blockFlowApp?.storage) {
            AppUtils.showToast('لا توجد بيانات للطباعة', 'error');
            return;
        }

        const storage = window.blockFlowApp.storage;
        const dates = storage.getDateRange(startDate, endDate);
        const stats = storage.getStatistics(startDate, endDate);

        // Generate report HTML
        const reportHTML = this.createReportHTML({
            title,
            type,
            startDate,
            endDate,
            dates,
            stats,
            showDetails,
            showSummary
        });

        // Open in new window for printing
        const printWindow = window.open('', '_blank', 'width=1200,height=800');
        printWindow.document.write(reportHTML);
        printWindow.document.close();

        // Auto print after load
        printWindow.onload = () => {
            printWindow.print();
        };

        return printWindow;
    }

    createReportHTML(data) {
        const {
            title,
            type,
            startDate,
            endDate,
            dates,
            stats,
            showDetails,
            showSummary
        } = data;

        const monthName = DateUtils.getMonthName(new Date(startDate));
        const year = new Date(startDate).getFullYear();

        return `
            <!DOCTYPE html>
            <html dir="rtl" lang="ar">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>${title}</title>
                <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700&display=swap" rel="stylesheet">
                <style>
                    ${this.getPrintStyles()}
                </style>
            </head>
            <body>
                <div class="print-container">
                    ${this.generateHeader(title, type, startDate, endDate, monthName, year)}
                    
                    ${showDetails ? this.generateDetailsTable(dates, storage) : ''}
                    
                    ${showSummary ? this.generateSummarySection(stats) : ''}
                    
                    ${this.generateFooter()}
                </div>
            </body>
            </html>
        `;
    }

    generateHeader(title, type, startDate, endDate, monthName, year) {
        let subtitle = '';
        switch (type) {
            case 'weekly':
                subtitle = `من ${startDate} إلى ${endDate}`;
                break;
            case 'monthly':
                subtitle = `${monthName} ${year}`;
                break;
            case 'custom':
                subtitle = `من ${startDate} إلى ${endDate}`;
                break;
            default:
                subtitle = `${monthName} ${year}`;
        }

        return `
            <div class="print-header">
                <h1>${title}</h1>
                <p class="subtitle">${subtitle}</p>
                <p class="subtitle">تاريخ الطباعة: ${DateUtils.formatDate(new Date())}</p>
            </div>
        `;
    }

    generateDetailsTable(dates, storage) {
        let table = `
            <table class="print-table">
                <thead>
                    <tr>
                        <th rowspan="2">التاريخ</th>
                        <th colspan="3">الأسمنت</th>
                        <th colspan="2">المواد</th>
                        <th colspan="3">المولدة</th>
                        <th colspan="3">البلوكات</th>
                    </tr>
                    <tr>
                        <th>المتبقي</th>
                        <th>المستخدم</th>
                        <th>المشترى</th>
                        <th>الرمل</th>
                        <th>الأحجار</th>
                        <th>ساعات</th>
                        <th>تعبئة</th>
                        <th>تبديل زيت</th>
                        <th>4 بوصة</th>
                        <th>6 بوصة</th>
                        <th>8 بوصة</th>
                    </tr>
                </thead>
                <tbody>
        `;

        // Add daily rows
        dates.forEach(date => {
            const day = storage.getDayData(date);
            
            table += `
                <tr>
                    <td>${this.formatDateCell(date, day)}</td>
                    <td>-</td>
                    <td>${day.cementUsed || 0}</td>
                    <td>${day.cementBought || 0}</td>
                    <td>${day.quarryTrucks || 0}</td>
                    <td>${day.stoneTrucks || 0}</td>
                    <td>${day.gensetHours || 0}</td>
                    <td>${day.dieselRefill ? 'نعم' : ''}</td>
                    <td>${day.oilChange ? 'نعم' : ''}</td>
                    <td>${day.blocks?.['4']?.good || 0}</td>
                    <td>${day.blocks?.['6']?.good || 0}</td>
                    <td>${day.blocks?.['8']?.good || 0}</td>
                </tr>
            `;
        });

        // Add totals row
        const totals = this.calculateTotals(dates, storage);
        table += `
                <tr class="total-row">
                    <td><strong>الإجمالي</strong></td>
                    <td>-</td>
                    <td>${totals.cementUsed}</td>
                    <td>${totals.cementBought}</td>
                    <td>${totals.quarryTrucks}</td>
                    <td>${totals.stoneTrucks}</td>
                    <td>${totals.gensetHours}</td>
                    <td>${totals.dieselRefills}</td>
                    <td>${totals.oilChanges}</td>
                    <td>${totals.blocks4}</td>
                    <td>${totals.blocks6}</td>
                    <td>${totals.blocks8}</td>
                </tr>
            </tbody>
        </table>
        `;

        return table;
    }

    generateSummarySection(stats) {
        const totalBlocks = 
            stats.blocks['4'].good + 
            stats.blocks['6'].good + 
            stats.blocks['8'].good;

        return `
            <div class="print-summary">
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
                        <span>إجمالي البلوكات:</span>
                        <span>${AppUtils.formatNumber(totalBlocks)}</span>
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
                        <span>المتبقي من الأسمنت:</span>
                        <span>${AppUtils.formatNumber(stats.cement.remaining)} كيس</span>
                    </div>
                    <div class="summary-item">
                        <span>شاحنات الرمل:</span>
                        <span>${AppUtils.formatNumber(stats.quarry)}</span>
                    </div>
                    <div class="summary-item">
                        <span>شاحنات الأحجار:</span>
                        <span>${AppUtils.formatNumber(stats.stone)}</span>
                    </div>
                    <div class="summary-item">
                        <span>آخر تبديل زيت:</span>
                        <span>${stats.genset.lastOilChange || 'غير محدد'}</span>
                    </div>
                </div>
            </div>
        `;
    }

    generateFooter() {
        return `
            <div class="print-footer">
                <p>تم إنشاء هذا التقرير بواسطة نظام Block Flow</p>
                <p>تاريخ ووقت الطباعة: ${new Date().toLocaleString('ar-SA')}</p>
            </div>
        `;
    }

    formatDateCell(date, dayData) {
        const dayName = DateUtils.getDayName(date);
        const isToday = DateUtils.isToday(date);
        const isWeekend = DateUtils.isWeekend(date);
        
        let classes = '';
        if (isToday) classes += ' today';
        if (isWeekend) classes += ' weekend';
        if (dayData.dayEnded) classes += ' completed';

        return `
            <div class="date-cell${classes}">
                <div class="date">${date}</div>
                <div class="day-name">${dayName}</div>
            </div>
        `;
    }

    calculateTotals(dates, storage) {
        const totals = {
            cementUsed: 0,
            cementBought: 0,
            quarryTrucks: 0,
            stoneTrucks: 0,
            gensetHours: 0,
            dieselRefills: 0,
            oilChanges: 0,
            blocks4: 0,
            blocks6: 0,
            blocks8: 0
        };

        dates.forEach(date => {
            const day = storage.getDayData(date);
            
            totals.cementUsed += day.cementUsed || 0;
            totals.cementBought += day.cementBought || 0;
            totals.quarryTrucks += day.quarryTrucks || 0;
            totals.stoneTrucks += day.stoneTrucks || 0;
            totals.gensetHours += day.gensetHours || 0;
            totals.dieselRefills += day.dieselRefill ? 1 : 0;
            totals.oilChanges += day.oilChange ? 1 : 0;
            totals.blocks4 += day.blocks?.['4']?.good || 0;
            totals.blocks6 += day.blocks?.['6']?.good || 0;
            totals.blocks8 += day.blocks?.['8']?.good || 0;
        });

        return totals;
    }

    getPrintStyles() {
        return `
            body {
                font-family: 'Tajawal', Arial, sans-serif;
                direction: rtl;
                margin: 0;
                padding: 20px;
                background: white !important;
            }

            .print-container {
                max-width: 100%;
                margin: 0;
                padding: 0;
            }

            .print-header {
                text-align: center;
                border-bottom: 3px solid #2D5016;
                padding-bottom: 20px;
                margin-bottom: 30px;
            }

            .print-header h1 {
                color: #2D5016;
                margin: 0;
                font-size: 24px;
            }

            .print-header .subtitle {
                color: #666;
                margin: 10px 0 0 0;
                font-size: 14px;
            }

            .print-table {
                width: 100%;
                border-collapse: collapse;
                margin: 20px 0;
                font-size: 11px;
            }

            .print-table th {
                background-color: #2D5016 !important;
                color: white;
                padding: 8px;
                text-align: center;
                font-weight: bold;
                border: 1px solid #ddd;
            }

            .print-table td {
                padding: 6px;
                text-align: center;
                border: 1px solid #ddd;
            }

            .print-table tr:nth-child(even) {
                background-color: #f9f9f9;
            }

            .print-table .total-row {
                background-color: #e8f5e9 !important;
                font-weight: bold;
            }

            .date-cell.today {
                background-color: #fff3e0 !important;
            }

            .date-cell.weekend {
                background-color: #f5f5f5 !important;
            }

            .date-cell.completed {
                border-right: 4px solid #4CAF50 !important;
            }

            .date-cell .date {
                font-weight: bold;
                color: #2D5016;
            }

            .date-cell .day-name {
                font-size: 10px;
                color: #666;
            }

            .print-summary {
                margin-top: 30px;
                padding: 20px;
                background: #f5f5f5;
                border-radius: 8px;
            }

            .print-summary h2 {
                color: #2D5016;
                margin-bottom: 20px;
                font-size: 18px;
            }

            .summary-grid {
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: 10px;
            }

            .summary-item {
                display: flex;
                justify-content: space-between;
                padding: 8px 12px;
                background: white;
                border-radius: 4px;
                font-size: 12px;
            }

            .summary-item .label {
                color: #666;
            }

            .summary-item .value {
                color: #1A1A1A;
                font-weight: 600;
            }

            .print-footer {
                margin-top: 40px;
                padding-top: 20px;
                border-top: 1px solid #ddd;
                text-align: center;
                font-size: 10px;
                color: #666;
            }

            @media print {
                body {
                    margin: 10px;
                }
                
                .print-table {
                    font-size: 10px;
                }
                
                .summary-grid {
                    grid-template-columns: 1fr;
                }
            }
        `;
    }

    // Print preview in modal
    showPrintPreview(options) {
        const reportHTML = this.generateReportHTML(options);
        
        // Create modal content
        const modalContent = `
            <div class="print-preview-modal">
                <div class="print-preview-header">
                    <h3>معاينة الطباعة</h3>
                    <div class="print-actions">
                        <button class="btn btn-primary" onclick="window.print()">
                            🖨️ طباعة
                        </button>
                        <button class="btn btn-secondary" onclick="AppUtils.closeModal()">
                            إلغاء
                        </button>
                    </div>
                </div>
                <div class="print-preview-content">
                    ${reportHTML}
                </div>
            </div>
        `;

        // Show in modal
        const modal = document.createElement('div');
        modal.id = 'print-preview-modal';
        modal.className = 'modal';
        modal.innerHTML = modalContent;
        
        document.getElementById('modal-overlay').appendChild(modal);
        AppUtils.showModal('print-preview-modal');
    }

    // Export to PDF (using browser print to PDF)
    exportToPDF(options) {
        const printWindow = this.generateReport(options);
        
        // Prompt user to save as PDF
        setTimeout(() => {
            AppUtils.showToast('الرجاء حفظ الملف كـ PDF من نافذة الطباعة', 'info');
        }, 1000);
    }

    // Generate Excel file
    async generateExcel(options) {
        const {
            startDate,
            endDate,
            title = 'تقرير إنتاج معمل البلوك'
        } = options;

        if (!window.blockFlowApp?.storage || !window.XLSX) {
            AppUtils.showToast('المكتبة غير متاحة', 'error');
            return;
        }

        const storage = window.blockFlowApp.storage;
        const dates = storage.getDateRange(startDate, endDate);

        // Prepare workbook
        const wb = XLSX.utils.book_new();
        wb.Props = {
            Title: title,
            Subject: `من ${startDate} إلى ${endDate}`,
            Author: 'Block Flow',
            CreatedDate: new Date()
        };

        // Daily data sheet
        const dailyData = this.prepareDailyData(dates, storage);
        const ws1 = XLSX.utils.aoa_to_sheet(dailyData);
        XLSX.utils.book_append_sheet(wb, ws1, 'البيانات اليومية');

        // Summary sheet
        const summaryData = this.prepareSummaryData(storage.getStatistics(startDate, endDate));
        const ws2 = XLSX.utils.aoa_to_sheet(summaryData);
        XLSX.utils.book_append_sheet(wb, ws2, 'الملخص');

        // Generate and download
        const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'binary' });
        const blob = new Blob([this.s2ab(wbout)], { type: 'application/octet-stream' });
        
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `BlockFlow_Report_${startDate}_to_${endDate}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        AppUtils.showToast('تم تصدير Excel بنجاح', 'success');
    }

    prepareDailyData(dates, storage) {
        const data = [
            [
                'التاريخ',
                'اليوم',
                'الأسمنت المستخدم',
                'الأسمنت المشترى',
                'شاحنات الرمل',
                'شاحنات الأحجار',
                'ساعات المولدة',
                'تعبئة مازوت',
                'ليترات المازوت',
                'تبديل زيت',
                'بلوكات 4 بوصة',
                'بلوكات 6 بوصة',
                'بلوكات 8 بوصة'
            ]
        ];

        dates.forEach(date => {
            const day = storage.getDayData(date);
            const row = [
                date,
                DateUtils.getDayName(date),
                day.cementUsed || 0,
                day.cementBought || 0,
                day.quarryTrucks || 0,
                day.stoneTrucks || 0,
                day.gensetHours || 0,
                day.dieselRefill ? 'نعم' : 'لا',
                day.dieselLiters || 0,
                day.oilChange ? 'نعم' : 'لا',
                day.blocks?.['4']?.good || 0,
                day.blocks?.['6']?.good || 0,
                day.blocks?.['8']?.good || 0
            ];
            data.push(row);
        });

        return data;
    }

    prepareSummaryData(stats) {
        const totalBlocks = 
            stats.blocks['4'].good + 
            stats.blocks['6'].good + 
            stats.blocks['8'].good;

        return [
            ['المؤشر', 'القيمة'],
            ['إجمالي بلوكات 4 بوصة', stats.blocks['4'].good],
            ['إجمالي بلوكات 6 بوصة', stats.blocks['6'].good],
            ['إجمالي بلوكات 8 بوصة', stats.blocks['8'].good],
            ['إجمالي البلوكات', totalBlocks],
            ['', ''],
            ['الأسمنت المحمل', stats.cement.loaded],
            ['الأسمنت المستخدم', stats.cement.used],
            ['المتبقي من الأسمنت', stats.cement.remaining],
            ['', ''],
            ['إجمالي المازوت', stats.diesel.totalLiters + ' لتر'],
            ['إجمالي ساعات المولدة', stats.diesel.totalHours + ' ساعة'],
            ['', ''],
            ['شاحنات الرمل', stats.quarry],
            ['شاحنات الأحجار', stats.stone],
            ['', ''],
            ['آخر تبديل زيت', stats.genset.lastOilChange || 'غير محدد']
        ];
    }

    s2ab(s) {
        const buf = new ArrayBuffer(s.length);
        const view = new Uint8Array(buf);
        for (let i = 0; i < s.length; i++) {
            view[i] = s.charCodeAt(i) & 0xFF;
        }
        return buf;
    }

    // Quick print daily summary
    printDailySummary(date) {
        if (!window.blockFlowApp?.storage) return;

        const storage = window.blockFlowApp.storage;
        const dayData = storage.getDayData(date);
        
        const totalBlocks = ['4', '6', '8'].reduce((total, size) => {
            return total + (dayData.blocks?.[size]?.good || 0);
        }, 0);

        const html = `
            <div class="daily-summary-print">
                <h1>ملخص يوم ${date}</h1>
                <div class="summary-grid">
                    <div class="summary-item">
                        <span>البلوكات المنتجة:</span>
                        <span>${AppUtils.formatNumber(totalBlocks)}</span>
                    </div>
                    <div class="summary-item">
                        <span>الأسمنت المستخدم:</span>
                        <span>${AppUtils.formatNumber(dayData.cementUsed || 0)} كيس</span>
                    </div>
                    <div class="summary-item">
                        <span>ساعات المولدة:</span>
                        <span>${AppUtils.formatNumber(dayData.gensetHours || 0)} ساعة</span>
                    </div>
                    <div class="summary-item">
                        <span>حالة اليوم:</span>
                        <span>${dayData.dayEnded ? 'مغلق' : 'مفتوح'}</span>
                    </div>
                </div>
            </div>
        `;

        const printWindow = window.open('', '_blank', 'width=400,height=300');
        printWindow.document.write(`
            <html dir="rtl">
            <head>
                <style>
                    body { font-family: Tajawal, Arial; margin: 20px; }
                    .daily-summary-print { text-align: center; }
                    .daily-summary-print h1 { color: #2D5016; font-size: 18px; }
                    .summary-grid { margin-top: 20px; }
                    .summary-item { display: flex; justify-content: space-between; margin: 10px 0; }
                </style>
            </head>
            <body>${html}</body>
            </html>
        `);
        printWindow.document.close();
        printWindow.print();
    }
}

// Make it globally available
window.PrintManager = PrintManager;