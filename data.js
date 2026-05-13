/* ========== DATA LAYER ========== */
const ATMData = (() => {
    const STORAGE_KEYS = { ACCOUNTS: 'atm_accounts', TRANSACTIONS: 'atm_transactions' };

    // SHA-256 hash for PIN encryption
    async function hashPIN(pin) {
        const encoder = new TextEncoder();
        const data = encoder.encode(pin + 'SecureBankSalt2026');
        const hash = await crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
    }

    // Seed data - only used on first load
    async function getDefaultAccounts() {
        return [
            { accountNumber: '1234567890', name: 'John Doe', pinHash: await hashPIN('1234'), balance: 5000, withdrawalLimit: 2000, locked: false, failedAttempts: 0, role: 'user' },
            { accountNumber: '0987654321', name: 'Jane Smith', pinHash: await hashPIN('5678'), balance: 12500, withdrawalLimit: 5000, locked: false, failedAttempts: 0, role: 'user' },
            { accountNumber: '1122334455', name: 'Bob Wilson', pinHash: await hashPIN('4321'), balance: 800, withdrawalLimit: 1000, locked: false, failedAttempts: 0, role: 'user' },
            { accountNumber: '9999999999', name: 'Administrator', pinHash: await hashPIN('9999'), balance: 0, withdrawalLimit: 0, locked: false, failedAttempts: 0, role: 'admin' }
        ];
    }

    function getAccounts() {
        const data = localStorage.getItem(STORAGE_KEYS.ACCOUNTS);
        return data ? JSON.parse(data) : null;
    }

    function saveAccounts(accounts) {
        localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(accounts));
    }

    function getAccount(accountNumber) {
        const accounts = getAccounts();
        return accounts ? accounts.find(a => a.accountNumber === accountNumber) : null;
    }

    function updateAccount(accountNumber, updates) {
        const accounts = getAccounts();
        const idx = accounts.findIndex(a => a.accountNumber === accountNumber);
        if (idx === -1) return false;
        accounts[idx] = { ...accounts[idx], ...updates };
        saveAccounts(accounts);
        return true;
    }

    function getTransactions() {
        const data = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
        return data ? JSON.parse(data) : [];
    }

    function saveTransactions(txns) {
        localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(txns));
    }

    function addTransaction(txn) {
        const txns = getTransactions();
        txns.unshift({ ...txn, id: Date.now() + Math.random().toString(36).slice(2, 6), timestamp: new Date().toISOString() });
        saveTransactions(txns);
    }

    async function initialize() {
        if (!getAccounts()) {
            const defaults = await getDefaultAccounts();
            saveAccounts(defaults);
        }
    }

    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }

    function formatDate(isoStr) {
        const d = new Date(isoStr);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ' ' +
               d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    }

    function getAllUsers() {
        const accounts = getAccounts();
        return accounts ? accounts.filter(a => a.role !== 'admin') : [];
    }

    return { hashPIN, getAccounts, saveAccounts, getAccount, updateAccount, getTransactions, saveTransactions, addTransaction, initialize, formatCurrency, formatDate, getAllUsers };
})();
