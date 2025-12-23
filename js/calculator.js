/**
 * Block Calculator - Production Calculation Engine
 * ============================================
 */

class BlockCalculator {
    constructor() {
        // Pallet sizes for different block types
        this.PALLET_SIZES = {
            '4': 14, // 4 inch blocks: 14 blocks per pallet
            '6': 10, // 6 inch blocks: 10 blocks per pallet
            '8': 8   // 8 inch blocks: 8 blocks per pallet
        };
        
        this.currentCalculation = {
            blockSize: '4',
            palletCount: 1,
            quality: 'good',
            currentSum: 0,
            history: []
        };
    }

    /**
     * Calculate total blocks from pallet count
     */
    calculateTotalBlocks(blockSize, palletCount) {
        const palletSize = this.PALLET_SIZES[blockSize] || 0;
        return palletSize * Math.max(0, parseInt(palletCount) || 0);
    }

    /**
     * Calculate good and bad blocks based on input
     */
    calculateQualitySplit(totalBlocks, inputCount, quality) {
        const input = Math.max(0, parseInt(inputCount) || 0);
        const total = Math.max(0, parseInt(totalBlocks) || 0);
        
        if (quality === 'good') {
            return {
                good: Math.min(input, total),
                bad: Math.max(0, total - input)
            };
        } else { // bad
            return {
                good: Math.max(0, total - input),
                bad: Math.min(input, total)
            };
        }
    }

    /**
     * Add value to current sum
     */
    addToSum(value) {
        const numValue = parseFloat(value) || 0;
        this.currentCalculation.currentSum += numValue;
        this.currentCalculation.history.push(numValue);
        return this.currentCalculation.currentSum;
    }

    /**
     * Undo last addition
     */
    undoLastSum() {
        if (this.currentCalculation.history.length > 0) {
            const lastValue = this.currentCalculation.history.pop();
            this.currentCalculation.currentSum -= lastValue;
            return { success: true, removed: lastValue, newSum: this.currentCalculation.currentSum };
        }
        return { success: false, removed: 0, newSum: this.currentCalculation.currentSum };
    }

    /**
     * Reset calculator
     */
    resetCalculator() {
        this.currentCalculation = {
            blockSize: '4',
            palletCount: 1,
            quality: 'good',
            currentSum: 0,
            history: []
        };
    }

    /**
     * Get final calculation result
     */
    getFinalResult() {
        const totalBlocks = this.calculateTotalBlocks(
            this.currentCalculation.blockSize, 
            this.currentCalculation.palletCount
        );
        
        const qualitySplit = this.calculateQualitySplit(
            totalBlocks,
            this.currentCalculation.currentSum,
            this.currentCalculation.quality
        );

        return {
            totalBlocks,
            goodBlocks: qualitySplit.good,
            badBlocks: qualitySplit.bad,
            blockSize: this.currentCalculation.blockSize,
            palletCount: this.currentCalculation.palletCount,
            quality: this.currentCalculation.quality,
            sumValue: this.currentCalculation.currentSum
        };
    }

    /**
     * Update calculation parameters
     */
    updateParameters(params) {
        if (params.blockSize) this.currentCalculation.blockSize = params.blockSize;
        if (params.palletCount) this.currentCalculation.palletCount = params.palletCount;
        if (params.quality) this.currentCalculation.quality = params.quality;
    }

    /**
     * Get current sum
     */
    getCurrentSum() {
        return this.currentCalculation.currentSum;
    }

    /**
     * Validate input value
     */
    validateInput(value) {
        const num = parseFloat(value);
        
        if (isNaN(num)) {
            return { valid: false, error: 'القيمة يجب أن تكون رقماً' };
        }
        
        if (num < 0) {
            return { valid: false, error: 'القيمة يجب أن تكون موجبة' };
        }
        
        return { valid: true, value: num };
    }

    /**
     * Format number for display
     */
    formatNumber(number) {
        return new Intl.NumberFormat('ar-SA').format(Math.round(number));
    }

    /**
     * Calculate production efficiency
     */
    calculateEfficiency(goodBlocks, totalBlocks) {
        if (totalBlocks === 0) return 0;
        return (goodBlocks / totalBlocks) * 100;
    }

    /**
     * Calculate cement usage per block
     */
    calculateCementPerBlock(cementUsed, totalBlocks) {
        if (totalBlocks === 0) return 0;
        return cementUsed / totalBlocks;
    }

    /**
     * Calculate production cost estimation
     */
    calculateCostEstimate(blocksData, materialsData) {
        const totalBlocks = 
            (blocksData['4']?.good || 0) + 
            (blocksData['6']?.good || 0) + 
            (blocksData['8']?.good || 0);
        
        const cementCost = (materialsData.cementUsed || 0) * 12; // Assuming 12 currency per bag
        const dieselCost = (materialsData.dieselLiters || 0) * 1.5; // Assuming 1.5 currency per liter
        
        return {
            totalCost: cementCost + dieselCost,
            costPerBlock: totalBlocks > 0 ? (cementCost + dieselCost) / totalBlocks : 0,
            cementCost,
            dieselCost
        };
    }

    /**
     * Generate production report
     */
    generateProductionReport(dayData) {
        const blocks = dayData.blocks || {};
        const totalGoodBlocks = 
            (blocks['4']?.good || 0) + 
            (blocks['6']?.good || 0) + 
            (blocks['8']?.good || 0);
        
        const totalBadBlocks = 
            (blocks['4']?.bad || 0) + 
            (blocks['6']?.bad || 0) + 
            (blocks['8']?.bad || 0);
        
        const totalBlocks = totalGoodBlocks + totalBadBlocks;
        
        return {
            totalBlocks,
            totalGoodBlocks,
            totalBadBlocks,
            efficiency: this.calculateEfficiency(totalGoodBlocks, totalBlocks),
            cementPerBlock: this.calculateCementPerBlock(dayData.cementUsed || 0, totalBlocks),
            blocksBySize: blocks
        };
    }

    /**
     * Compare production between two periods
     */
    compareProduction(period1Data, period2Data) {
        const p1Total = this.getTotalBlocks(period1Data);
        const p2Total = this.getTotalBlocks(period2Data);
        
        const p1Good = this.getTotalGoodBlocks(period1Data);
        const p2Good = this.getTotalGoodBlocks(period2Data);
        
        return {
            totalBlocksChange: p2Total - p1Total,
            goodBlocksChange: p2Good - p1Good,
            efficiencyChange: 
                this.calculateEfficiency(p2Good, p2Total) - 
                this.calculateEfficiency(p1Good, p1Total),
            totalBlocksPercentChange: p1Total > 0 ? ((p2Total - p1Total) / p1Total) * 100 : 0,
            goodBlocksPercentChange: p1Good > 0 ? ((p2Good - p1Good) / p1Good) * 100 : 0
        };
    }

    getTotalBlocks(data) {
        let total = 0;
        ['4', '6', '8'].forEach(size => {
            if (data.blocks && data.blocks[size]) {
                total += (data.blocks[size].good || 0) + (data.blocks[size].bad || 0);
            }
        });
        return total;
    }

    getTotalGoodBlocks(data) {
        let total = 0;
        ['4', '6', '8'].forEach(size => {
            if (data.blocks && data.blocks[size]) {
                total += data.blocks[size].good || 0;
            }
        });
        return total;
    }

    /**
     * Get pallet size for block type
     */
    getPalletSize(blockSize) {
        return this.PALLET_SIZES[blockSize] || 0;
    }

    /**
     * Get all pallet sizes
     */
    getPalletSizes() {
        return { ...this.PALLET_SIZES };
    }

    /**
     * Calculate blocks from pallets
     */
    calculateFromPallets(blockSize, pallets) {
        const palletSize = this.getPalletSize(blockSize);
        return palletSize * Math.max(0, parseInt(pallets) || 0);
    }

    /**
     * Calculate pallets needed for blocks
     */
    calculatePalletsNeeded(blockSize, blocks) {
        const palletSize = this.getPalletSize(blockSize);
        if (palletSize === 0) return 0;
        return Math.ceil(Math.max(0, parseInt(blocks) || 0) / palletSize);
    }

    /**
     * Validate block calculation inputs
     */
    validateCalculationInputs(blockSize, palletCount, sumValue) {
        const errors = [];
        
        if (!['4', '6', '8'].includes(blockSize)) {
            errors.push('نوع البلوك غير صالح');
        }
        
        if (!Number.isInteger(palletCount) || palletCount < 1) {
            errors.push('عدد الطبالي يجب أن يكون رقماً صحيحاً موجباً');
        }
        
        if (sumValue < 0) {
            errors.push('القيمة المدخلة يجب أن تكون موجبة');
        }
        
        return {
            valid: errors.length === 0,
            errors
        };
    }
}

// Make it globally available
window.BlockCalculator = BlockCalculator;