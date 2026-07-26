
// ============================================================
// SIMPLE ATTENDANCE SYSTEM - localStorage
// ============================================================
(function() {
    'use strict';

    // ---------- DATA ----------
    function getData() {
        try {
            return JSON.parse(localStorage.getItem('attendanceData')) || { workers: [], attendance: [] };
        } catch {
            return { workers: [], attendance: [] };
        }
    }

    function saveData(data) {
        localStorage.setItem('attendanceData', JSON.stringify(data));
    }

    function today() {
        return new Date().toISOString().split('T')[0];
    }

    function timeFormat(iso) {
        if (!iso) return '-';
        const d = new Date(iso);
        return d.toLocaleTimeString('sw', { hour: '2-digit', minute: '2-digit' });
    }

    function dateFormat(iso) {
        if (!iso) return '-';
        const d = new Date(iso);
        return d.toLocaleDateString('sw');
    }

    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    }

    // ---------- DOM REFS ----------
    const $ = s => document.querySelector(s);
    const $$ = s => document.querySelectorAll(s);

    // Tabs
    const tabBtns = $$('.tab-btn');
    const tabContents = $$('.tab-content');
    const adminViewTab = $('#adminViewTab');
    const globalLogoutBtn = $('#globalLogoutBtn');

    // Worker
    const registerBox = $('#registerBox');
    const loginBox = $('#loginBox');
    const workerAuth = $('#workerAuth');
    const workerDashboard = $('#workerDashboard');
    const regForm = $('#registerForm');
    const loginForm = $('#loginForm');
    const regMsg = $('#regMsg');
    const loginMsg = $('#loginMsg');
    const attMsg = $('#attMsg');
    const workerNameDisplay = $('#workerNameDisplay');
    const todayStatus = $('#todayStatus');
    const todayCheckIn = $('#todayCheckIn');
    const todayCheckOut = $('#todayCheckOut');
    const checkInBtn = $('#checkInBtn');
    const checkOutBtn = $('#checkOutBtn');
    const workerLogoutBtn = $('#workerLogoutBtn');
    const goToLogin = $('#goToLogin');
    const goToRegister = $('#goToRegister');

    // Admin
    const adminAuth = $('#adminAuth');
    const adminDashboard = $('#adminDashboard');
    const adminLoginForm = $('#adminLoginForm');
    const adminLoginMsg = $('#adminLoginMsg');
    const adminLogoutBtn = $('#adminLogoutBtn');
    const totalWorkers = $('#totalWorkers');
    const todayPresent = $('#todayPresent');
    const attendanceTable = $('#attendanceTable');
    const attendanceTable2 = $('#attendanceTable2');

    // ---------- STATE ----------
    let currentWorker = null;
    let isAdmin = false;

    // ---------- HELPERS ----------
    function showAlert(el, msg, type) {
        el.textContent = msg;
        el.className = `alert alert-${type}`;
        el.classList.remove('hidden');
    }

    function hideAlert(el) {
        el.classList.add('hidden');
    }

    function findWorker(email) {
        const data = getData();
        return data.workers.find(w => w.email.toLowerCase() === email.toLowerCase());
    }

    function findTodayAttendance(workerId) {
        const data = getData();
        return data.attendance.find(a => a.workerId === workerId && a.date === today());
    }

    // ---------- TABS ----------
    function switchTab(tabId) {
        tabContents.forEach(tc => tc.classList.remove('active'));
        const target = document.getElementById(tabId);
        if (target) target.classList.add('active');

        tabBtns.forEach(btn => btn.classList.remove('active'));
        const btn = document.querySelector(`.tab-btn[data-tab="${tabId}"]`);
        if (btn) btn.classList.add('active');

        if (tabId === 'admin-view-tab' && isAdmin) {
            renderAdminTable(attendanceTable2);
        }
    }

    // ---------- RENDER ----------
    function renderWorkerDashboard() {
        if (!currentWorker) return;
        const data = getData();
        const worker = data.workers.find(w => w.id === currentWorker.id);
        if (!worker) return;
        workerNameDisplay.textContent = worker.name;

        const att = findTodayAttendance(worker.id);
        if (att) {
            todayStatus.textContent = att.checkOut ? '🏁 Ametoka' : '✅ Yupo';
            todayCheckIn.textContent = timeFormat(att.checkIn);
            todayCheckOut.textContent = timeFormat(att.checkOut);
        } else {
            todayStatus.textContent = '❌ Hajajihudhurisha';
            todayCheckIn.textContent = '-';
            todayCheckOut.textContent = '-';
        }
    }

    function renderAdminTable(tableBody) {
        const data = getData();
        const workers = data.workers;
        const attendance = data.attendance;

        totalWorkers.textContent = workers.length;
        const todayAtt = attendance.filter(a => a.date === today());
        const uniqueToday = new Set(todayAtt.map(a => a.workerId));
        todayPresent.textContent = uniqueToday.size;

        if (workers.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">Hakuna workers</td></tr>`;
            return;
        }

        let html = '';
        workers.forEach((w, idx) => {
            const atts = attendance.filter(a => a.workerId === w.id).sort((a,b) => a.date.localeCompare(b.date));
            if (atts.length === 0) {
                html += `<tr>
                    <td>${idx+1}</td>
                    <td>${w.name}</td>
                    <td>${w.email}</td>
                    <td colspan="4" class="text-muted">Hajawahi kuhudhuria</td>
                </tr>`;
            } else {
                atts.forEach((a, i) => {
                    const status = a.checkOut ? '🏁 Ametoka' : '✅ Yupo';
                    const badge = a.checkOut ? 'badge-out' : 'badge-in';
                    html += `<tr>
                        <td>${idx+1}${i>0 ? '.'+(i+1) : ''}</td>
                        <td>${i===0 ? w.name : ''}</td>
                        <td>${i===0 ? w.email : ''}</td>
                        <td>${dateFormat(a.date)}</td>
                        <td>${timeFormat(a.checkIn)}</td>
                        <td>${timeFormat(a.checkOut)}</td>
                        <td><span class="badge ${badge}">${status}</span></td>
                    </tr>`;
                });
            }
        });
        tableBody.innerHTML = html;
    }

    function renderAdminDashboard() {
        renderAdminTable(attendanceTable);
    }

    // ---------- WORKER AUTH ----------
    function registerWorker(e) {
        e.preventDefault();
        hideAlert(regMsg);
        const name = $('#regName').value.trim();
        const email = $('#regEmail').value.trim();
        const password = $('#regPassword').value.trim();

        if (!name || !email || password.length < 4) {
            showAlert(regMsg, 'Tafadhali jaza taarifa zote (neno siri ≥ herufi 4)', 'error');
            return;
        }

        const data = getData();
        if (findWorker(email)) {
            showAlert(regMsg, 'Barua pepe hii tayari imesajiliwa', 'error');
            return;
        }

        data.workers.push({ id: generateId(), name, email, password });
        saveData(data);
        showAlert(regMsg, '✅ Umesajiliwa! Tafadhali ingia.', 'success');
        $('#regName').value = '';
        $('#regEmail').value = '';
        $('#regPassword').value = '';

        setTimeout(() => {
            registerBox.classList.add('hidden');
            loginBox.classList.remove('hidden');
            hideAlert(regMsg);
        }, 1000);
    }

    function loginWorker(e) {
        e.preventDefault();
        hideAlert(loginMsg);
        const email = $('#loginEmail').value.trim();
        const password = $('#loginPassword').value.trim();

        if (!email || !password) {
            showAlert(loginMsg, 'Tafadhali jaza barua pepe na neno siri', 'error');
            return;
        }

        const worker = findWorker(email);
        if (!worker || worker.password !== password) {
            showAlert(loginMsg, 'Barua pepe au neno siri si sahihi', 'error');
            return;
        }

        currentWorker = { id: worker.id, name: worker.name, email: worker.email };
        localStorage.setItem('workerSession', JSON.stringify(currentWorker));

        workerAuth.classList.add('hidden');
        workerDashboard.classList.remove('hidden');
        renderWorkerDashboard();
        switchTab('worker-tab');
        hideAlert(loginMsg);
        updateGlobalLogout();
    }

    function logoutWorker() {
        currentWorker = null;
        localStorage.removeItem('workerSession');
        workerAuth.classList.remove('hidden');
        workerDashboard.classList.add('hidden');
        registerBox.classList.remove('hidden');
        loginBox.classList.add('hidden');
        hideAlert(attMsg);
        switchTab('worker-tab');
        updateGlobalLogout();
    }

    // ---------- ATTENDANCE ----------
    function checkIn() {
        if (!currentWorker) return;
        hideAlert(attMsg);

        const data = getData();
        if (findTodayAttendance(currentWorker.id)) {
            showAlert(attMsg, '✔️ Umeshaweka check-in leo', 'error');
            return;
        }

        data.attendance.push({
            id: generateId(),
            workerId: currentWorker.id,
            date: today(),
            checkIn: new Date().toISOString(),
            checkOut: null
        });
        saveData(data);
        showAlert(attMsg, '✅ Check-in imefanikiwa!', 'success');
        renderWorkerDashboard();
        if (isAdmin) renderAdminDashboard();
    }

    function checkOut() {
        if (!currentWorker) return;
        hideAlert(attMsg);

        const data = getData();
        const att = findTodayAttendance(currentWorker.id);
        if (!att) {
            showAlert(attMsg, '❌ Lazima uweke check-in kwanza', 'error');
            return;
        }
        if (att.checkOut) {
            showAlert(attMsg, '✔️ Umeshaweka check-out leo', 'error');
            return;
        }

        const idx = data.attendance.findIndex(a => a.id === att.id);
        if (idx !== -1) {
            data.attendance[idx].checkOut = new Date().toISOString();
            saveData(data);
            showAlert(attMsg, '✅ Check-out imefanikiwa!', 'success');
            renderWorkerDashboard();
            if (isAdmin) renderAdminDashboard();
        }
    }

    // ---------- ADMIN ----------
    function loginAdmin(e) {
        e.preventDefault();
        hideAlert(adminLoginMsg);
        const email = $('#adminEmail').value.trim();
        const password = $('#adminPassword').value.trim();

        if (email === 'admin@system.com' && password === 'admin123') {
            isAdmin = true;
            localStorage.setItem('adminSession', 'true');
            adminAuth.classList.add('hidden');
            adminDashboard.classList.remove('hidden');
            adminViewTab.classList.remove('hidden');
            renderAdminDashboard();
            switchTab('admin-tab');
            updateGlobalLogout();
        } else {
            showAlert(adminLoginMsg, '❌ Admin email au neno siri si sahihi', 'error');
        }
    }

    function logoutAdmin() {
        isAdmin = false;
        localStorage.removeItem('adminSession');
        adminAuth.classList.remove('hidden');
        adminDashboard.classList.add('hidden');
        adminViewTab.classList.add('hidden');
        hideAlert(adminLoginMsg);
        switchTab('admin-tab');
        updateGlobalLogout();
    }

    // ---------- GLOBAL LOGOUT ----------
    function updateGlobalLogout() {
        if (currentWorker || isAdmin) {
            globalLogoutBtn.classList.remove('hidden');
        } else {
            globalLogoutBtn.classList.add('hidden');
        }
    }

    function globalLogout() {
        if (currentWorker) logoutWorker();
        if (isAdmin) logoutAdmin();
        updateGlobalLogout();
        switchTab('worker-tab');
    }

    // ---------- INIT ----------
    function init() {
        // Restore sessions
        const workerSession = localStorage.getItem('workerSession');
        if (workerSession) {
            try {
                const w = JSON.parse(workerSession);
                const data = getData();
                const found = data.workers.find(wk => wk.id === w.id);
                if (found) {
                    currentWorker = { id: found.id, name: found.name, email: found.email };
                    workerAuth.classList.add('hidden');
                    workerDashboard.classList.remove('hidden');
                    renderWorkerDashboard();
                } else {
                    localStorage.removeItem('workerSession');
                }
            } catch { localStorage.removeItem('workerSession'); }
        }

        if (localStorage.getItem('adminSession') === 'true') {
            isAdmin = true;
            adminAuth.classList.add('hidden');
            adminDashboard.classList.remove('hidden');
            adminViewTab.classList.remove('hidden');
            renderAdminDashboard();
        }

        updateGlobalLogout();

        // Tab switching
        tabBtns.forEach(btn => {
            btn.addEventListener('click', function() {
                const tabId = this.dataset.tab;
                if (tabId === 'admin-view-tab' && !isAdmin) {
                    showAlert(adminLoginMsg, 'Tafadhali ingia kama admin kwanza', 'error');
                    return;
                }
                switchTab(tabId);
                if (tabId === 'admin-view-tab' && isAdmin) {
                    renderAdminTable(attendanceTable2);
                }
            });
        });

        // Worker auth switches
        goToLogin.addEventListener('click', () => {
            registerBox.classList.add('hidden');
            loginBox.classList.remove('hidden');
            hideAlert(regMsg);
            hideAlert(loginMsg);
        });
        goToRegister.addEventListener('click', () => {
            registerBox.classList.remove('hidden');
            loginBox.classList.add('hidden');
            hideAlert(regMsg);
            hideAlert(loginMsg);
        });

        // Forms
        regForm.addEventListener('submit', registerWorker);
        loginForm.addEventListener('submit', loginWorker);
        adminLoginForm.addEventListener('submit', loginAdmin);

        // Buttons
        checkInBtn.addEventListener('click', checkIn);
        checkOutBtn.addEventListener('click', checkOut);
        workerLogoutBtn.addEventListener('click', logoutWorker);
        adminLogoutBtn.addEventListener('click', logoutAdmin);
        globalLogoutBtn.addEventListener('click', globalLogout);

        console.log('✅ Attendance System running!');
    }

    init();
})();