/* ============================================
   Math CUD Camp 2026 - API Layer
   Switches between Google Sheets (online) and localStorage (offline)
   ============================================ */

const API = {
    // ---- Check if online mode ----
    isOnline() {
        return CONFIG.USE_ONLINE_MODE && CONFIG.API_URL && CONFIG.API_URL !== 'YOUR_GOOGLE_APPS_SCRIPT_URL_HERE';
    },

    // ---- Generic fetch helper ----
    async callAPI(action, params = {}) {
        const url = new URL(CONFIG.API_URL);
        url.searchParams.set('action', action);
        Object.entries(params).forEach(([k, v]) => {
            if (typeof v === 'string') url.searchParams.set(k, v);
        });

        const hasData = params._data;
        const fetchOptions = hasData
            ? { method: 'POST', body: JSON.stringify(hasData), headers: { 'Content-Type': 'text/plain' } }
            : { method: 'GET' };

        // Apps Script redirects, so we need redirect: 'follow'
        fetchOptions.redirect = 'follow';

        const response = await fetch(url.toString(), fetchOptions);
        const result = await response.json();

        if (!result.success) {
            throw new Error(result.error || 'API Error');
        }
        return result;
    },

    // ---- Get remaining slots ----
    async getSlotsRemaining() {
        if (!this.isOnline()) {
            return appState.getSlotsRemaining();
        }
        const result = await this.callAPI('getSlotsRemaining');
        return result.slotsRemaining;
    },

    // ---- Add Booking ----
    async addBooking(bookingData) {
        if (!this.isOnline()) {
            return appState.addBooking(bookingData);
        }

        // For online: send data including slip as base64
        const url = new URL(CONFIG.API_URL);
        url.searchParams.set('action', 'addBooking');

        const response = await fetch(url.toString(), {
            method: 'POST',
            body: JSON.stringify({ data: JSON.stringify(bookingData) }),
            headers: { 'Content-Type': 'text/plain' },
            redirect: 'follow'
        });

        // Apps Script Web App redirects on POST, handle both cases
        let result;
        try {
            result = await response.json();
        } catch {
            // If redirect happened, try GET with data param
            url.searchParams.set('data', JSON.stringify(bookingData));
            const resp2 = await fetch(url.toString(), { redirect: 'follow' });
            result = await resp2.json();
        }

        if (result.error) throw new Error(result.error);
        return result.booking;
    },

    // ---- Get Bookings (admin) ----
    async getBookings() {
        if (!this.isOnline()) {
            return appState.getBookings();
        }
        const result = await this.callAPI('getBookings');
        return result.bookings || [];
    },

    // ---- Update Booking Status (admin) ----
    async updateBookingStatus(bookingId, status) {
        if (!this.isOnline()) {
            return appState.updateBookingStatus(bookingId, status);
        }
        await this.callAPI('updateStatus', { bookingId, status });
    },

    // ---- Admin Login ----
    async adminLogin(password) {
        if (!this.isOnline()) {
            const settings = appState.getSettings();
            return password === settings.adminPassword;
        }
        const result = await this.callAPI('adminLogin', { password });
        return result.authenticated;
    },

    // ---- Get Settings (admin) ----
    async getSettings() {
        if (!this.isOnline()) {
            return appState.getSettings();
        }
        const result = await this.callAPI('getSettings');
        return result.settings || {};
    },

    // ---- Update Settings (admin) ----
    async updateSettings(newSettings) {
        if (!this.isOnline()) {
            appState.updateSettings(newSettings);
            return;
        }
        const url = new URL(CONFIG.API_URL);
        url.searchParams.set('action', 'updateSettings');
        url.searchParams.set('data', JSON.stringify(newSettings));
        await fetch(url.toString(), { redirect: 'follow' });
    },

    // ---- Get Stats (admin) ----
    async getStats() {
        if (!this.isOnline()) {
            return {
                stats: appState.getStats(),
                mealStats: appState.getMealStats(),
                slotsRemaining: appState.getSlotsRemaining()
            };
        }
        const result = await this.callAPI('getStats');
        return result;
    }
};
