/* ============================================
   Math CUD Camp 2026 - Main Application
   ============================================ */

// ---- Utility Functions ----
function $(sel) { return document.querySelector(sel); }
function $$(sel) { return document.querySelectorAll(sel); }

function showToast(message, type = 'success') {
    const container = $('#toast-container');
    const icons = {
        success: 'fa-circle-check',
        error: 'fa-circle-xmark',
        warning: 'fa-triangle-exclamation'
    };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i class="fas ${icons[type] || icons.success}"></i> ${message}`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function formatPrice(num) {
    return num.toLocaleString('th-TH');
}

// ---- Navbar Scroll Effect ----
window.addEventListener('scroll', () => {
    const navbar = $('#navbar');
    if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
});

// ---- Mobile Toggle ----
$('#mobile-toggle')?.addEventListener('click', () => {
    const nav = $('#mobile-nav');
    nav.style.display = nav.style.display === 'flex' ? 'none' : 'flex';
});

// ---- Render Food Type Cards (showcase section) ----
function renderFoodCards() {
    const grid = $('#rooms-grid');
    if (!grid) return;

    grid.innerHTML = FOOD_TYPES.map(food => `
        <div class="room-card">
            <div class="room-card-img" style="background-image: url('${food.image}')">
                <span class="room-badge">รวมในค่าลงทะเบียน</span>
            </div>
            <div class="room-card-body">
                <h3>${food.name}</h3>
                <p>${food.description}</p>
                <div class="room-features">
                    ${food.features.map(f => `<span class="room-feature"><i class="fas fa-utensils"></i> ${f}</span>`).join('')}
                </div>
                <div class="room-card-footer">
                    <div class="room-price" style="color:var(--green-dark);">
                        ฟรี! <span>รวมในค่าลงทะเบียน</span>
                    </div>
                    <button class="room-book-btn" onclick="document.getElementById('booking')?.scrollIntoView({behavior:'smooth'})">
                        สมัครเลย
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// ---- Search Bar → scroll to booking ----
$('#search-btn')?.addEventListener('click', () => {
    document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' });
});

// ---- Checkout Flow ----
let currentStep = 1;
let selectedSize = null;
let selectedMeals = {}; // { 'lunch-day1': 'thai-food', 'dinner-day1': 'japanese-food', ... }
let slipData = null;

// Size selector
$$('.size-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        $$('.size-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        selectedSize = btn.dataset.size;
    });
});

// Step navigation
function goToStep(step) {
    $$('.checkout-step').forEach(s => s.classList.remove('active'));
    $(`#step-${step}`)?.classList.add('active');

    $$('.progress-step').forEach((ps, i) => {
        const stepNum = i + 1;
        ps.classList.remove('active', 'completed');
        if (stepNum === step) ps.classList.add('active');
        else if (stepNum < step) ps.classList.add('completed');
    });

    $$('.progress-line').forEach((line, i) => {
        line.classList.toggle('active', i < step - 1);
    });

    currentStep = step;

    if (step === 2) renderMealSelection();
    if (step === 3) renderOrderSummary();
}

// Step 1 -> 2
$('#btn-to-step2')?.addEventListener('click', async () => {
    const name = $('#guest-name')?.value.trim();
    const email = $('#guest-email')?.value.trim();
    const phone = $('#guest-phone')?.value.trim();

    if (!name) { showToast('กรุณากรอกชื่อ-นามสกุล', 'error'); return; }
    if (!email) { showToast('กรุณากรอกอีเมล', 'error'); return; }
    if (!phone) { showToast('กรุณากรอกเบอร์โทร', 'error'); return; }
    if (!selectedSize) { showToast('กรุณาเลือกไซส์เสื้อ', 'error'); return; }

    try {
        const remaining = await API.getSlotsRemaining();
        if (remaining <= 0) {
            showToast('ขออภัย ที่นั่งเต็มแล้ว', 'error');
            return;
        }
    } catch (e) {
        // If API fails, continue anyway (will check again at confirm)
    }

    goToStep(2);
});

// Step 2 -> 3
$('#btn-to-step3')?.addEventListener('click', () => {
    // Validate all 3 meals selected
    for (const meal of MEALS) {
        if (!selectedMeals[meal.id]) {
            showToast(`กรุณาเลือก${meal.label}`, 'error');
            return;
        }
    }
    goToStep(3);
});

// Back buttons
$('#btn-back-1')?.addEventListener('click', () => goToStep(1));
$('#btn-back-2')?.addEventListener('click', () => goToStep(2));

// ---- Render Meal Selection (Step 2) ----
function renderMealSelection() {
    const container = $('#available-rooms');
    if (!container) return;

    container.innerHTML = MEALS.map(meal => `
        <div class="meal-section">
            <h4 class="meal-title">
                <i class="fas ${meal.icon}"></i> ${meal.label}
            </h4>
            <div class="meal-options">
                ${FOOD_TYPES.map(food => {
                    const isSelected = selectedMeals[meal.id] === food.id;
                    return `
                        <div class="avail-room-card ${isSelected ? 'selected' : ''}" 
                             onclick="selectMeal('${meal.id}', '${food.id}')">
                            <div class="avail-room-thumb" style="background-image: url('${food.image}')"></div>
                            <div class="avail-room-info">
                                <h4>${food.name}</h4>
                                <p>${food.description}</p>
                            </div>
                            <div class="avail-room-right">
                                ${isSelected ? '<i class="fas fa-circle-check" style="font-size:1.5rem;color:var(--green);"></i>' : '<i class="far fa-circle" style="font-size:1.5rem;color:var(--gray-300);"></i>'}
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `).join('');
}

function selectMeal(mealId, foodId) {
    selectedMeals[mealId] = foodId;
    renderMealSelection();
}

// ---- Render Order Summary (Step 3) ----
function renderOrderSummary() {
    const container = $('#order-summary');
    if (!container) return;

    const name = $('#guest-name')?.value.trim();

    // Build meal summary
    const mealRows = MEALS.map(meal => {
        const food = FOOD_TYPES.find(f => f.id === selectedMeals[meal.id]);
        return `
            <div class="order-item">
                <span>${meal.label}</span>
                <span>${food ? food.name : '-'}</span>
            </div>
        `;
    }).join('');

    container.innerHTML = `
        <h4><i class="fas fa-receipt"></i> สรุปรายการ</h4>
        <div class="order-item">
            <span>ผู้สมัคร</span>
            <span>${name}</span>
        </div>
        <div class="order-item">
            <span>ไซส์เสื้อ</span>
            <span>${selectedSize}</span>
        </div>
        <div class="order-divider"></div>
        <div class="order-item" style="font-weight:600;color:var(--gray-700);">
            <span>🍽️ อาหารที่เลือก (ฟรี)</span>
            <span></span>
        </div>
        ${mealRows}
        <div class="order-divider"></div>
        <div class="order-item">
            <span>ค่าลงทะเบียนค่าย</span>
            <span>฿${formatPrice(REGISTRATION_FEE)}</span>
        </div>
        <div class="order-item">
            <span>อาหาร 3 มื้อ</span>
            <span style="color:var(--green-dark);font-weight:600;">ฟรี!</span>
        </div>
        <div class="order-total">
            <span>ยอดรวมที่ต้องชำระ</span>
            <span>฿${formatPrice(REGISTRATION_FEE)}</span>
        </div>
    `;

    renderPaymentQR();
}

async function renderPaymentQR() {
    let settings;
    try {
        settings = await API.getSettings();
    } catch (e) {
        settings = {};
    }
    const qrDisplay = $('#qr-display');
    const accountInfo = $('#account-info');

    if (settings.qrImage) {
        qrDisplay.innerHTML = `<img src="${settings.qrImage}" alt="QR Code">`;
    } else {
        qrDisplay.innerHTML = `<i class="fas fa-qrcode"></i><p>QR Code จะแสดงเมื่อแอดมินตั้งค่า</p>`;
    }

    if (settings.accountNumber) {
        accountInfo.textContent = `${settings.bank} | ${settings.accountName} | ${settings.accountNumber}`;
    } else {
        accountInfo.textContent = 'เลขบัญชี: รอแอดมินตั้งค่า';
    }
}

// ---- Slip Upload ----
const uploadArea = $('#upload-area');
const slipInput = $('#slip-input');
const slipPreview = $('#slip-preview');
const slipImg = $('#slip-img');

uploadArea?.addEventListener('click', () => slipInput?.click());

uploadArea?.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.style.borderColor = 'var(--pink)';
    uploadArea.style.background = 'var(--pink-light)';
});

uploadArea?.addEventListener('dragleave', () => {
    uploadArea.style.borderColor = '';
    uploadArea.style.background = '';
});

uploadArea?.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.style.borderColor = '';
    uploadArea.style.background = '';
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
        handleSlipFile(file);
    }
});

slipInput?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) handleSlipFile(file);
});

function handleSlipFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
        slipData = e.target.result;
        if (slipImg) slipImg.src = slipData;
        if (uploadArea) uploadArea.style.display = 'none';
        if (slipPreview) slipPreview.style.display = 'block';
    };
    reader.readAsDataURL(file);
}

$('#remove-slip')?.addEventListener('click', () => {
    slipData = null;
    if (slipInput) slipInput.value = '';
    if (uploadArea) uploadArea.style.display = 'block';
    if (slipPreview) slipPreview.style.display = 'none';
});

// ---- Confirm Booking ----
$('#btn-confirm')?.addEventListener('click', async () => {
    if (!slipData) {
        showToast('กรุณาอัปโหลดสลิปการโอนเงิน', 'error');
        return;
    }

    // Disable button to prevent double-submit
    const confirmBtn = $('#btn-confirm');
    if (confirmBtn) {
        confirmBtn.disabled = true;
        confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังส่งข้อมูล...';
    }

    try {
        // Build meal names for display
        const mealNames = {};
        MEALS.forEach(meal => {
            const food = FOOD_TYPES.find(f => f.id === selectedMeals[meal.id]);
            mealNames[meal.id] = food ? food.name : '-';
        });

        const bookingData = {
            guestName: $('#guest-name')?.value.trim(),
            guestEmail: $('#guest-email')?.value.trim(),
            guestPhone: $('#guest-phone')?.value.trim(),
            shirtSize: selectedSize,
            meals: { ...selectedMeals },
            mealNames: mealNames,
            slipImage: slipData
        };

        const booking = await API.addBooking(bookingData);

        if (!booking) {
            showToast('ขออภัย ที่นั่งเต็มแล้ว', 'error');
            if (confirmBtn) {
                confirmBtn.disabled = false;
                confirmBtn.innerHTML = '<i class="fas fa-check-circle"></i> ยืนยันการลงทะเบียน';
            }
            return;
        }

        // Ensure booking has mealNames for receipt
        if (!booking.mealNames) booking.mealNames = mealNames;
        if (!booking.price) booking.price = REGISTRATION_FEE;

        renderReceipt(booking);
        goToStep(4);
        updateSlotsDisplay();
        showToast('ลงทะเบียนสำเร็จ! รอแอดมินยืนยัน 🎉');

    } catch (err) {
        showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
        if (confirmBtn) {
            confirmBtn.disabled = false;
            confirmBtn.innerHTML = '<i class="fas fa-check-circle"></i> ยืนยันการลงทะเบียน';
        }
    }
});

// ---- Render Receipt ----
function renderReceipt(booking) {
    const body = $('#receipt-body');
    if (!body) return;

    const mealRows = MEALS.map(meal => `
        <div class="receipt-row">
            <span class="label">${meal.label}</span>
            <span class="value">${booking.mealNames[meal.id] || '-'}</span>
        </div>
    `).join('');

    body.innerHTML = `
        <div class="receipt-row">
            <span class="label">หมายเลขลงทะเบียน</span>
            <span class="value">${booking.id}</span>
        </div>
        <div class="receipt-row">
            <span class="label">ชื่อผู้สมัคร</span>
            <span class="value">${booking.guestName}</span>
        </div>
        <div class="receipt-row">
            <span class="label">อีเมล</span>
            <span class="value">${booking.guestEmail}</span>
        </div>
        <div class="receipt-row">
            <span class="label">เบอร์โทร</span>
            <span class="value">${booking.guestPhone}</span>
        </div>
        <div class="receipt-row">
            <span class="label">ไซส์เสื้อ</span>
            <span class="value">${booking.shirtSize}</span>
        </div>
        <div style="border-top:1px dashed var(--gray-300);margin:8px 0;"></div>
        ${mealRows}
        <div style="border-top:1px dashed var(--gray-300);margin:8px 0;"></div>
        <div class="receipt-row">
            <span class="label">ค่าลงทะเบียน</span>
            <span class="value" style="color:var(--pink-dark);font-size:1.1rem;">฿${formatPrice(REGISTRATION_FEE)}</span>
        </div>
        <div class="receipt-row">
            <span class="label">สถานะ</span>
            <span class="value" style="color:#856404;">⏳ รอยืนยัน</span>
        </div>
    `;

    // Generate QR Code for receipt
    const qrContainer = $('#receipt-qr');
    if (qrContainer) {
        const qrData = `MATHCAMP2026|${booking.id}|${booking.guestName}|${REGISTRATION_FEE}`;
        qrContainer.innerHTML = `
            <div style="background:var(--gray-100);padding:16px;border-radius:12px;display:inline-block;">
                <div style="font-size:0.8rem;color:var(--gray-500);margin-bottom:8px;">
                    <i class="fas fa-qrcode"></i> Registration QR
                </div>
                <canvas id="receipt-qr-canvas" width="150" height="150"></canvas>
                <div style="font-size:0.75rem;color:var(--gray-400);margin-top:8px;">${booking.id}</div>
            </div>
        `;
        drawSimpleQR('receipt-qr-canvas', qrData);
    }
}

// Simple QR-like pattern generator (visual placeholder)
function drawSimpleQR(canvasId, data) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = 150;
    const cellSize = 5;
    const cells = Math.floor(size / cellSize);

    let hash = 0;
    for (let i = 0; i < data.length; i++) {
        hash = ((hash << 5) - hash) + data.charCodeAt(i);
        hash |= 0;
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#333333';

    for (let i = 0; i < cells; i++) {
        for (let j = 0; j < cells; j++) {
            if ((i < 7 && j < 7) || (i < 7 && j >= cells - 7) || (i >= cells - 7 && j < 7)) {
                const isOuter = i === 0 || j === 0 || i === 6 || j === 6 ||
                    j === cells - 1 || j === cells - 7 || i === cells - 1 || i === cells - 7;
                const isInner = (i >= 2 && i <= 4 && j >= 2 && j <= 4) ||
                    (i >= 2 && i <= 4 && j >= cells - 5 && j <= cells - 3) ||
                    (i >= cells - 5 && i <= cells - 3 && j >= 2 && j <= 4);
                if (isOuter || isInner) {
                    ctx.fillRect(j * cellSize, i * cellSize, cellSize, cellSize);
                }
            } else {
                const seed = (hash + i * 31 + j * 17) & 0xFFFF;
                if (seed % 3 === 0) {
                    ctx.fillRect(j * cellSize, i * cellSize, cellSize, cellSize);
                }
            }
        }
    }
}

// ---- Slots Display ----
async function updateSlotsDisplay() {
    const badge = $('#slots-badge');
    if (!badge) return;
    try {
        const remaining = await API.getSlotsRemaining();
        badge.textContent = remaining > 0 ? `เหลือ ${remaining} ที่นั่ง` : 'เต็มแล้ว!';
    } catch (e) {
        badge.textContent = '';
    }
}

// ---- Initialize ----
document.addEventListener('DOMContentLoaded', () => {
    renderFoodCards();
    updateSlotsDisplay();

    // Smooth scroll for anchor links
    $$('a[href^="#"]').forEach(link => {
        link.addEventListener('click', (e) => {
            const target = document.querySelector(link.getAttribute('href'));
            if (target) {
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
});
