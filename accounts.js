/* ========== ACCOUNT OPERATIONS ========== */
const ATMAccounts = (() => {
    function getBalance(accountNumber) {
        const acc = ATMData.getAccount(accountNumber);
        return acc ? acc.balance : null;
    }

    function withdraw(accountNumber, amount) {
        amount = parseFloat(amount);
        if (isNaN(amount) || amount <= 0) return { success: false, error: 'Please enter a valid amount.' };
        if (amount % 1 !== 0) return { success: false, error: 'Withdrawal amount must be a whole number.' };
        const acc = ATMData.getAccount(accountNumber);
        if (!acc) return { success: false, error: 'Account not found.' };
        if (amount > acc.balance) return { success: false, error: 'Insufficient funds.' };
        if (amount > acc.withdrawalLimit) return { success: false, error: `Exceeds daily limit of ${ATMData.formatCurrency(acc.withdrawalLimit)}.` };

        ATMData.updateAccount(accountNumber, { balance: acc.balance - amount });
        ATMData.addTransaction({ type: 'WITHDRAWAL', accountNumber, amount, balanceAfter: acc.balance - amount });
        return { success: true, newBalance: acc.balance - amount };
    }

    function deposit(accountNumber, amount) {
        amount = parseFloat(amount);
        if (isNaN(amount) || amount <= 0) return { success: false, error: 'Please enter a valid amount.' };
        const acc = ATMData.getAccount(accountNumber);
        if (!acc) return { success: false, error: 'Account not found.' };

        ATMData.updateAccount(accountNumber, { balance: acc.balance + amount });
        ATMData.addTransaction({ type: 'DEPOSIT', accountNumber, amount, balanceAfter: acc.balance + amount });
        return { success: true, newBalance: acc.balance + amount };
    }

    function transfer(fromAccount, toAccount, amount) {
        amount = parseFloat(amount);
        if (isNaN(amount) || amount <= 0) return { success: false, error: 'Please enter a valid amount.' };
        if (fromAccount === toAccount) return { success: false, error: 'Cannot transfer to the same account.' };
        const from = ATMData.getAccount(fromAccount);
        const to = ATMData.getAccount(toAccount);
        if (!from) return { success: false, error: 'Source account not found.' };
        if (!to) return { success: false, error: 'Recipient account not found.' };
        if (to.role === 'admin') return { success: false, error: 'Cannot transfer to admin account.' };
        if (amount > from.balance) return { success: false, error: 'Insufficient funds.' };

        ATMData.updateAccount(fromAccount, { balance: from.balance - amount });
        ATMData.updateAccount(toAccount, { balance: to.balance + amount });
        ATMData.addTransaction({ type: 'TRANSFER_OUT', accountNumber: fromAccount, amount, balanceAfter: from.balance - amount, relatedAccount: toAccount, relatedName: to.name });
        ATMData.addTransaction({ type: 'TRANSFER_IN', accountNumber: toAccount, amount, balanceAfter: to.balance + amount, relatedAccount: fromAccount, relatedName: from.name });
        return { success: true, newBalance: from.balance - amount, recipientName: to.name };
    }

    return { getBalance, withdraw, deposit, transfer };
})();
