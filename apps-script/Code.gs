const REGISTRATION_TAB = 'ประเภทผู้เข้าร่วม';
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

    if (typeof data.role !== 'string' ||
        !Object.prototype.hasOwnProperty.call(ROLE_LABELS, data.role)) {
      return registrationResponse(false);
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const sheet = SpreadsheetApp.openById(properties.getProperty('REGISTRATION_SHEET_ID'))
        .getSheetByName(REGISTRATION_TAB);
      sheet.appendRow([ROLE_LABELS[data.role]]);
      SpreadsheetApp.flush();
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
