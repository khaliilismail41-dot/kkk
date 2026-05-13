/* ========== TRANSACTIONS ========== */
const ATMTransactions = (() => {
    function getMiniStatement(accountNumber, count = 10) {
        const all = ATMData.getTransactions();
        return all.filter(t => t.accountNumber === accountNumber).slice(0, count);
    }

    function getAllTransactions(count = 50) {
        return ATMData.getTransactions().slice(0, count);
    }

    function getTxIcon(type) {
        const icons = { WITHDRAWAL: '🏧', DEPOSIT: '💵', TRANSFER_OUT: '📤', TRANSFER_IN: '📥' };
        return icons[type] || '💱';
    }

    function getTxLabel(type) {
        const labels = { WITHDRAWAL: 'Withdrawal', DEPOSIT: 'Deposit', TRANSFER_OUT: 'Transfer Sent', TRANSFER_IN: 'Transfer Received' };
        return labels[type] || type;
    }

    function isCredit(type) {
        return type === 'DEPOSIT' || type === 'TRANSFER_IN';
    }

    return { getMiniStatement, getAllTransactions, getTxIcon, getTxLabel, isCredit };
})();
