/* ============================================
   Math CUD Camp 2026 - Data & State Management
   ============================================ */

// Registration fee (fixed)
const REGISTRATION_FEE = 1000;

// Food types available for selection (free, included in registration)
const FOOD_TYPES = [
    {
        id: 'thai-food',
        name: '🍛 อาหารไทย',
        description: 'ข้าวผัด ต้มยำ แกงเขียวหวาน ผัดกะเพรา',
        features: ['ข้าวผัด', 'ต้มยำกุ้ง', 'แกงเขียวหวาน', 'ผัดกะเพรา'],
        image: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250" viewBox="0 0 400 250"><defs><linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:#FFB6C1"/><stop offset="100%" style="stop-color:#A8D8EA"/></linearGradient></defs><rect fill="url(#g1)" width="400" height="250"/><text x="200" y="115" text-anchor="middle" fill="white" font-size="50" font-family="sans-serif">🍛</text><text x="200" y="165" text-anchor="middle" fill="white" font-size="18" font-family="sans-serif">อาหารไทย</text></svg>'),
        color: '#FFB6C1'
    },
    {
        id: 'japanese-food',
        name: '🍱 อาหารญี่ปุ่น',
        description: 'ข้าวหน้าหมูทอด ซูชิ ราเมน เกี๊ยวซ่า',
        features: ['ข้าวหน้าหมูทอด', 'ซูชิ', 'ราเมน', 'เกี๊ยวซ่า'],
        image: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250" viewBox="0 0 400 250"><defs><linearGradient id="g2" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:#B5EAD7"/><stop offset="100%" style="stop-color:#DDA0DD"/></linearGradient></defs><rect fill="url(#g2)" width="400" height="250"/><text x="200" y="115" text-anchor="middle" fill="white" font-size="50" font-family="sans-serif">🍱</text><text x="200" y="165" text-anchor="middle" fill="white" font-size="18" font-family="sans-serif">อาหารญี่ปุ่น</text></svg>'),
        color: '#B5EAD7'
    },
    {
        id: 'vegetarian',
        name: '🥗 อาหารมังสวิรัติ',
        description: 'สลัดผักสด ข้าวผัดผัก เต้าหู้ทอด สมูทตี้',
        features: ['สลัดผักสด', 'ข้าวผัดผัก', 'เต้าหู้ทอด', 'สมูทตี้'],
        image: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250" viewBox="0 0 400 250"><defs><linearGradient id="g3" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:#FFEAA7"/><stop offset="100%" style="stop-color:#B5EAD7"/></linearGradient></defs><rect fill="url(#g3)" width="400" height="250"/><text x="200" y="115" text-anchor="middle" fill="white" font-size="50" font-family="sans-serif">🥗</text><text x="200" y="165" text-anchor="middle" fill="white" font-size="18" font-family="sans-serif">มังสวิรัติ</text></svg>'),
        color: '#FFEAA7'
    },
    {
        id: 'halal',
        name: '🍖 อาหารฮาลาล',
        description: 'ข้าวหมกไก่ แกงมัสมั่น โรตี ชาชัก',
        features: ['ข้าวหมกไก่', 'แกงมัสมั่น', 'โรตี', 'ชาชัก'],
        image: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250" viewBox="0 0 400 250"><defs><linearGradient id="g4" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:#DDA0DD"/><stop offset="100%" style="stop-color:#A8D8EA"/></linearGradient></defs><rect fill="url(#g4)" width="400" height="250"/><text x="200" y="115" text-anchor="middle" fill="white" font-size="50" font-family="sans-serif">🍖</text><text x="200" y="165" text-anchor="middle" fill="white" font-size="18" font-family="sans-serif">อาหารฮาลาล</text></svg>'),
        color: '#DDA0DD'
    }
];

// 3 meals to choose
const MEALS = [
    { id: 'lunch-day1', label: '🍽️ อาหารกลางวัน วันที่ 1', icon: 'fa-sun' },
    { id: 'dinner-day1', label: '🌙 อาหารเย็น วันที่ 1', icon: 'fa-moon' },
    { id: 'lunch-day2', label: '🍽️ อาหารกลางวัน วันที่ 2', icon: 'fa-sun' }
];

// Application State (persisted to localStorage)
class AppState {
    constructor() {
        this.storageKey = 'mathcamp2026_v2';
        this.state = this.load();
    }

    getDefaults() {
        return {
            bookings: [],
            settings: {
                accountName: '',
                accountNumber: '',
                bank: '',
                qrImage: '',
                adminPassword: 'admin1234',
                maxRegistrations: 100
            },
            bookingCounter: 0
        };
    }

    load() {
        try {
            const saved = localStorage.getItem(this.storageKey);
            if (saved) {
                const parsed = JSON.parse(saved);
                const defaults = this.getDefaults();
                return { ...defaults, ...parsed, settings: { ...defaults.settings, ...parsed.settings } };
            }
        } catch (e) {
            console.warn('Failed to load state:', e);
        }
        return this.getDefaults();
    }

    save() {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(this.state));
        } catch (e) {
            console.warn('Failed to save state:', e);
        }
    }

    // Registration slots
    getRegisteredCount() {
        return this.state.bookings.filter(b => b.status !== 'cancelled').length;
    }

    getSlotsRemaining() {
        return Math.max(0, this.state.settings.maxRegistrations - this.getRegisteredCount());
    }

    canRegister() {
        return this.getSlotsRemaining() > 0;
    }

    // Bookings
    addBooking(booking) {
        if (!this.canRegister()) return null;
        this.state.bookingCounter++;
        booking.id = 'MC' + String(this.state.bookingCounter).padStart(4, '0');
        booking.createdAt = new Date().toISOString();
        booking.status = 'pending';
        booking.price = REGISTRATION_FEE;
        this.state.bookings.unshift(booking);
        this.save();
        return booking;
    }

    getBookings() {
        return this.state.bookings;
    }

    updateBookingStatus(bookingId, status) {
        const booking = this.state.bookings.find(b => b.id === bookingId);
        if (booking) {
            booking.status = status;
            this.save();
        }
        return booking;
    }

    // Settings
    getSettings() {
        return this.state.settings;
    }

    updateSettings(newSettings) {
        this.state.settings = { ...this.state.settings, ...newSettings };
        this.save();
    }

    // Stats
    getStats() {
        const bookings = this.state.bookings;
        return {
            total: bookings.length,
            pending: bookings.filter(b => b.status === 'pending').length,
            confirmed: bookings.filter(b => b.status === 'confirmed').length,
            cancelled: bookings.filter(b => b.status === 'cancelled').length,
            revenue: bookings
                .filter(b => b.status === 'confirmed')
                .reduce((sum, b) => sum + (b.price || 0), 0),
            slotsRemaining: this.getSlotsRemaining()
        };
    }

    // Food stats for admin
    getMealStats() {
        const activeBookings = this.state.bookings.filter(b => b.status !== 'cancelled');
        const stats = {};
        MEALS.forEach(meal => {
            stats[meal.id] = {};
            FOOD_TYPES.forEach(food => {
                stats[meal.id][food.id] = 0;
            });
        });
        activeBookings.forEach(b => {
            if (b.meals) {
                Object.entries(b.meals).forEach(([mealId, foodId]) => {
                    if (stats[mealId] && stats[mealId][foodId] !== undefined) {
                        stats[mealId][foodId]++;
                    }
                });
            }
        });
        return stats;
    }
}

// Global state instance
const appState = new AppState();
