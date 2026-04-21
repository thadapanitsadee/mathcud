/* ============================================
   Math CUD Camp 2026 - Admin Dashboard
   ============================================ */

// ---- Admin Panel Toggle ----
const adminOverlay = document.getElementById('admin-overlay');
const adminToggle = document.getElementById('admin-toggle');
const adminClose = document.getElementById('admin-close');
const adminLogin = document.getElementById('admin-login');
const adminContent = document.getElementById('admin-content');

let isAdminLoggedIn = false;

adminToggle?.addEventListener('click', (e) => {
    e.preventDefault();
    adminOverlay?.classList.add('open');
});

adminClose?.addEventListener('click', () => {
    adminOverlay?.classList.remove('open');
});

adminOverlay?.addEventListener('click', (e) => {
    if (e.target === adminOverlay) {
        adminOverlay.classList.remove('open');
    }
});

// ---- Admin Login ----
document.getElementById('btn-login')?.addEventListener('click', doLogin);
document.getElementById('admin-password')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') doLogin();
});

function doLogin() {
    const password = document.getElementById('admin-password')?.value;

    API.adminLogin(password).then(authenticated => {
        if (authenticated) {
            isAdminLoggedIn = true;
            if (adminLogin) adminLogin.style.display = 'none';
            if (adminContent) adminContent.style.display = 'block';
            renderAdminDashboard();
            showToast('เข้าสู่ระบบสำเร็จ! 🔓');
        } else {
            showToast('รหัสผ่านไม่ถูกต้อง', 'error');
        }
    }).catch(err => {
        showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
    });
}

// ---- Admin Tabs ----
document.querySelectorAll('.admin-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.admin-tab-content').forEach(c => c.classList.remove('active'));
        tab.classList.add('active');
        const tabId = tab.dataset.tab;
        document.getElementById(`tab-${tabId}`)?.classList.add('active');

        if (tabId === 'bookings') renderBookingsList();
        if (tabId === 'inventory') renderMealSummary();
        if (tabId === 'settings') loadSettings();
    });
});

// ---- Render Admin Dashboard ----
async function renderAdminDashboard() {
    try {
        const data = await API.getStats();
        renderStats(data.stats, data.slotsRemaining);
        renderMealSummaryFromData(data.mealStats);
    } catch (e) {
        console.warn('Stats error:', e);
    }
    renderBookingsList();
    loadSettings();
}

// ---- Stats ----
function renderStats(stats, slotsRemaining) {
    const container = document.getElementById('admin-stats');
    if (!container || !stats) return;

    container.innerHTML = `
        <div class="stat-card pink">
            <div class="stat-value">${stats.total}</div>
            <div class="stat-label">สมัครทั้งหมด</div>
        </div>
        <div class="stat-card" style="--stat-color: #856404;">
            <div class="stat-value" style="color:#856404;">${stats.pending}</div>
            <div class="stat-label">รอยืนยัน</div>
        </div>
        <div class="stat-card green">
            <div class="stat-value">${stats.confirmed}</div>
            <div class="stat-label">ยืนยันแล้ว</div>
        </div>
        <div class="stat-card blue">
            <div class="stat-value">฿${formatPrice(stats.revenue)}</div>
            <div class="stat-label">รายได้</div>
        </div>
    `;
}

// ---- Bookings List ----
async function renderBookingsList() {
    const container = document.getElementById('bookings-list');
    if (!container) return;

    let bookings;
    try {
        bookings = await API.getBookings();
    } catch (e) {
        container.innerHTML = `<div class="empty-state"><i class="fas fa-exclamation-triangle"></i><p>โหลดข้อมูลไม่สำเร็จ</p></div>`;
        return;
    }

    if (!bookings || bookings.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-inbox"></i>
                <p>ยังไม่มีรายการลงทะเบียน</p>
            </div>
        `;
        return;
    }

    container.innerHTML = bookings.map(b => {
        const initials = b.guestName ? b.guestName.charAt(0).toUpperCase() : '?';
        const statusLabels = {
            pending: 'รอยืนยัน',
            confirmed: 'ยืนยันแล้ว',
            cancelled: 'ยกเลิก'
        };

        // Build meal info string
        const mealInfo = b.mealNames
            ? Object.values(b.mealNames).join(', ')
            : '-';

        return `
            <div class="booking-item">
                <div class="booking-avatar">${initials}</div>
                <div class="booking-info">
                    <h4>${b.guestName}</h4>
                    <p>${b.id} | ${b.guestPhone} | ไซส์: ${b.shirtSize} | ฿${formatPrice(b.price || REGISTRATION_FEE)}</p>
                    <p style="font-size:0.75rem;color:var(--gray-400);margin-top:2px;">🍽️ ${mealInfo}</p>
                </div>
                <span class="booking-status ${b.status}">${statusLabels[b.status]}</span>
                <div class="booking-actions">
                    ${(b.slipImage || b.slipLink) ? `<button class="btn-view-slip" onclick="viewSlip('${b.id}')">ดูสลิป</button>` : ''}
                    ${b.status === 'pending' ? `
                        <button class="btn-approve" onclick="approveBooking('${b.id}')">
                            <i class="fas fa-check"></i> Confirm
                        </button>
                        <button class="btn-reject" onclick="rejectBooking('${b.id}')">
                            <i class="fas fa-xmark"></i>
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

// ---- Booking Actions ----
async function approveBooking(bookingId) {
    try {
        await API.updateBookingStatus(bookingId, 'confirmed');
        renderAdminDashboard();
        updateSlotsDisplay();
        showToast('ยืนยันการลงทะเบียนเรียบร้อย ✅');
    } catch (e) {
        showToast('เกิดข้อผิดพลาด: ' + e.message, 'error');
    }
}

async function rejectBooking(bookingId) {
    if (confirm('ต้องการยกเลิกการลงทะเบียนนี้?')) {
        try {
            await API.updateBookingStatus(bookingId, 'cancelled');
            renderAdminDashboard();
            updateSlotsDisplay();
            showToast('ยกเลิกการลงทะเบียนแล้ว', 'warning');
        } catch (e) {
            showToast('เกิดข้อผิดพลาด: ' + e.message, 'error');
        }
    }
}

async function viewSlip(bookingId) {
    let bookings;
    try {
        bookings = await API.getBookings();
    } catch (e) { return; }

    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;

    // Online mode: open Drive link in new tab
    if (booking.slipLink && booking.slipLink.startsWith('http')) {
        window.open(booking.slipLink, '_blank');
        return;
    }

    // Offline mode: show base64 image in modal
    if (!booking.slipImage) return;

    const modal = document.createElement('div');
    modal.className = 'slip-modal';
    modal.innerHTML = `
        <button class="slip-modal-close" onclick="this.parentElement.remove()">
            <i class="fas fa-xmark"></i>
        </button>
        <img src="${booking.slipImage}" alt="Payment slip">
    `;
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.remove();
    });
    document.body.appendChild(modal);
}

// ---- Meal Summary (replaces old inventory) ----
function renderMealSummary() {
    // This is called from tab click - re-fetch stats
    API.getStats().then(data => {
        renderMealSummaryFromData(data.mealStats);
    }).catch(() => {});
}

function renderMealSummaryFromData(mealStats) {
    const container = document.getElementById('inventory-grid');
    if (!container || !mealStats) return;

    container.innerHTML = MEALS.map(meal => {
        const stats = mealStats[meal.id] || {};
        
        // Build rows from whatever keys exist in stats
        const entries = Object.entries(stats).filter(([k, v]) => k !== '-' && v > 0);
        const rows = entries.length > 0
            ? entries.map(([foodName, count]) => `
                <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--gray-100);font-size:0.9rem;">
                    <span>${foodName}</span>
                    <span style="font-weight:700;color:var(--pink-dark);">${count} คน</span>
                </div>
            `).join('')
            : '<p style="color:var(--gray-400);font-size:0.85rem;padding:8px 0;">ยังไม่มีข้อมูล</p>';

        const totalMeal = Object.values(stats).reduce((s, v) => s + v, 0);

        return `
            <div class="inventory-card">
                <h4><i class="fas ${meal.icon}"></i> ${meal.label}</h4>
                <div style="margin-top:12px;">
                    ${rows}
                    <div style="display:flex;justify-content:space-between;padding:8px 0 0;font-size:0.95rem;font-weight:700;color:var(--gray-700);">
                        <span>รวม</span>
                        <span>${totalMeal} คน</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ---- Settings ----
async function loadSettings() {
    let settings;
    try {
        settings = await API.getSettings();
    } catch (e) {
        settings = {};
    }
    
    const nameInput = document.getElementById('setting-account-name');
    const numberInput = document.getElementById('setting-account-number');
    const bankInput = document.getElementById('setting-bank');
    const maxRegInput = document.getElementById('setting-max-registrations');

    if (nameInput) nameInput.value = settings.accountName || '';
    if (numberInput) numberInput.value = settings.accountNumber || '';
    if (bankInput) bankInput.value = settings.bank || '';
    if (maxRegInput) maxRegInput.value = settings.maxRegistrations || 100;

    const qrPreview = document.getElementById('qr-preview');
    const qrImg = document.getElementById('qr-img');
    const qrUploadArea = document.getElementById('qr-upload-area');

    if (settings.qrImage && qrImg && qrPreview && qrUploadArea) {
        qrImg.src = settings.qrImage;
        qrPreview.style.display = 'block';
        qrUploadArea.style.display = 'none';
    }
}

// QR Upload for settings
const qrUploadArea = document.getElementById('qr-upload-area');
const qrInput = document.getElementById('qr-input');

qrUploadArea?.addEventListener('click', () => qrInput?.click());

qrInput?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
        const qrImg = document.getElementById('qr-img');
        const qrPreview = document.getElementById('qr-preview');
        if (qrImg) qrImg.src = ev.target.result;
        if (qrPreview) qrPreview.style.display = 'block';
        if (qrUploadArea) qrUploadArea.style.display = 'none';
        qrUploadArea.dataset.tempQr = ev.target.result;
    };
    reader.readAsDataURL(file);
});

document.getElementById('remove-qr')?.addEventListener('click', () => {
    const qrPreview = document.getElementById('qr-preview');
    if (qrPreview) qrPreview.style.display = 'none';
    if (qrUploadArea) {
        qrUploadArea.style.display = 'block';
        delete qrUploadArea.dataset.tempQr;
    }
    if (qrInput) qrInput.value = '';
});

// Save Settings
document.getElementById('btn-save-settings')?.addEventListener('click', async () => {
    const accountName = document.getElementById('setting-account-name')?.value.trim();
    const accountNumber = document.getElementById('setting-account-number')?.value.trim();
    const bank = document.getElementById('setting-bank')?.value.trim();
    const maxReg = parseInt(document.getElementById('setting-max-registrations')?.value, 10) || 100;
    const tempQr = qrUploadArea?.dataset.tempQr;

    const update = { accountName, accountNumber, bank, maxRegistrations: maxReg };
    if (tempQr) update.qrImage = tempQr;

    try {
        await API.updateSettings(update);
        updateSlotsDisplay();
        showToast('บันทึกการตั้งค่าเรียบร้อย ✅');
    } catch (e) {
        showToast('เกิดข้อผิดพลาด: ' + e.message, 'error');
    }
});

// Change Password
document.getElementById('btn-change-password')?.addEventListener('click', async () => {
    const newPass = document.getElementById('setting-new-password')?.value.trim();
    if (!newPass || newPass.length < 4) {
        showToast('รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร', 'error');
        return;
    }
    try {
        await API.updateSettings({ adminPassword: newPass });
        document.getElementById('setting-new-password').value = '';
        showToast('เปลี่ยนรหัสผ่านเรียบร้อย 🔑');
    } catch (e) {
        showToast('เกิดข้อผิดพลาด: ' + e.message, 'error');
    }
});
