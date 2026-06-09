// ==========================================
// REAL DATABASE LOGIN & REGISTRATION LOGIC
// ==========================================
const loginView = document.getElementById('login-view');
const homeView = document.getElementById('home-view');
const userDisplayName = document.getElementById('user-display-name');

const authForm = document.getElementById('auth-form');
const authEmail = document.getElementById('auth-email');
const authPassword = document.getElementById('auth-password');
const regName = document.getElementById('reg-name');
const nameFieldContainer = document.getElementById('name-field-container');
const authBtn = document.getElementById('auth-btn');
const authTitle = document.getElementById('auth-title');
const authSubtitle = document.getElementById('auth-subtitle');
const authToggleBtn = document.getElementById('auth-toggle-btn');
const authError = document.getElementById('auth-error');
const authSuccess = document.getElementById('auth-success');

let isRegisterMode = false;

document.addEventListener("DOMContentLoaded", () => {
    if (sessionStorage.getItem('isLoggedIn') === 'true') {
        userDisplayName.textContent = sessionStorage.getItem('userName') || "Admin User";
        loginView.classList.add('hidden');
        homeView.classList.remove('hidden');
        homeView.classList.add('flex');
        initCharts();
        updateAlertBadge();
    }
});

function toggleAuthMode() {
    isRegisterMode = !isRegisterMode;
    authError.classList.add('hidden');
    authSuccess.classList.add('hidden');
    authForm.reset();

    if (isRegisterMode) {
        nameFieldContainer.classList.remove('hidden');
        regName.required = true;
        authTitle.innerText = "Create Account";
        authSubtitle.innerText = "Register for FraudGuard Access";
        authBtn.innerText = "Register New Account";
        authToggleBtn.innerText = "Already have an account? Sign in.";
    } else {
        nameFieldContainer.classList.add('hidden');
        regName.required = false;
        authTitle.innerText = "FraudGuard";
        authSubtitle.innerText = "Secure Access Portal";
        authBtn.innerText = "Sign In to Dashboard";
        authToggleBtn.innerText = "Need an account? Register here.";
    }
}

async function handleAuth(event) {
    event.preventDefault();

    authError.classList.add('hidden');
    authSuccess.classList.add('hidden');

    const email = authEmail.value.trim();
    const password = authPassword.value;
    const name = regName.value.trim();
    const originalBtnText = authBtn.innerText;

    authBtn.innerText = `Processing...`;
    authBtn.disabled = true;

    try {
        const endpoint = isRegisterMode ? '/register' : '/login';
        const payload = isRegisterMode ? { name, email, password } : { email, password };

        const response = await fetch(`http://127.0.0.1:5000${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (response.ok) {
            sessionStorage.setItem('isLoggedIn', 'true');
            sessionStorage.setItem('userName', result.name);
            sessionStorage.setItem('userEmail', result.email);
            userDisplayName.textContent = result.name;

            authSuccess.innerText = result.message;
            authSuccess.classList.remove('hidden');

            setTimeout(() => {
                loginView.classList.add('hidden');
                homeView.classList.remove('hidden');
                homeView.classList.add('flex');
                authForm.reset();
                initCharts();

                document.getElementById('history-table-body').innerHTML = "";
                document.getElementById('alerts-table-body').innerHTML = "";

                updateAlertBadge();
            }, 800);

        } else {
            authError.innerText = result.message;
            authError.classList.remove('hidden');
        }
    } catch (error) {
        authError.innerText = "Server connection failed. Is app.py running?";
        authError.classList.remove('hidden');
    }

    authBtn.innerText = originalBtnText;
    authBtn.disabled = false;
}

function handleLogout() {
    sessionStorage.removeItem('isLoggedIn');
    sessionStorage.removeItem('userName');
    sessionStorage.removeItem('userEmail');

    homeView.classList.add('hidden');
    homeView.classList.remove('flex');
    loginView.classList.remove('hidden');

    isRegisterMode = false;
    toggleAuthMode();
    isRegisterMode = false;
    nameFieldContainer.classList.add('hidden');
    regName.required = false;
    authTitle.innerText = "FraudGuard";
    authSubtitle.innerText = "Secure Access Portal";
    authBtn.innerText = "Sign In to Dashboard";
    authToggleBtn.innerText = "Need an account? Register here.";
}

// ==========================================
// TAB ROUTING 
// ==========================================
const btnDashboard = document.getElementById('btn-dashboard');
const btnFraud = document.getElementById('btn-fraud');
const btnHistory = document.getElementById('btn-history');
const btnAlerts = document.getElementById('btn-alerts');

const dashboardPanel = document.getElementById('dashboard-panel');
const predictionTester = document.getElementById('prediction-tester');
const historyPanel = document.getElementById('history-panel');
const alertsPanel = document.getElementById('alerts-panel');

btnDashboard.addEventListener('click', () => {
    dashboardPanel.classList.remove('hidden');
    predictionTester.classList.add('hidden');
    historyPanel.classList.add('hidden');
    alertsPanel.classList.add('hidden');
    dashboardPanel.scrollIntoView({ behavior: 'smooth' });
});

btnFraud.addEventListener('click', () => {
    predictionTester.classList.remove('hidden');
    dashboardPanel.classList.add('hidden');
    historyPanel.classList.add('hidden');
    alertsPanel.classList.add('hidden');
    predictionTester.scrollIntoView({ behavior: 'smooth' });
});

btnHistory.addEventListener('click', () => {
    historyPanel.classList.remove('hidden');
    dashboardPanel.classList.add('hidden');
    predictionTester.classList.add('hidden');
    alertsPanel.classList.add('hidden');
    historyPanel.scrollIntoView({ behavior: 'smooth' });
    loadDatabaseHistory();
});

btnAlerts.addEventListener('click', () => {
    alertsPanel.classList.remove('hidden');
    dashboardPanel.classList.add('hidden');
    predictionTester.classList.add('hidden');
    historyPanel.classList.add('hidden');
    alertsPanel.scrollIntoView({ behavior: 'smooth' });
    loadAlerts();
});

// ==========================================
// CHART.JS DASHBOARD LOGIC
// ==========================================
let fraudRatioChart;
let trafficChart;
let safeCount = 13952;
let fraudCount = 256;
let totalScanned = safeCount + fraudCount;

function initCharts() {
    if (fraudRatioChart) return;
    const ctxTraffic = document.getElementById('trafficChart').getContext('2d');
    trafficChart = new Chart(ctxTraffic, {
        type: 'line',
        data: {
            labels: ['10m ago', '8m ago', '6m ago', '4m ago', '2m ago', 'Now'],
            datasets: [{
                label: 'Transactions per min',
                data: [120, 190, 150, 220, 180, 250],
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });

    const ctxRatio = document.getElementById('fraudRatioChart').getContext('2d');
    fraudRatioChart = new Chart(ctxRatio, {
        type: 'doughnut',
        data: {
            labels: ['Safe', 'Fraudulent'],
            datasets: [{
                data: [safeCount, fraudCount],
                backgroundColor: ['#10b981', '#ef4444'],
                hoverOffset: 4
            }]
        },
        options: { responsive: true, cutout: '70%' }
    });
}

// ==========================================
// FRAUD DETECTION ML INTEGRATION 
// ==========================================
let currentTransactionVector = { "Time": 0, "V1": -1.3598, "V2": -0.0727, "V3": 2.5363, "V4": 1.3781, "V5": -0.3383, "V6": 0.4623, "V7": 0.2395, "V8": 0.0986, "V9": 0.3637, "V10": 0.0907, "V11": -0.5516, "V12": -0.6178, "V13": -0.9913, "V14": -0.3111, "V15": 1.4681, "V16": -0.4704, "V17": 0.2079, "V18": 0.0257, "V19": 0.4039, "V20": 0.2514, "V21": -0.0183, "V22": 0.2778, "V23": -0.1104, "V24": 0.0669, "V25": 0.1285, "V26": -0.1891, "V27": 0.1335, "V28": -0.0210, "Amount": 0.00 };

function loadNormalTransaction() {
    document.getElementById('ui-merchant').value = "Whole Foods Market";
    document.getElementById('ui-location').value = "Austin, TX";
    document.getElementById('ui-time').value = "10:15 AM";
    document.getElementById('ui-amount-display').value = "149.62";
    document.getElementById('ui-amount-display').className = "w-full text-lg font-bold text-green-600 bg-transparent border-b border-gray-300 focus:border-primary focus:outline-none pb-1";

    currentTransactionVector = { "Time": 0, "V1": -1.3598, "V2": -0.0727, "V3": 2.5363, "V4": 1.3781, "V5": -0.3383, "V6": 0.4623, "V7": 0.2395, "V8": 0.0986, "V9": 0.3637, "V10": 0.0907, "V11": -0.5516, "V12": -0.6178, "V13": -0.9913, "V14": -0.3111, "V15": 1.4681, "V16": -0.4704, "V17": 0.2079, "V18": 0.0257, "V19": 0.4039, "V20": 0.2514, "V21": -0.0183, "V22": 0.2778, "V23": -0.1104, "V24": 0.0669, "V25": 0.1285, "V26": -0.1891, "V27": 0.1335, "V28": -0.0210, "Amount": 149.62 };
    document.getElementById('prediction-result').classList.add('hidden');
}

function loadFraudulentTransaction() {
    document.getElementById('ui-merchant').value = "Unknown Offshore Vendor";
    document.getElementById('ui-location').value = "International (IP: 104.28.X.X)";
    document.getElementById('ui-time').value = "03:42 AM";
    document.getElementById('ui-amount-display').value = "0.00";
    document.getElementById('ui-amount-display').className = "w-full text-lg font-bold text-red-600 bg-transparent border-b border-gray-300 focus:border-primary focus:outline-none pb-1";

    currentTransactionVector = { "Time": 406, "V1": -2.3122, "V2": 1.9519, "V3": -1.6098, "V4": 3.9979, "V5": -0.5221, "V6": -1.4265, "V7": -2.5373, "V8": 1.3916, "V9": -2.7700, "V10": -2.7722, "V11": 3.2020, "V12": -2.8999, "V13": -0.5952, "V14": -4.2892, "V15": 0.3897, "V16": -1.1407, "V17": -2.8300, "V18": -0.0168, "V19": 0.4169, "V20": 0.1269, "V21": 0.5172, "V22": -0.0350, "V23": -0.4652, "V24": 0.3201, "V25": 0.0445, "V26": 0.1778, "V27": 0.2611, "V28": -0.1432, "Amount": 0.00 };
    document.getElementById('prediction-result').classList.add('hidden');
}

async function runFraudCheck() {
    const resultDiv = document.getElementById('prediction-result');

    try {
        resultDiv.classList.remove('hidden');
        resultDiv.className = 'mt-6 p-4 rounded-lg font-bold text-center text-xl bg-blue-50 text-blue-700 border border-blue-200';
        resultDiv.innerText = 'Analyzing transaction via XGBoost...';

        const customMerchant = document.getElementById('ui-merchant').value || "Unknown";
        const customLocation = document.getElementById('ui-location').value || "Unknown";
        const customTime = document.getElementById('ui-time').value || "12:00 PM";
        const customAmount = parseFloat(document.getElementById('ui-amount-display').value) || 0;

        currentTransactionVector.Amount = customAmount;

        const payload = {
            features: currentTransactionVector,
            meta: {
                user_email: sessionStorage.getItem('userEmail'),
                merchant: customMerchant,
                location: customLocation,
                time: customTime,
                amount: customAmount
            }
        };

        const response = await fetch('http://127.0.0.1:5000/predict', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        // NEW: Explicitly catch backend DB errors instead of showing NaN%
        if (result.status === "error") {
            resultDiv.className = 'mt-6 p-4 rounded-lg font-bold text-center text-md bg-yellow-50 text-yellow-700 border border-yellow-200';
            resultDiv.innerText = `⚠️ Backend Error: ${result.message}`;
            return;
        }

        if (result.is_fraud) {
            resultDiv.className = 'mt-6 p-4 rounded-lg font-bold text-center text-xl bg-red-100 text-red-700 border border-red-400 fade-in';
            resultDiv.innerText = `🚨 HIGH RISK: Fraud Detected! (${(result.fraud_probability * 100).toFixed(2)}%)`;
            fraudCount++;
            updateAlertBadge();
        } else {
            resultDiv.className = 'mt-6 p-4 rounded-lg font-bold text-center text-xl bg-green-100 text-green-700 border border-green-400 fade-in';
            resultDiv.innerText = `✅ Safe Transaction (${(result.fraud_probability * 100).toFixed(2)}%)`;
            safeCount++;
        }

        totalScanned++;
        document.getElementById('total-scanned-count').innerText = totalScanned.toLocaleString();
        if (fraudRatioChart) {
            fraudRatioChart.data.datasets[0].data = [safeCount, fraudCount];
            fraudRatioChart.update();
        }

    } catch (error) {
        resultDiv.className = 'mt-6 p-4 rounded-lg font-bold text-center text-md bg-yellow-50 text-yellow-700 border border-yellow-200';
        resultDiv.innerText = "⚠️ Error: Could not connect to the backend.";
    }
}

// ==========================================
// DATABASE FETCHING & DELETING LOGIC
// ==========================================

async function updateAlertBadge() {
    try {
        const email = sessionStorage.getItem('userEmail');
        const response = await fetch(`http://127.0.0.1:5000/history?email=${encodeURIComponent(email)}`);
        const result = await response.json();
        if (result.status === "success") {
            const frauds = result.data.filter(tx => tx.is_fraud === 1 || tx.is_fraud === true);
            document.getElementById('alert-badge').innerText = frauds.length;
        }
    } catch (e) { console.error("Could not fetch badge count"); }
}

async function loadDatabaseHistory() {
    const tableBody = document.getElementById('history-table-body');
    tableBody.innerHTML = `<tr><td colspan="5" class="px-6 py-4 text-center text-gray-500">Loading secure logs...</td></tr>`;

    try {
        const email = sessionStorage.getItem('userEmail');
        const response = await fetch(`http://127.0.0.1:5000/history?email=${encodeURIComponent(email)}`);
        const result = await response.json();

        if (result.status === "success") {
            tableBody.innerHTML = "";

            if (result.data.length === 0) {
                tableBody.innerHTML = `<tr><td colspan="5" class="px-6 py-4 text-center text-gray-500">No transactions recorded yet. Run a live test first!</td></tr>`;
                return;
            }

            result.data.forEach(tx => {
                const dateObj = new Date(tx.timestamp + 'Z');
                const formattedTime = dateObj.toLocaleString();

                const statusBadge = tx.is_fraud
                    ? `<span class="px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full bg-red-100 text-red-800">Fraud (${(tx.probability * 100).toFixed(1)}%)</span>`
                    : `<span class="px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full bg-green-100 text-green-800">Safe (${(tx.probability * 100).toFixed(1)}%)</span>`;

                const row = `
                    <tr class="hover:bg-gray-50 transition-colors duration-150">
                        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${formattedTime}</td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${tx.merchant}<br><span class="text-xs text-gray-400 font-normal">${tx.location}</span></td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-700">$${tx.amount.toFixed(2)}</td>
                        <td class="px-6 py-4 whitespace-nowrap">${statusBadge}</td>
                        <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <button onclick="deleteSingleRecord(${tx.id})" class="text-gray-400 hover:text-red-500 transition-colors focus:outline-none" title="Delete record">
                                <svg class="w-5 h-5 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                            </button>
                        </td>
                    </tr>
                `;
                tableBody.insertAdjacentHTML('beforeend', row);
            });
        }
    } catch (error) {
        tableBody.innerHTML = `<tr><td colspan="5" class="px-6 py-4 text-center text-red-500">Error connecting to database.</td></tr>`;
    }
}

async function loadAlerts() {
    const tableBody = document.getElementById('alerts-table-body');
    tableBody.innerHTML = `<tr><td colspan="5" class="px-6 py-4 text-center text-gray-500">Scanning for threats...</td></tr>`;

    try {
        const email = sessionStorage.getItem('userEmail');
        const response = await fetch(`http://127.0.0.1:5000/history?email=${encodeURIComponent(email)}`);
        const result = await response.json();

        if (result.status === "success") {
            tableBody.innerHTML = "";

            const frauds = result.data.filter(tx => tx.is_fraud === 1 || tx.is_fraud === true);
            document.getElementById('alert-badge').innerText = frauds.length;

            if (frauds.length === 0) {
                tableBody.innerHTML = `<tr><td colspan="5" class="px-6 py-4 text-center text-green-600 font-bold">✅ No active threats detected.</td></tr>`;
                return;
            }

            frauds.forEach(tx => {
                const dateObj = new Date(tx.timestamp + 'Z');
                const formattedTime = dateObj.toLocaleString();

                const row = `
                    <tr class="hover:bg-red-50 transition-colors duration-150">
                        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${formattedTime}</td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${tx.merchant}<br><span class="text-xs text-red-400 font-normal">${tx.location}</span></td>
                        <td class="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-700">$${tx.amount.toFixed(2)}</td>
                        <td class="px-6 py-4 whitespace-nowrap">
                            <span class="px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full bg-red-100 text-red-800">Critical (${(tx.probability * 100).toFixed(1)}%)</span>
                        </td>
                        <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <button onclick="deleteSingleRecord(${tx.id})" class="text-gray-400 hover:text-red-500 transition-colors focus:outline-none" title="Dismiss Alert">
                                <svg class="w-5 h-5 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                            </button>
                        </td>
                    </tr>
                `;
                tableBody.insertAdjacentHTML('beforeend', row);
            });
        }
    } catch (error) {
        tableBody.innerHTML = `<tr><td colspan="5" class="px-6 py-4 text-center text-red-500">Error connecting to database.</td></tr>`;
    }
}

async function deleteSingleRecord(id) {
    if (!confirm("Delete this transaction log?")) return;

    try {
        const response = await fetch(`http://127.0.0.1:5000/delete_transaction/${id}`, { method: 'DELETE' });
        const result = await response.json();

        if (result.status === "success") {
            if (!document.getElementById('history-panel').classList.contains('hidden')) loadDatabaseHistory();
            if (!document.getElementById('alerts-panel').classList.contains('hidden')) loadAlerts();
            updateAlertBadge();
        } else { alert("Failed to delete record."); }
    } catch (error) { alert("Error connecting to server."); }
}

async function clearDatabaseHistory() {
    if (!confirm("⚠️ Are you sure you want to permanently delete ALL transaction logs?")) return;

    document.getElementById('history-table-body').innerHTML = `<tr><td colspan="5" class="px-6 py-4 text-center text-red-500">Wiping database...</td></tr>`;

    try {
        const payload = { email: sessionStorage.getItem('userEmail') };
        const response = await fetch('http://127.0.0.1:5000/clear_history', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await response.json();

        if (result.status === "success") {
            loadDatabaseHistory();
            updateAlertBadge();
        } else { alert("Failed to clear database."); }
    } catch (error) { alert("Error connecting to server."); }
}