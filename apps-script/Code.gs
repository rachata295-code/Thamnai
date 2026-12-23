const REGISTRATION_TAB = 'ผู้ลงทะเบียน';
const ROLE_LABELS = {
  student: 'นักศึกษา',
  internal: 'บุคลากรภายใน',
  external: 'บุคลากรภายนอก'
};

function doPost(event) {
  try {
    const data = JSON.parse(event.postData.contents);
    const properties = PropertiesService.getScriptProperties();
    const secret = properties.getProperty('REGISTRATION_SECRET');
    if (!secret || data.secret !== secret) return registrationResponse(false);

    const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
    const validEmail = /^[^\s@<>]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i;
    if (email.length > 254 || !validEmail.test(email) ||
        !Object.prototype.hasOwnProperty.call(ROLE_LABELS, data.role)) {
      return registrationResponse(false);
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const sheet = SpreadsheetApp.openById(properties.getProperty('REGISTRATION_SHEET_ID'))
        .getSheetByName(REGISTRATION_TAB);
      const lastRow = sheet.getLastRow();
      const existing = lastRow > 1 && sheet.getRange(2, 1, lastRow - 1, 1)
        .getDisplayValues().some(([value]) => value.trim().toLowerCase() === email);

      if (!existing) {
        // Escape values that spreadsheets can interpret as formulas or quote prefixes.
        const emailCell = /^[=+\-@']/.test(email) ? "'" + email : email;
        sheet.appendRow([emailCell, ROLE_LABELS[data.role]]);
        SpreadsheetApp.flush();
      }
      return registrationResponse(true);
    } finally {
      lock.releaseLock();
    }
  } catch (_) {
    return registrationResponse(false);
  }
}

function registrationResponse(ok) {
  return ContentService.createTextOutput(JSON.stringify({ ok }))
    .setMimeType(ContentService.MimeType.JSON);
}
