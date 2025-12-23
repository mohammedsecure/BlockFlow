/**
 * End Day Controller - Daily Data Entry
 * ============================================
 */

class EndDayController {
    constructor() {
        this.selectedDate = new Date();
        this.calculator = new BlockCalculator();
        this.isEditMode = false;
        this.editingDate = null;
        this.autoSaveTimer = null;
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.initializeCalculator();
        this.loadTodayData();
    }

    setupEventListeners() {
        // Date navigation
        document.getElementById('prev-date')?.addEventListener('click', () => {
            this.navigateDate(-1);
        });
        
        document.getElementById('next-date')?.addEventListener('click', () => {
            this.navigateDate(1);
        });

        // Edit button
        document.getElementById('edit-day-btn')?.addEventListener('click', () => {
            this.enableEditMode();
        });

        // Material inputs
        this.setupMaterialInputs();
        
        // Generator inputs
        this.setupGeneratorInputs();
        
        // Block calculator
        this.setupBlockCalculator();
        
        // End day button
        document.getElementById('end-day-btn')?.addEventListener('click', () => {
            this.handleEndDay();
        });

        // Auto-save on input changes
        this.setupAutoSave();
    }

    setupMaterialInputs() {
        // Quarry trucks
        const quarryInput = document.getElementById('quarry-trucks');
        quarryInput?.addEventListener('input', () => {
            this.validateNumberInput(quarryInput);
            this.scheduleAutoSave();
        });

        // Stone trucks
        const stoneInput = document.getElementById('stone-trucks');
        stoneInput?.addEventListener('input', () => {
            this.validateNumberInput(stoneInput);
            this.scheduleAutoSave();
        });

        // Cement used
        const cementUsedInput = document.getElementById('cement-used');
        cementUsedInput?.addEventListener('input', () => {
            this.validateNumberInput(cementUsedInput);
            this.scheduleAutoSave();
        });

        // Cement bought checkbox and input
        const cementBoughtCheck = document.getElementById('cement-bought-check');
        const cementBoughtInput = document.getElementById('cement-bought');
        
        cementBoughtCheck?.addEventListener('change', () => {
            if (cementBoughtInput) {
                cementBoughtInput.disabled = !cementBoughtCheck.checked;
                if (cementBoughtCheck.checked) {
                    cementBoughtInput.focus();
                } else {
                    cementBoughtInput.value = '';
                }
            }
            this.scheduleAutoSave();
        });

        cementBoughtInput?.addEventListener('input', () => {
            this.validateNumberInput(cementBoughtInput);
            this.scheduleAutoSave();
        });
    }

    setupGeneratorInputs() {
        // Genset hours
        const gensetHoursInput = document.getElementById('genset-hours');
        gensetHoursInput?.addEventListener('input', () => {
            this.validateNumberInput(gensetHoursInput, true); // Allow decimals
            this.scheduleAutoSave();
        });

        // Diesel refill
        const dieselCheck = document.getElementById('diesel-refill-check');
        const dieselLitersInput = document.getElementById('diesel-liters');
        const gensetAfterRefillInput = document.getElementById('genset-hours-after-refill');
        
        dieselCheck?.addEventListener('change', () => {
            const disabled = !dieselCheck.checked;
            if (dieselLitersInput) {
                dieselLitersInput.disabled = disabled;
                if (!disabled) dieselLitersInput.focus();
            }
            if (gensetAfterRefillInput) {
                gensetAfterRefillInput.disabled = disabled;
                if (!disabled && !dieselLitersInput?.value) gensetAfterRefillInput.focus();
            }
            
            if (disabled) {
                if (dieselLitersInput) dieselLitersInput.value = '';
                if (gensetAfterRefillInput) gensetAfterRefillInput.value = '';
            }
            
            this.scheduleAutoSave();
        });

        dieselLitersInput?.addEventListener('input', () => {
            this.validateNumberInput(dieselLitersInput);
            this.scheduleAutoSave();
        });

        gensetAfterRefillInput?.addEventListener('input', () => {
            this.validateNumberInput(gensetAfterRefillInput, true);
            this.scheduleAutoSave();
        });

        // Oil change
        const oilChangeCheck = document.getElementById('oil-change-check');
        oilChangeCheck?.addEventListener('change', () => {
            this.scheduleAutoSave();
        });
    }

    setupBlockCalculator() {
        // Block size selector
        const blockSizeSelect = document.getElementById('block-size');
        blockSizeSelect?.addEventListener('change', () => {
            this.updateCalculatorDisplay();
            this.scheduleAutoSave();
        });

        // Pallet count input
        const palletCountInput = document.getElementById('pallet-count');
        palletCountInput?.addEventListener('input', () => {
            this.validateNumberInput(palletCountInput);
            this.updateCalculatorDisplay();
            this.scheduleAutoSave();
        });

        // Quality selector
        const qualitySelect = document.getElementById('block-quality');
        qualitySelect?.addEventListener('change', () => {
            this.updateCalculatorDisplay();
            this.scheduleAutoSave();
        });

        // Calculator input and buttons
        const calcInput = document.getElementById('calc-input');
        const addBtn = document.getElementById('add-to-sum');
        const endSumBtn = document.getElementById('end-sum-btn');
        const undoBtn = document.getElementById('undo-sum-btn');
        const restartBtn = document.getElementById('restart-sum-btn');

        calcInput?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.addToSum();
            }
        });

        addBtn?.addEventListener('click', () => {
            this.addToSum();
        });

        endSumBtn?.addEventListener('click', () => {
            this.endSumCalculation();
        });

        undoBtn?.addEventListener('click', () => {
            this.undoLastSum();
        });

        restartBtn?.addEventListener('click', () => {
            this.restartCalculator();
        });
    }

    setupAutoSave() {
        // Auto-save every 5 minutes
        setInterval(() => {
            this.performAutoSave();
        }, 300000);
    }

    scheduleAutoSave() {
        if (this.autoSaveTimer) {
            clearTimeout(this.autoSaveTimer);
        }
        
        this.autoSaveTimer = setTimeout(() => {
            this.performAutoSave();
        }, 5000); // Save after 5 seconds of inactivity
    }

    performAutoSave() {
        if (this.isEditMode) return; // Don't auto-save in edit mode
        
        const data = this.collectFormData();
        const dateKey = DateUtils.formatDate(this.selectedDate);
        
        // Save as draft (not ended)
        window.blockFlowApp?.storage?.setDayData(dateKey, {
            ...data,
            dayEnded: false
        });
    }

    loadTodayData() {
        this.selectedDate = new Date();
        this.updateDateDisplay();
        this.loadDayData();
    }

    navigateDate(days) {
        this.selectedDate = DateUtils.addDays(this.selectedDate, days);
        this.updateDateDisplay();
        this.loadDayData();
        this.resetEditMode();
    }

    updateDateDisplay() {
        const dayNameElement = document.getElementById('selected-day-name');
        const dateElement = document.getElementById('selected-date');
        const editBtn = document.getElementById('edit-day-btn');

        if (dayNameElement) {
            dayNameElement.textContent = DateUtils.getDayName(this.selectedDate);
        }

        if (dateElement) {
            dateElement.textContent = DateUtils.formatDate(this.selectedDate);
        }

        // Show/hide edit button for past dates
        if (editBtn) {
            const isPast = DateUtils.isPast(this.selectedDate) && !DateUtils.isToday(this.selectedDate);
            const isToday = DateUtils.isToday(this.selectedDate);
            const dayData = window.blockFlowApp?.storage?.getDayData(DateUtils.formatDate(this.selectedDate));
            
            editBtn.style.display = (isPast || (isToday && dayData?.dayEnded)) ? 'block' : 'none';
        }
    }

    loadDayData() {
        if (!window.blockFlowApp?.storage) return;

        const dateKey = DateUtils.formatDate(this.selectedDate);
        const dayData = window.blockFlowApp.storage.getDayData(dateKey);

        // Load form data
        this.populateForm(dayData);
        
        // Load calculator data
        this.loadCalculatorData(dayData);
        
        // Handle future dates (disable inputs)
        this.handleFutureDate();
    }

    populateForm(dayData) {
        const fields = {
            'quarry-trucks': dayData.quarryTrucks || 0,
            'stone-trucks': dayData.stoneTrucks || 0,
            'cement-used': dayData.cementUsed || 0,
            'cement-bought': dayData.cementBought || 0,
            'genset-hours': dayData.gensetHours || 0,
            'diesel-liters': dayData.dieselLiters || 0,
            'genset-hours-after-refill': dayData.gensetHoursAfterRefill || 0
        };

        Object.keys(fields).forEach(fieldId => {
            const element = document.getElementById(fieldId);
            if (element) {
                element.value = fields[fieldId] || '';
            }
        });

        // Checkboxes
        const checkboxes = {
            'cement-bought-check': dayData.cementBought > 0,
            'diesel-refill-check': dayData.dieselRefill,
            'oil-change-check': dayData.oilChange
        };

        Object.keys(checkboxes).forEach(fieldId => {
            const element = document.getElementById(fieldId);
            if (element) {
                element.checked = checkboxes[fieldId];
                // Trigger change event to enable/disable related inputs
                element.dispatchEvent(new Event('change'));
            }
        });
    }

    loadCalculatorData(dayData) {
        if (!dayData.blocks) return;

        // Find the block size with data (prioritize larger blocks)
        const blockSizes = ['8', '6', '4'];
        let activeSize = '4';
        let totalGood = 0;
        let totalBad = 0;

        blockSizes.forEach(size => {
            if (dayData.blocks[size] && (dayData.blocks[size].good > 0 || dayData.blocks[size].bad > 0)) {
                activeSize = size;
                totalGood = dayData.blocks[size].good || 0;
                totalBad = dayData.blocks[size].bad || 0;
            }
        });

        // Update calculator UI
        const blockSizeSelect = document.getElementById('block-size');
        if (blockSizeSelect) blockSizeSelect.value = activeSize;

        // Determine quality and sum
        const quality = totalGood >= totalBad ? 'good' : 'bad';
        const sumValue = Math.max(totalGood, totalBad);

        const qualitySelect = document.getElementById('block-quality');
        if (qualitySelect) qualitySelect.value = quality;

        // Update calculator state
        this.calculator.resetCalculator();
        if (sumValue > 0) {
            this.calculator.addToSum(sumValue);
        }

        this.updateCalculatorDisplay();
    }

    handleFutureDate() {
        const isFuture = DateUtils.isFuture(this.selectedDate);
        const inputs = document.querySelectorAll('#end-day-page input, #end-day-page select, #end-day-page button');
        
        inputs.forEach(input => {
            if (input.id !== 'prev-date' && input.id !== 'next-date') {
                input.disabled = isFuture;
            }
        });

        // Special handling for tomorrow if today is ended
        if (DateUtils.isToday(DateUtils.addDays(this.selectedDate, -1))) {
            const yesterdayKey = DateUtils.formatDate(DateUtils.addDays(this.selectedDate, -1));
            const yesterdayData = window.blockFlowApp?.storage?.getDayData(yesterdayKey);
            
            if (yesterdayData?.dayEnded) {
                // Enable inputs for tomorrow
                inputs.forEach(input => {
                    if (input.id !== 'prev-date' && input.id !== 'next-date') {
                        input.disabled = false;
                    }
                });
            }
        }
    }

    collectFormData() {
        return {
            quarryTrucks: parseInt(document.getElementById('quarry-trucks')?.value) || 0,
            stoneTrucks: parseInt(document.getElementById('stone-trucks')?.value) || 0,
            cementUsed: parseInt(document.getElementById('cement-used')?.value) || 0,
            cementBought: parseInt(document.getElementById('cement-bought')?.value) || 0,
            gensetHours: parseFloat(document.getElementById('genset-hours')?.value) || 0,
            dieselRefill: document.getElementById('diesel-refill-check')?.checked || false,
            dieselLiters: parseInt(document.getElementById('diesel-liters')?.value) || 0,
            gensetHoursAfterRefill: parseFloat(document.getElementById('genset-hours-after-refill')?.value) || 0,
            oilChange: document.getElementById('oil-change-check')?.checked || false,
            blocks: this.getBlockData()
        };
    }

    getBlockData() {
        const result = this.calculator.getFinalResult();
        
        return {
            [result.blockSize]: {
                good: result.goodBlocks,
                bad: result.badBlocks
            }
        };
    }

    initializeCalculator() {
        this.updateCalculatorDisplay();
    }

    updateCalculatorDisplay() {
        const blockSize = document.getElementById('block-size')?.value || '4';
        const palletCount = parseInt(document.getElementById('pallet-count')?.value) || 1;
        const quality = document.getElementById('block-quality')?.value || 'good';

        // Update calculator parameters
        this.calculator.updateParameters({ blockSize, palletCount, quality });

        // Calculate total blocks
        const totalBlocks = this.calculator.calculateTotalBlocks(blockSize, palletCount);
        const totalElement = document.getElementById('total-blocks');
        if (totalElement) {
            totalElement.textContent = AppUtils.formatNumber(totalBlocks);
        }

        // Update current sum
        const sumElement = document.getElementById('current-sum');
        if (sumElement) {
            sumElement.textContent = AppUtils.formatNumber(this.calculator.getCurrentSum());
        }

        // Update final result if calculation is complete
        if (this.calculator.getCurrentSum() > 0) {
            this.showFinalResult();
        }
    }

    addToSum() {
        const input = document.getElementById('calc-input');
        if (!input) return;

        const validation = this.calculator.validateInput(input.value);
        if (!validation.valid) {
            AppUtils.showToast(validation.error, 'error');
            return;
        }

        const newSum = this.calculator.addToSum(validation.value);
        input.value = '';
        
        this.updateCalculatorDisplay();
        this.scheduleAutoSave();
    }

    endSumCalculation() {
        const input = document.getElementById('calc-input');
        if (input && input.value) {
            this.addToSum();
        }
        
        this.showFinalResult();
        this.scheduleAutoSave();
    }

    undoLastSum() {
        const result = this.calculator.undoLastSum();
        if (result.success) {
            this.updateCalculatorDisplay();
            AppUtils.showToast(`تم إلغاء ${AppUtils.formatNumber(result.removed)}`, 'success');
            this.scheduleAutoSave();
        }
    }

    restartCalculator() {
        this.calculator.resetCalculator();
        this.updateCalculatorDisplay();
        this.hideFinalResult();
        AppUtils.showToast('تم إعادة الحساب', 'success');
        this.scheduleAutoSave();
    }

    showFinalResult() {
        const result = this.calculator.getFinalResult();
        const resultDiv = document.getElementById('final-result');
        
        if (resultDiv) {
            resultDiv.style.display = 'block';
            
            document.getElementById('result-total').textContent = AppUtils.formatNumber(result.totalBlocks);
            document.getElementById('result-good').textContent = AppUtils.formatNumber(result.goodBlocks);
            document.getElementById('result-bad').textContent = AppUtils.formatNumber(result.badBlocks);
            
            // Update labels based on quality
            const goodLabel = document.getElementById('result-good-label');
            const badLabel = document.getElementById('result-bad-label');
            
            if (result.quality === 'good') {
                goodLabel.textContent = 'الجيد:';
                badLabel.textContent = 'الرديء:';
            } else {
                goodLabel.textContent = 'الجيد:';
                badLabel.textContent = 'الرديء:';
            }
        }
    }

    hideFinalResult() {
        const resultDiv = document.getElementById('final-result');
        if (resultDiv) {
            resultDiv.style.display = 'none';
        }
    }

    enableEditMode() {
        this.isEditMode = true;
        this.editingDate = DateUtils.formatDate(this.selectedDate);
        
        // Change button text
        const endDayBtn = document.getElementById('end-day-btn');
        if (endDayBtn) {
            endDayBtn.textContent = `حفظ التعديلات لليوم ${this.editingDate}`;
            endDayBtn.classList.add('edit-mode');
        }
        
        AppUtils.showToast('وضع التعديل مفعل', 'info');
    }

    resetEditMode() {
        this.isEditMode = false;
        this.editingDate = null;
        
        // Reset button
        const endDayBtn = document.getElementById('end-day-btn');
        if (endDayBtn) {
            endDayBtn.textContent = 'إغلاق اليوم';
            endDayBtn.classList.remove('edit-mode');
        }
    }

    async handleEndDay() {
        const data = this.collectFormData();
        const dateKey = DateUtils.formatDate(this.selectedDate);
        
        // Validate data
        if (!this.validateData(data)) {
            return;
        }

        // Show confirmation modal
        this.showEndDaySummary(data, dateKey);
    }

    validateData(data) {
        // Basic validation
        if (data.dieselRefill && (!data.dieselLiters || !data.gensetHoursAfterRefill)) {
            AppUtils.showToast('الرجاء إدخال بيانات التعبئة الكاملة', 'error');
            return false;
        }

        if (data.cementBought > 0 && !document.getElementById('cement-bought-check').checked) {
            AppUtils.showToast('الرجاء تحديد خيار شراء الأسمنت', 'error');
            return false;
        }

        return true;
    }

    showEndDaySummary(data, dateKey) {
        const summaryContent = document.getElementById('summary-content');
        if (!summaryContent) return;

        const result = this.calculator.getFinalResult();
        
        summaryContent.innerHTML = `
            <div class="summary-section">
                <h3>📊 ملخص يوم ${dateKey}</h3>
                
                <div class="summary-grid">
                    <div class="summary-item">
                        <span class="label">الأسمنت المستخدم:</span>
                        <span class="value">${AppUtils.formatNumber(data.cementUsed)} كيس</span>
                    </div>
                    
                    ${data.cementBought > 0 ? `
                    <div class="summary-item">
                        <span class="label">الأسمنت المشترى:</span>
                        <span class="value">${AppUtils.formatNumber(data.cementBought)} كيس</span>
                    </div>
                    ` : ''}
                    
                    ${data.quarryTrucks > 0 ? `
                    <div class="summary-item">
                        <span class="label">شاحنات الرمل:</span>
                        <span class="value">${AppUtils.formatNumber(data.quarryTrucks)}</span>
                    </div>
                    ` : ''}
                    
                    ${data.stoneTrucks > 0 ? `
                    <div class="summary-item">
                        <span class="label">شاحنات الأحجار:</span>
                        <span class="value">${AppUtils.formatNumber(data.stoneTrucks)}</span>
                    </div>
                    ` : ''}
                    
                    <div class="summary-item">
                        <span class="label">ساعات المولدة:</span>
                        <span class="value">${AppUtils.formatNumber(data.gensetHours)} ساعة</span>
                    </div>
                    
                    ${data.dieselRefill ? `
                    <div class="summary-item">
                        <span class="label">تعبئة مازوت:</span>
                        <span class="value">${AppUtils.formatNumber(data.dieselLiters)} لتر</span>
                    </div>
                    ` : ''}
                    
                    ${data.oilChange ? `
                    <div class="summary-item">
                        <span class="label">تبديل زيت:</span>
                        <span class="value">نعم</span>
                    </div>
                    ` : ''}
                </div>
                
                ${result.totalBlocks > 0 ? `
                <div class="summary-section">
                    <h4>🏗️ إنتاج البلوكات</h4>
                    <div class="summary-grid">
                        <div class="summary-item">
                            <span class="label">إجمالي البلوكات:</span>
                            <span class="value">${AppUtils.formatNumber(result.totalBlocks)}</span>
                        </div>
                        <div class="summary-item">
                            <span class="label">الجيد:</span>
                            <span class="value">${AppUtils.formatNumber(result.goodBlocks)}</span>
                        </div>
                        <div class="summary-item">
                            <span class="label">الرديء:</span>
                            <span class="value">${AppUtils.formatNumber(result.badBlocks)}</span>
                        </div>
                    </div>
                </div>
                ` : ''}
            </div>
        `;

        AppUtils.showModal('end-day-summary-modal');
        
        // Setup confirmation handlers
        document.getElementById('confirm-end-day').onclick = () => {
            this.confirmEndDay(data, dateKey);
        };
        
        document.getElementById('cancel-end-day').onclick = () => {
            AppUtils.closeModal();
        };
    }

    async confirmEndDay(data, dateKey) {
        AppUtils.closeModal();
        
        try {
            if (this.isEditMode) {
                // Edit existing day
                await window.blockFlowApp.storage.editDay(dateKey, data);
                await window.blockFlowApp.storage.recalculateSubsequentDays(dateKey);
                AppUtils.showToast('تم تحديث البيانات بنجاح', 'success');
                this.resetEditMode();
            } else {
                // End new day
                await window.blockFlowApp.storage.endDay(dateKey, data);
                AppUtils.showToast('تم إغلاق اليوم بنجاح', 'success');
            }
            
            // Refresh displays
            this.refreshData();
            if (window.blockFlowApp.controlPanel) {
                window.blockFlowApp.controlPanel.refreshData();
            }
            
        } catch (error) {
            console.error('Error ending day:', error);
            AppUtils.showToast('فشل في حفظ البيانات', 'error');
        }
    }

    validateNumberInput(input, allowDecimal = false) {
        let value = input.value;
        
        // Remove non-numeric characters except decimal point
        if (allowDecimal) {
            value = value.replace(/[^0-9.]/g, '');
            // Ensure only one decimal point
            const parts = value.split('.');
            if (parts.length > 2) {
                value = parts[0] + '.' + parts.slice(1).join('');
            }
        } else {
            value = value.replace(/[^0-9]/g, '');
        }
        
        input.value = value;
    }

    // Utility methods
    refreshData() {
        this.loadDayData();
    }

    onPageShow() {
        this.loadDayData();
    }

    // Cleanup
    destroy() {
        if (this.autoSaveTimer) {
            clearTimeout(this.autoSaveTimer);
        }
    }
}

// Add CSS for edit mode
const editModeStyles = `
.edit-mode {
    background-color: var(--warning-color) !important;
}

.edit-mode:hover {
    background-color: #F57C00 !important;
}

.summary-section {
    margin-bottom: 24px;
}

.summary-section h3, .summary-section h4 {
    color: var(--primary-color);
    margin-bottom: 16px;
    border-bottom: 2px solid var(--border-color);
    padding-bottom: 8px;
}

.summary-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 12px;
}

.summary-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 12px;
    background: var(--background-color);
    border-radius: 6px;
}

.summary-item .label {
    color: var(--text-secondary);
    font-size: 0.9rem;
}

.summary-item .value {
    color: var(--text-primary);
    font-weight: 600;
}
`;

// Inject styles
const styleSheet = document.createElement('style');
styleSheet.textContent = editModeStyles;
document.head.appendChild(styleSheet);