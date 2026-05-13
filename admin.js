/* ========== ADMIN PANEL ========== */
const ATMAdmin = (() => {
    function addUser(name, accountNumber, pinHash, initialBalance, withdrawalLimit) {
        if (!name || name.length < 2) return { success: false, error: 'Name must be at least 2 characters.' };
        if (!accountNumber || !/^\d{10}$/.test(accountNumber)) return { success: false, error: 'Account number must be 10 digits.' };
        if (ATMData.getAccount(accountNumber)) return { success: false, error: 'Account number already exists.' };
        if (initialBalance < 0) return { success: false, error: 'Balance cannot be negative.' };

        const accounts = ATMData.getAccounts();
        accounts.push({
            accountNumber, name, pinHash,
            balance: parseFloat(initialBalance) || 0,
            withdrawalLimit: parseFloat(withdrawalLimit) || 2000,
            locked: false, failedAttempts: 0, role: 'user'
        });
        ATMData.saveAccounts(accounts);
        return { success: true };
    }

    function removeUser(accountNumber) {
        if (accountNumber === '9999999999') return { success: false, error: 'Cannot remove admin account.' };
        const accounts = ATMData.getAccounts();
        const idx = accounts.findIndex(a => a.accountNumber === accountNumber);
        if (idx === -1) return { success: false, error: 'Account not found.' };
        accounts.splice(idx, 1);
        ATMData.saveAccounts(accounts);
        return { success: true };
    }

    function unlockUser(accountNumber) {
        return ATMData.updateAccount(accountNumber, { locked: false, failedAttempts: 0 });
    }

    function setWithdrawalLimit(accountNumber, limit) {
        limit = parseFloat(limit);
        if (isNaN(limit) || limit < 100) return { success: false, error: 'Limit must be at least $100.' };
        ATMData.updateAccount(accountNumber, { withdrawalLimit: limit });
        return { success: true };
    }

    return { addUser, removeUser, unlockUser, setWithdrawalLimit };
})();
