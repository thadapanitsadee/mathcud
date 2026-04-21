/* ============================================
   Math CUD Camp 2026 - Google Apps Script Backend
   
   วิธีติดตั้ง:
   1. ไปที่ https://script.google.com → สร้างโปรเจกต์ใหม่
   2. คัดลอกโค้ดนี้ทั้งหมดไปวาง
   3. รัน initSheet() ครั้งแรกเพื่อสร้าง Sheet
   4. Deploy → New deployment → Web app
      - Execute as: Me
      - Who has access: Anyone
   5. คัดลอก URL ที่ได้ไปใส่ใน js/config.js
   ============================================ */

// ---- Configuration ----
const SHEET_NAME_BOOKINGS = 'Bookings';
const SHEET_NAME_SETTINGS = 'Settings';
const ADMIN_PASSWORD_DEFAULT = 'admin1234';

// ---- Initialize Sheet (run once) ----
function initSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // Create Bookings sheet
  let bookingSheet = ss.getSheetByName(SHEET_NAME_BOOKINGS);
  if (!bookingSheet) {
    bookingSheet = ss.insertSheet(SHEET_NAME_BOOKINGS);
    bookingSheet.appendRow([
      'ID', 'ชื่อ-นามสกุล', 'อีเมล', 'เบอร์โทร', 'ไซส์เสื้อ',
      'กลางวัน วันที่ 1', 'เย็น วันที่ 1', 'กลางวัน วันที่ 2',
      'ยอดชำระ', 'สลิป (Drive Link)', 'สถานะ', 'วันที่สมัคร'
    ]);
    // Format header
    bookingSheet.getRange(1, 1, 1, 12).setFontWeight('bold').setBackground('#FFB6C1');
    bookingSheet.setFrozenRows(1);
    // Set column widths
    bookingSheet.setColumnWidth(1, 100);
    bookingSheet.setColumnWidth(2, 180);
    bookingSheet.setColumnWidth(3, 200);
    bookingSheet.setColumnWidth(4, 130);
    bookingSheet.setColumnWidth(10, 250);
  }
  
  // Create Settings sheet
  let settingsSheet = ss.getSheetByName(SHEET_NAME_SETTINGS);
  if (!settingsSheet) {
    settingsSheet = ss.insertSheet(SHEET_NAME_SETTINGS);
    settingsSheet.appendRow(['Key', 'Value']);
    settingsSheet.getRange(1, 1, 1, 2).setFontWeight('bold').setBackground('#A8D8EA');
    // Default settings
    settingsSheet.appendRow(['adminPassword', ADMIN_PASSWORD_DEFAULT]);
    settingsSheet.appendRow(['maxRegistrations', '100']);
    settingsSheet.appendRow(['accountName', '']);
    settingsSheet.appendRow(['accountNumber', '']);
    settingsSheet.appendRow(['bank', '']);
    settingsSheet.appendRow(['qrImage', '']);
    settingsSheet.appendRow(['bookingCounter', '0']);
  }
  
  Logger.log('Sheets initialized successfully!');
}

// ---- Web App Entry Points ----
function doGet(e) {
  return handleRequest(e);
}

function doPost(e) {
  return handleRequest(e);
}

function handleRequest(e) {
  // Enable CORS
  const output = ContentService.createTextOutput();
  output.setMimeType(ContentService.MimeType.JSON);
  
  try {
    const params = e.parameter || {};
    const action = params.action || '';
    
    let result;
    
    switch (action) {
      case 'getBookings':
        result = getBookings();
        break;
      case 'addBooking':
        const bookingData = JSON.parse(params.data || e.postData?.contents || '{}');
        result = addBooking(bookingData);
        break;
      case 'updateStatus':
        result = updateBookingStatus(params.bookingId, params.status);
        break;
      case 'getSettings':
        result = getSettings();
        break;
      case 'updateSettings':
        const settingsData = JSON.parse(params.data || e.postData?.contents || '{}');
        result = updateSettings(settingsData);
        break;
      case 'getStats':
        result = getStats();
        break;
      case 'adminLogin':
        result = adminLogin(params.password);
        break;
      case 'getSlotsRemaining':
        result = { slotsRemaining: getSlotsRemaining() };
        break;
      default:
        result = { error: 'Unknown action: ' + action };
    }
    
    output.setContent(JSON.stringify({ success: true, ...result }));
  } catch (err) {
    output.setContent(JSON.stringify({ success: false, error: err.message }));
  }
  
  return output;
}

// ---- Helper: Get Settings ----
function getSetting(key) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME_SETTINGS);
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === key) return data[i][1];
  }
  return '';
}

function setSetting(key, value) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME_SETTINGS);
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === key) {
      sheet.getRange(i + 1, 2).setValue(value);
      return;
    }
  }
  // Key not found, add new row
  sheet.appendRow([key, value]);
}

// ---- Get Slots Remaining ----
function getSlotsRemaining() {
  const max = parseInt(getSetting('maxRegistrations')) || 100;
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME_BOOKINGS);
  const data = sheet.getDataRange().getValues();
  
  let activeCount = 0;
  for (let i = 1; i < data.length; i++) {
    if (data[i][10] !== 'cancelled') { // Status column (index 10)
      activeCount++;
    }
  }
  
  return Math.max(0, max - activeCount);
}

// ---- Add Booking ----
function addBooking(bookingData) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000); // Wait up to 10 seconds for concurrent access
  
  try {
    // Check slots
    const remaining = getSlotsRemaining();
    if (remaining <= 0) {
      return { error: 'ที่นั่งเต็มแล้ว' };
    }
    
    // Generate ID
    let counter = parseInt(getSetting('bookingCounter')) || 0;
    counter++;
    setSetting('bookingCounter', counter.toString());
    const bookingId = 'MC' + String(counter).padStart(4, '0');
    
    // Save slip to Google Drive (if provided)
    let slipLink = '';
    if (bookingData.slipImage && bookingData.slipImage.startsWith('data:image')) {
      slipLink = saveSlipToDrive(bookingData.slipImage, bookingId);
    }
    
    // Get food names
    const mealNames = bookingData.mealNames || {};
    
    // Append to sheet
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME_BOOKINGS);
    
    const now = new Date();
    const dateStr = Utilities.formatDate(now, 'Asia/Bangkok', 'dd/MM/yyyy HH:mm');
    
    sheet.appendRow([
      bookingId,
      bookingData.guestName || '',
      bookingData.guestEmail || '',
      bookingData.guestPhone || '',
      bookingData.shirtSize || '',
      mealNames['lunch-day1'] || '-',
      mealNames['dinner-day1'] || '-',
      mealNames['lunch-day2'] || '-',
      1000, // Registration fee
      slipLink,
      'pending',
      dateStr
    ]);
    
    // Color code the new row
    const lastRow = sheet.getLastRow();
    sheet.getRange(lastRow, 11).setBackground('#FFF3CD'); // Pending = yellow
    
    return {
      booking: {
        id: bookingId,
        guestName: bookingData.guestName,
        guestEmail: bookingData.guestEmail,
        guestPhone: bookingData.guestPhone,
        shirtSize: bookingData.shirtSize,
        mealNames: mealNames,
        price: 1000,
        status: 'pending',
        createdAt: dateStr
      }
    };
  } finally {
    lock.releaseLock();
  }
}

// ---- Save Slip to Google Drive ----
function saveSlipToDrive(base64Data, bookingId) {
  try {
    // Extract mime type and data
    const matches = base64Data.match(/^data:(.+);base64,(.+)$/);
    if (!matches) return '';
    
    const mimeType = matches[1];
    const data = matches[2];
    const blob = Utilities.newBlob(Utilities.base64Decode(data), mimeType, bookingId + '_slip.png');
    
    // Create or get folder
    const folders = DriveApp.getFoldersByName('MathCamp2026_Slips');
    let folder;
    if (folders.hasNext()) {
      folder = folders.next();
    } else {
      folder = DriveApp.createFolder('MathCamp2026_Slips');
    }
    
    const file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    return file.getUrl();
  } catch (err) {
    Logger.log('Error saving slip: ' + err.message);
    return 'Error: ' + err.message;
  }
}

// ---- Get All Bookings ----
function getBookings() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME_BOOKINGS);
  const data = sheet.getDataRange().getValues();
  
  const bookings = [];
  for (let i = 1; i < data.length; i++) {
    bookings.push({
      id: data[i][0],
      guestName: data[i][1],
      guestEmail: data[i][2],
      guestPhone: data[i][3],
      shirtSize: data[i][4],
      mealNames: {
        'lunch-day1': data[i][5],
        'dinner-day1': data[i][6],
        'lunch-day2': data[i][7]
      },
      price: data[i][8],
      slipLink: data[i][9],
      status: data[i][10],
      createdAt: data[i][11]
    });
  }
  
  // Return newest first
  bookings.reverse();
  
  return { bookings };
}

// ---- Update Booking Status ----
function updateBookingStatus(bookingId, newStatus) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME_BOOKINGS);
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === bookingId) {
      sheet.getRange(i + 1, 11).setValue(newStatus);
      
      // Color code
      const colors = {
        'pending': '#FFF3CD',
        'confirmed': '#D4EDDA',
        'cancelled': '#F8D7DA'
      };
      sheet.getRange(i + 1, 11).setBackground(colors[newStatus] || '#FFFFFF');
      
      return { updated: true, bookingId, status: newStatus };
    }
  }
  
  return { error: 'Booking not found' };
}

// ---- Get Settings ----
function getSettings() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME_SETTINGS);
  const data = sheet.getDataRange().getValues();
  
  const settings = {};
  for (let i = 1; i < data.length; i++) {
    settings[data[i][0]] = data[i][1];
  }
  
  // Don't send password to frontend
  delete settings.adminPassword;
  
  return { settings };
}

// ---- Update Settings ----
function updateSettings(newSettings) {
  Object.entries(newSettings).forEach(([key, value]) => {
    setSetting(key, value);
  });
  return { updated: true };
}

// ---- Admin Login ----
function adminLogin(password) {
  const correctPassword = getSetting('adminPassword') || ADMIN_PASSWORD_DEFAULT;
  if (password === correctPassword) {
    return { authenticated: true };
  }
  return { authenticated: false, error: 'รหัสผ่านไม่ถูกต้อง' };
}

// ---- Get Stats ----
function getStats() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME_BOOKINGS);
  const data = sheet.getDataRange().getValues();
  
  let total = 0, pending = 0, confirmed = 0, cancelled = 0, revenue = 0;
  
  // Meal stats
  const mealStats = {
    'lunch-day1': {},
    'dinner-day1': {},
    'lunch-day2': {}
  };
  
  for (let i = 1; i < data.length; i++) {
    total++;
    const status = data[i][10];
    if (status === 'pending') pending++;
    else if (status === 'confirmed') {
      confirmed++;
      revenue += (parseInt(data[i][8]) || 0);
    }
    else if (status === 'cancelled') cancelled++;
    
    // Count meals (exclude cancelled)
    if (status !== 'cancelled') {
      ['lunch-day1', 'dinner-day1', 'lunch-day2'].forEach((mealId, idx) => {
        const foodName = data[i][5 + idx] || '-';
        mealStats[mealId][foodName] = (mealStats[mealId][foodName] || 0) + 1;
      });
    }
  }
  
  return {
    stats: { total, pending, confirmed, cancelled, revenue },
    mealStats,
    slotsRemaining: getSlotsRemaining()
  };
}
