/* ============================================
   Math CUD Camp 2026 - Configuration
   
   ใส่ URL ของ Google Apps Script Web App ที่นี่
   (ได้จากขั้นตอน Deploy → Web app)
   ============================================ */

const CONFIG = {
    // ===== ใส่ URL ตรงนี้ =====
    API_URL: 'https://script.google.com/macros/s/AKfycbz0sb_sEdw6FzKWRjksr8s-Ut3UwTtofcQGaChTbQfUhG61kd83Qy0XygLdE1u3WNJ5/exec',
    // ===========================
    
    // Registration fee (must match Apps Script)
    REGISTRATION_FEE: 1000,
    
    // Set to true when API_URL is configured and ready
    // Set to false to use localStorage (offline/testing mode)
    USE_ONLINE_MODE: true
};
