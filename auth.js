/* ========== AUTHENTICATION ========== */
const ATMAuth = (() => {
    const MAX_ATTEMPTS = 3;
    const SESSION_TIMEOUT_MS = 2 * 60 * 1000; // 2 minutes
    let sessionTimer = null;
    let countdownInterval = null;
    let currentUser = null;

    function validateCard(accountNumber) {
        if (!accountNumber || accountNumber.length !== 10 || !/^\d{10}$/.test(accountNumber)) {
            return { success: false, error: 'Please enter a valid 10-digit account number.' };
        }
        const account = ATMData.getAccount(accountNumber);
        if (!account) return { success: false, error: 'Account not found. Please check your number.' };
        if (account.locked) return { success: false, error: 'Account is locked. Contact your bank.' };
        return { success: true, account };
    }

    async function validatePIN(accountNumber, pin) {
        if (!pin || pin.length !== 4) return { success: false, error: 'PIN must be 4 digits.' };
        const account = ATMData.getAccount(accountNumber);
        if (!account) return { success: false, error: 'Account not found.' };
        if (account.locked) return { success: false, error: 'Account is locked.' };

        const pinHash = await ATMData.hashPIN(pin);
        if (pinHash === account.pinHash) {
            ATMData.updateAccount(accountNumber, { failedAttempts: 0 });
            return { success: true };
        }

        const newAttempts = (account.failedAttempts || 0) + 1;
        const remaining = MAX_ATTEMPTS - newAttempts;
        if (newAttempts >= MAX_ATTEMPTS) {
            ATMData.updateAccount(accountNumber, { failedAttempts: newAttempts, locked: true });
            return { success: false, error: 'Account locked! Too many failed attempts.', locked: true };
        }
        ATMData.updateAccount(accountNumber, { failedAttempts: newAttempts });
        return { success: false, error: `Incorrect PIN. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.`, remaining };
    }

    function startSession(account) {
        currentUser = account;
        resetSessionTimer();
    }

    function resetSessionTimer() {
        clearTimeout(sessionTimer);
        clearInterval(countdownInterval);
        let remaining = SESSION_TIMEOUT_MS;
        const indicator = document.getElementById('sessionIndicator');
        const timerEl = document.getElementById('sessionTimer');
        if (indicator) indicator.style.display = 'flex';
        countdownInterval = setInterval(() => {
            remaining -= 1000;
            if (remaining <= 0) remaining = 0;
            const m = Math.floor(remaining / 60000);
            const s = Math.floor((remaining % 60000) / 1000);
            if (timerEl) timerEl.textContent = `${m}:${s.toString().padStart(2, '0')}`;
        }, 1000);
        sessionTimer = setTimeout(() => {
            endSession();
            if (typeof ATMApp !== 'undefined') ATMApp.onSessionTimeout();
        }, SESSION_TIMEOUT_MS);
    }

    function endSession() {
        clearTimeout(sessionTimer);
        clearInterval(countdownInterval);
        currentUser = null;
        const indicator = document.getElementById('sessionIndicator');
        if (indicator) indicator.style.display = 'none';
    }

    function getCurrentUser() { return currentUser; }
    function isLoggedIn() { return currentUser !== null; }

    return { validateCard, validatePIN, startSession, endSession, resetSessionTimer, getCurrentUser, isLoggedIn };
})();
