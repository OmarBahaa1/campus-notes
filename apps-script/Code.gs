// Campus Notes - Google Sheets webhook
// Paste this whole file into Code.gs (replace everything there).

var SHEET_NAME = "Responses";
var HEADERS = ["timestamp", "category", "pain_point", "faculty", "frequency"];

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var data = JSON.parse(e.postData.contents);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
    }
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.setFrozenRows(1);
      sheet.setRightToLeft(true);
    }

    sheet.appendRow([
      data.timestamp ? new Date(data.timestamp) : new Date(),
      safeText(data.category),
      safeText(data.pain_point),
      safeText(data.faculty),
      Number(data.frequency) || ""
    ]);

    return jsonOut({ ok: true });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return jsonOut({ ok: true, status: "Campus Notes webhook is running" });
}

// Stop text that starts with = + - @ from being run as a spreadsheet formula.
function safeText(value) {
  var s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@]/.test(s)) {
    return "'" + s;
  }
  return s;
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
