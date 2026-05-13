/* ========== MAIN APP CONTROLLER ========== */
const ATMApp = (() => {
    const screen = document.getElementById('atmScreen');
    let accountInput = '';
    let pinInput = '';
    let currentAccountNumber = '';

    // ---- Toast ----
    function toast(msg, type = 'info') {
        const c = document.getElementById('toastContainer');
        const t = document.createElement('div');
        t.className = `toast toast-${type}`;
        t.textContent = msg;
        c.appendChild(t);
        setTimeout(() => t.remove(), 3000);
    }

    // ---- Screen Navigation ----
    function showScreen(id) {
        if (ATMAuth.isLoggedIn()) ATMAuth.resetSessionTimer();
        screen.innerHTML = '';
        const html = screens[id]();
        screen.innerHTML = `<section class="screen active">${html}</section>`;
        if (bindings[id]) bindings[id]();
    }

    // ---- Screen Templates ----
    const screens = {
        welcome: () => `
            <div class="screen-content welcome-screen">
                <div class="welcome-animation"><div class="card-slot-visual"><div class="slot-glow"></div>
                    <svg class="card-icon" width="80" height="56" viewBox="0 0 80 56" fill="none"><rect x="2" y="2" width="76" height="52" rx="8" stroke="currentColor" stroke-width="2.5"/><rect x="12" y="12" width="20" height="14" rx="3" fill="currentColor" opacity="0.3"/><line x1="12" y1="36" x2="68" y2="36" stroke="currentColor" stroke-width="2" opacity="0.4"/><line x1="12" y1="42" x2="45" y2="42" stroke="currentColor" stroke-width="2" opacity="0.3"/></svg>
                </div></div>
                <h1 class="welcome-title">Welcome</h1>
                <p class="welcome-subtitle">Insert your card to begin</p>
                <button class="btn btn-primary btn-glow" id="btnInsertCard"><span class="btn-icon">💳</span> Insert Card</button>
                <div class="welcome-divider"><span>OR</span></div>
                <button class="btn btn-outline" id="btnAdminLogin"><span class="btn-icon">🔐</span> Admin Access</button>
            </div>`,

        cardInsert: () => `
            <div class="screen-content">
                <div class="screen-header"><button class="btn-back" id="btnBack"><svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M12 4l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><h2 class="screen-title">Enter Account Number</h2></div>
                <div class="input-display ${accountInput ? 'has-value' : ''}" id="accDisplay">${accountInput || '<span class="input-placeholder">Enter 10-digit account number</span>'}</div>
                <div class="input-info" id="accError"></div>
                ${keypadHTML('acc')}
                <div class="quick-accounts"><p class="quick-label">Demo Accounts:</p><div class="quick-btns">
                    <button class="btn btn-chip" data-account="1234567890">John Doe</button>
                    <button class="btn btn-chip" data-account="0987654321">Jane Smith</button>
                    <button class="btn btn-chip" data-account="1122334455">Bob Wilson</button>
                </div></div>
            </div>`,

        pinEntry: () => {
            const acc = ATMData.getAccount(currentAccountNumber);
            const dots = [0,1,2,3].map(i => `<div class="pin-dot ${i < pinInput.length ? 'filled' : ''}"></div>`).join('');
            return `
            <div class="screen-content">
                <div class="screen-header"><button class="btn-back" id="btnBack"><svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M12 4l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><h2 class="screen-title">Enter PIN</h2></div>
                <div class="account-badge" style="display:block;text-align:center">Account: ${currentAccountNumber} — ${acc ? acc.name : ''}</div>
                <div class="pin-display">${dots}</div>
                <div class="input-info" id="pinError"></div>
                ${keypadHTML('pin')}
            </div>`;
        },

        menu: () => {
            const user = ATMAuth.getCurrentUser();
            return `<div class="screen-content">
                <div class="menu-greeting"><h2>Welcome back,</h2><h3 class="gradient-text">${user.name}</h3></div>
                <div class="menu-grid">
                    <button class="menu-card" id="btnBalance"><div class="menu-card-icon">💰</div><div class="menu-card-label">Check Balance</div></button>
                    <button class="menu-card" id="btnWithdraw"><div class="menu-card-icon">🏧</div><div class="menu-card-label">Withdraw</div></button>
                    <button class="menu-card" id="btnDeposit"><div class="menu-card-icon">💵</div><div class="menu-card-label">Deposit</div></button>
                    <button class="menu-card" id="btnTransfer"><div class="menu-card-icon">🔄</div><div class="menu-card-label">Transfer</div></button>
                    <button class="menu-card" id="btnStatement"><div class="menu-card-icon">📋</div><div class="menu-card-label">Mini Statement</div></button>
                    <button class="menu-card menu-card-danger" id="btnLogout"><div class="menu-card-icon">🚪</div><div class="menu-card-label">Exit</div></button>
                </div></div>`;
        },

        balance: () => {
            const user = ATMAuth.getCurrentUser();
            const acc = ATMData.getAccount(user.accountNumber);
            return `<div class="screen-content">
                <div class="screen-header"><button class="btn-back" id="btnBack"><svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M12 4l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><h2 class="screen-title">Account Balance</h2></div>
                <div class="balance-card"><div class="balance-label">Available Balance</div><div class="balance-amount">${ATMData.formatCurrency(acc.balance)}</div><div class="balance-account">Account: ${acc.accountNumber}</div></div>
                <div class="balance-info">
                    <div class="info-row"><span class="info-label">Account Holder</span><span class="info-value">${acc.name}</span></div>
                    <div class="info-row"><span class="info-label">Daily Withdrawal Limit</span><span class="info-value">${ATMData.formatCurrency(acc.withdrawalLimit)}</span></div>
                    <div class="info-row"><span class="info-label">Account Status</span><span class="info-value status-active">Active</span></div>
                </div>
                <button class="btn btn-primary btn-full" id="btnBack">Back to Menu</button></div>`;
        },

        withdraw: () => {
            const user = ATMAuth.getCurrentUser();
            const acc = ATMData.getAccount(user.accountNumber);
            return `<div class="screen-content">
                <div class="screen-header"><button class="btn-back" id="btnBack"><svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M12 4l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><h2 class="screen-title">Withdraw Cash</h2></div>
                <div class="current-balance-mini">Balance: <span>${ATMData.formatCurrency(acc.balance)}</span></div>
                <div class="quick-amounts">
                    <button class="amount-btn" data-amount="20">$20</button><button class="amount-btn" data-amount="50">$50</button>
                    <button class="amount-btn" data-amount="100">$100</button><button class="amount-btn" data-amount="200">$200</button>
                    <button class="amount-btn" data-amount="500">$500</button><button class="amount-btn" data-amount="1000">$1,000</button>
                </div>
                <div class="custom-amount-section"><label class="input-label">Or enter custom amount:</label><div class="amount-input-wrapper"><span class="currency-symbol">$</span><input type="number" class="amount-input" id="withdrawAmt" placeholder="0.00" min="1" step="1"></div></div>
                <div class="input-info" id="opError"></div>
                <button class="btn btn-primary btn-full" id="btnConfirm">Withdraw</button></div>`;
        },

        deposit: () => {
            const user = ATMAuth.getCurrentUser();
            const acc = ATMData.getAccount(user.accountNumber);
            return `<div class="screen-content">
                <div class="screen-header"><button class="btn-back" id="btnBack"><svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M12 4l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><h2 class="screen-title">Deposit Cash</h2></div>
                <div class="current-balance-mini">Balance: <span>${ATMData.formatCurrency(acc.balance)}</span></div>
                <div class="deposit-visual"><div class="deposit-slot"><svg width="60" height="40" viewBox="0 0 60 40" fill="none"><rect x="5" y="5" width="50" height="30" rx="4" stroke="currentColor" stroke-width="2" stroke-dasharray="4 4"/><path d="M30 12v16M22 20l8 8 8-8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div></div>
                <div class="custom-amount-section"><label class="input-label">Enter deposit amount:</label><div class="amount-input-wrapper"><span class="currency-symbol">$</span><input type="number" class="amount-input" id="depositAmt" placeholder="0.00" min="1" step="0.01"></div></div>
                <div class="input-info" id="opError"></div>
                <button class="btn btn-primary btn-full" id="btnConfirm">Deposit</button></div>`;
        },

        transfer: () => {
            const user = ATMAuth.getCurrentUser();
            const acc = ATMData.getAccount(user.accountNumber);
            return `<div class="screen-content">
                <div class="screen-header"><button class="btn-back" id="btnBack"><svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M12 4l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><h2 class="screen-title">Transfer Funds</h2></div>
                <div class="current-balance-mini">Balance: <span>${ATMData.formatCurrency(acc.balance)}</span></div>
                <div class="transfer-form">
                    <div class="custom-amount-section"><label class="input-label">Recipient Account Number:</label><div class="amount-input-wrapper"><span class="currency-symbol">🏦</span><input type="text" class="amount-input" id="transferTo" placeholder="10-digit account number" maxlength="10"></div></div>
                    <div class="custom-amount-section"><label class="input-label">Transfer Amount:</label><div class="amount-input-wrapper"><span class="currency-symbol">$</span><input type="number" class="amount-input" id="transferAmt" placeholder="0.00" min="1" step="0.01"></div></div>
                </div>
                <div class="input-info" id="opError"></div>
                <button class="btn btn-primary btn-full" id="btnConfirm">Transfer</button></div>`;
        },

        statement: () => {
            const user = ATMAuth.getCurrentUser();
            const acc = ATMData.getAccount(user.accountNumber);
            const txns = ATMTransactions.getMiniStatement(user.accountNumber, 10);
            let list = '';
            if (txns.length === 0) {
                list = '<div class="empty-state">No transactions yet.</div>';
            } else {
                list = txns.map(t => {
                    const credit = ATMTransactions.isCredit(t.type);
                    let detail = ATMTransactions.getTxLabel(t.type);
                    if (t.relatedName) detail += ` — ${t.relatedName}`;
                    return `<div class="tx-item"><div class="tx-icon">${ATMTransactions.getTxIcon(t.type)}</div><div class="tx-details"><div class="tx-type">${detail}</div><div class="tx-date">${ATMData.formatDate(t.timestamp)}</div></div><div class="tx-amount ${credit ? 'credit' : 'debit'}">${credit ? '+' : '-'}${ATMData.formatCurrency(t.amount)}</div></div>`;
                }).join('');
            }
            return `<div class="screen-content">
                <div class="screen-header"><button class="btn-back" id="btnBack"><svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M12 4l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><h2 class="screen-title">Mini Statement</h2></div>
                <div class="statement-header"><span>${acc.name}</span><span>${acc.accountNumber}</span></div>
                <div class="statement-list">${list}</div>
                <div class="statement-footer"><span>Current Balance:</span><span class="statement-balance">${ATMData.formatCurrency(acc.balance)}</span></div>
                <button class="btn btn-primary btn-full" id="btnBack" style="margin-top:12px">Back to Menu</button></div>`;
        },

        result: (icon, title, message, details) => () => `
            <div class="screen-content result-screen">
                <div class="result-icon">${icon}</div>
                <h2 class="result-title">${title}</h2>
                <p class="result-message">${message}</p>
                ${details ? `<div class="result-details">${details}</div>` : ''}
                <button class="btn btn-primary btn-full" id="btnBack">Back to Menu</button>
            </div>`,

        admin: () => `
            <div class="screen-content admin-screen">
                <div class="screen-header"><button class="btn-back" id="btnBackAdmin"><svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M12 4l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><h2 class="screen-title">Admin Panel</h2></div>
                <div class="admin-tabs">
                    <button class="admin-tab active" data-tab="users">Users</button>
                    <button class="admin-tab" data-tab="transactions">Transactions</button>
                    <button class="admin-tab" data-tab="adduser">Add User</button>
                </div>
                <div class="admin-panel active" id="panelUsers">${renderAdminUsers()}</div>
                <div class="admin-panel" id="panelTransactions">${renderAdminTxns()}</div>
                <div class="admin-panel" id="panelAdduser">${renderAddUserForm()}</div>
            </div>`
    };

    function keypadHTML(prefix) {
        const keys = [1,2,3,4,5,6,7,8,9,'clear',0,'enter'];
        return `<div class="keypad">${keys.map(k => {
            let cls = 'key';
            let label = k;
            if (k === 'clear') { cls += ' key-clear'; label = '⌫'; }
            if (k === 'enter') { cls += ' key-enter'; label = '→'; }
            return `<button class="${cls}" data-key="${k}" data-pad="${prefix}">${label}</button>`;
        }).join('')}</div>`;
    }

    function renderAdminUsers() {
        const users = ATMData.getAllUsers();
        if (users.length === 0) return '<div class="empty-state">No users found.</div>';
        return `<div class="admin-users-list">${users.map(u => `
            <div class="admin-user-card">
                <div class="admin-user-info">
                    <div class="admin-user-name">${u.name} ${u.locked ? '🔒' : ''}</div>
                    <div class="admin-user-acc">${u.accountNumber} · Limit: ${ATMData.formatCurrency(u.withdrawalLimit)}</div>
                </div>
                <div style="display:flex;align-items:center;gap:8px">
                    <span class="admin-user-bal">${ATMData.formatCurrency(u.balance)}</span>
                    <div class="admin-user-actions">
                        ${u.locked ? `<button class="btn btn-chip" data-unlock="${u.accountNumber}">Unlock</button>` : ''}
                        <button class="btn btn-chip" data-remove="${u.accountNumber}" style="color:var(--danger);border-color:rgba(239,68,68,0.3)">✕</button>
                    </div>
                </div>
            </div>`).join('')}</div>`;
    }

    function renderAdminTxns() {
        const txns = ATMTransactions.getAllTransactions(30);
        if (txns.length === 0) return '<div class="empty-state">No transactions recorded yet.</div>';
        return `<div class="admin-tx-list">${txns.map(t => {
            const credit = ATMTransactions.isCredit(t.type);
            return `<div class="tx-item"><div class="tx-icon">${ATMTransactions.getTxIcon(t.type)}</div><div class="tx-details"><div class="tx-type">${ATMTransactions.getTxLabel(t.type)} · ${t.accountNumber}</div><div class="tx-date">${ATMData.formatDate(t.timestamp)}</div></div><div class="tx-amount ${credit ? 'credit' : 'debit'}">${credit ? '+' : '-'}${ATMData.formatCurrency(t.amount)}</div></div>`;
        }).join('')}</div>`;
    }

    function renderAddUserForm() {
        return `<div class="admin-form">
            <div class="form-group"><label class="input-label">Full Name</label><input type="text" class="form-input" id="newName" placeholder="John Doe"></div>
            <div class="form-group"><label class="input-label">Account Number (10 digits)</label><input type="text" class="form-input" id="newAcc" placeholder="1234567890" maxlength="10"></div>
            <div class="form-group"><label class="input-label">PIN (4 digits)</label><input type="password" class="form-input" id="newPIN" placeholder="••••" maxlength="4"></div>
            <div class="form-group"><label class="input-label">Initial Balance ($)</label><input type="number" class="form-input" id="newBal" placeholder="1000" min="0"></div>
            <div class="form-group"><label class="input-label">Withdrawal Limit ($)</label><input type="number" class="form-input" id="newLimit" placeholder="2000" min="100"></div>
            <div class="input-info" id="addError"></div>
            <button class="btn btn-primary btn-full" id="btnAddUser">Create Account</button>
        </div>`;
    }

    // ---- Screen Bindings ----
    const bindings = {
        welcome: () => {
            on('btnInsertCard', 'click', () => { accountInput = ''; showScreen('cardInsert'); });
            on('btnAdminLogin', 'click', () => { accountInput = '9999999999'; currentAccountNumber = '9999999999'; pinInput = ''; showScreen('pinEntry'); });
        },
        cardInsert: () => {
            on('btnBack', 'click', () => showScreen('welcome'));
            screen.querySelectorAll('[data-key]').forEach(k => k.addEventListener('click', () => handleAccountKey(k.dataset.key)));
            screen.querySelectorAll('[data-account]').forEach(b => b.addEventListener('click', () => {
                accountInput = b.dataset.account;
                submitAccount();
            }));
        },
        pinEntry: () => {
            on('btnBack', 'click', () => { pinInput = ''; showScreen('cardInsert'); });
            screen.querySelectorAll('[data-key]').forEach(k => k.addEventListener('click', () => handlePINKey(k.dataset.key)));
        },
        menu: () => {
            on('btnBalance', 'click', () => showScreen('balance'));
            on('btnWithdraw', 'click', () => showScreen('withdraw'));
            on('btnDeposit', 'click', () => showScreen('deposit'));
            on('btnTransfer', 'click', () => showScreen('transfer'));
            on('btnStatement', 'click', () => showScreen('statement'));
            on('btnLogout', 'click', logout);
        },
        balance: () => { screen.querySelectorAll('#btnBack').forEach(b => b.addEventListener('click', () => showScreen('menu'))); },
        withdraw: () => {
            screen.querySelectorAll('#btnBack').forEach(b => b.addEventListener('click', () => showScreen('menu')));
            screen.querySelectorAll('.amount-btn').forEach(b => b.addEventListener('click', () => {
                const input = screen.querySelector('#withdrawAmt');
                if (input) input.value = b.dataset.amount;
            }));
            on('btnConfirm', 'click', doWithdraw);
        },
        deposit: () => {
            screen.querySelectorAll('#btnBack').forEach(b => b.addEventListener('click', () => showScreen('menu')));
            on('btnConfirm', 'click', doDeposit);
        },
        transfer: () => {
            screen.querySelectorAll('#btnBack').forEach(b => b.addEventListener('click', () => showScreen('menu')));
            on('btnConfirm', 'click', doTransfer);
        },
        statement: () => { screen.querySelectorAll('#btnBack').forEach(b => b.addEventListener('click', () => showScreen('menu'))); },
        admin: () => {
            on('btnBackAdmin', 'click', () => { ATMAuth.endSession(); showScreen('welcome'); });
            screen.querySelectorAll('.admin-tab').forEach(tab => tab.addEventListener('click', () => {
                screen.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
                screen.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
                tab.classList.add('active');
                const panel = screen.querySelector(`#panel${capitalize(tab.dataset.tab)}`);
                if (panel) panel.classList.add('active');
            }));
            screen.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => {
                const res = ATMAdmin.removeUser(b.dataset.remove);
                if (res.success) { toast('User removed.', 'success'); showScreen('admin'); } else toast(res.error, 'error');
            }));
            screen.querySelectorAll('[data-unlock]').forEach(b => b.addEventListener('click', () => {
                ATMAdmin.unlockUser(b.dataset.unlock);
                toast('Account unlocked.', 'success');
                showScreen('admin');
            }));
            on('btnAddUser', 'click', doAddUser);
        }
    };

    function on(id, ev, fn) {
        const el = screen.querySelector(`#${id}`);
        if (el) el.addEventListener(ev, fn);
    }

    function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

    // ---- Keypad Handlers ----
    function handleAccountKey(key) {
        if (key === 'clear') { accountInput = accountInput.slice(0, -1); }
        else if (key === 'enter') { submitAccount(); return; }
        else if (accountInput.length < 10) { accountInput += key; }
        const disp = screen.querySelector('#accDisplay');
        if (disp) {
            disp.innerHTML = accountInput || '<span class="input-placeholder">Enter 10-digit account number</span>';
            disp.classList.toggle('has-value', accountInput.length > 0);
        }
    }

    function submitAccount() {
        const res = ATMAuth.validateCard(accountInput);
        if (!res.success) {
            const err = screen.querySelector('#accError');
            if (err) err.textContent = res.error;
            return;
        }
        currentAccountNumber = accountInput;
        pinInput = '';
        showScreen('pinEntry');
    }

    function handlePINKey(key) {
        if (key === 'clear') { pinInput = pinInput.slice(0, -1); }
        else if (key === 'enter') { submitPIN(); return; }
        else if (pinInput.length < 4) { pinInput += key; }
        const dots = screen.querySelectorAll('.pin-dot');
        dots.forEach((d, i) => d.classList.toggle('filled', i < pinInput.length));
    }

    async function submitPIN() {
        if (pinInput.length !== 4) return;
        const res = await ATMAuth.validatePIN(currentAccountNumber, pinInput);
        if (!res.success) {
            const err = screen.querySelector('#pinError');
            if (err) err.textContent = res.error;
            pinInput = '';
            const dots = screen.querySelectorAll('.pin-dot');
            dots.forEach(d => d.classList.remove('filled'));
            if (res.locked) { toast('Account has been locked!', 'error'); setTimeout(() => showScreen('welcome'), 1500); }
            return;
        }
        const acc = ATMData.getAccount(currentAccountNumber);
        ATMAuth.startSession(acc);
        if (acc.role === 'admin') { showScreen('admin'); } else { showScreen('menu'); }
        toast(`Welcome, ${acc.name}!`, 'success');
    }

    // ---- Operations ----
    function doWithdraw() {
        const amt = screen.querySelector('#withdrawAmt');
        const user = ATMAuth.getCurrentUser();
        const res = ATMAccounts.withdraw(user.accountNumber, amt ? amt.value : 0);
        if (!res.success) { setError(res.error); return; }
        showResult('✅', 'Withdrawal Successful', `$${parseFloat(amt.value).toFixed(2)} has been dispensed.`,
            detailRows([['Amount', ATMData.formatCurrency(parseFloat(amt.value))], ['New Balance', ATMData.formatCurrency(res.newBalance)], ['Date', ATMData.formatDate(new Date().toISOString())]]));
    }

    function doDeposit() {
        const amt = screen.querySelector('#depositAmt');
        const user = ATMAuth.getCurrentUser();
        const res = ATMAccounts.deposit(user.accountNumber, amt ? amt.value : 0);
        if (!res.success) { setError(res.error); return; }
        showResult('✅', 'Deposit Successful', `$${parseFloat(amt.value).toFixed(2)} has been added to your account.`,
            detailRows([['Amount', ATMData.formatCurrency(parseFloat(amt.value))], ['New Balance', ATMData.formatCurrency(res.newBalance)], ['Date', ATMData.formatDate(new Date().toISOString())]]));
    }

    function doTransfer() {
        const to = screen.querySelector('#transferTo');
        const amt = screen.querySelector('#transferAmt');
        const user = ATMAuth.getCurrentUser();
        const res = ATMAccounts.transfer(user.accountNumber, to ? to.value : '', amt ? amt.value : 0);
        if (!res.success) { setError(res.error); return; }
        showResult('✅', 'Transfer Successful', `${ATMData.formatCurrency(parseFloat(amt.value))} sent to ${res.recipientName}.`,
            detailRows([['Recipient', res.recipientName], ['Amount', ATMData.formatCurrency(parseFloat(amt.value))], ['Your Balance', ATMData.formatCurrency(res.newBalance)], ['Date', ATMData.formatDate(new Date().toISOString())]]));
    }

    async function doAddUser() {
        const name = screen.querySelector('#newName')?.value?.trim();
        const acc = screen.querySelector('#newAcc')?.value?.trim();
        const pin = screen.querySelector('#newPIN')?.value?.trim();
        const bal = screen.querySelector('#newBal')?.value;
        const lim = screen.querySelector('#newLimit')?.value;
        if (!pin || pin.length !== 4 || !/^\d{4}$/.test(pin)) { const e = screen.querySelector('#addError'); if (e) e.textContent = 'PIN must be exactly 4 digits.'; return; }
        const pinHash = await ATMData.hashPIN(pin);
        const res = ATMAdmin.addUser(name, acc, pinHash, parseFloat(bal) || 0, parseFloat(lim) || 2000);
        if (!res.success) { const e = screen.querySelector('#addError'); if (e) e.textContent = res.error; return; }
        toast('Account created successfully!', 'success');
        showScreen('admin');
    }

    function setError(msg) { const e = screen.querySelector('#opError'); if (e) e.textContent = msg; }

    function detailRows(rows) {
        return rows.map(([l, v]) => `<div class="detail-row"><span class="detail-label">${l}</span><span class="detail-value">${v}</span></div>`).join('');
    }

    function showResult(icon, title, message, details) {
        screens._result = screens.result(icon, title, message, details);
        screen.innerHTML = `<section class="screen active">${screens._result()}</section>`;
        screen.querySelectorAll('#btnBack').forEach(b => b.addEventListener('click', () => showScreen('menu')));
    }

    function logout() {
        ATMAuth.endSession();
        accountInput = '';
        pinInput = '';
        currentAccountNumber = '';
        toast('Thank you for using SecureBank ATM.', 'info');
        showScreen('welcome');
    }

    function onSessionTimeout() {
        logout();
        toast('Session expired due to inactivity.', 'warning');
    }

    // ---- Init ----
    async function init() {
        await ATMData.initialize();
        showScreen('welcome');
    }

    return { init, onSessionTimeout };
})();

// Boot
document.addEventListener('DOMContentLoaded', () => ATMApp.init());
