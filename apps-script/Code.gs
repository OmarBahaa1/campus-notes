// Campus Notes - Google Sheets webhook
// Paste this whole file into Code.gs (replace everything there).

var SHEET_NAME = "Check-ins";

// Column order in the sheet. Each entry: [payload field, cell format]
// "@" = plain text (so ranges like "19-20" never turn into dates), "0" = whole number.
var COLUMNS = [
  ["timestamp", "yyyy-mm-dd hh:mm:ss"],
  ["age_range", "@"],
  ["academic_year", "@"],
  ["faculty_type", "@"],
  ["university", "@"],
  ["category", "@"],
  ["pain_score", "0"],
  ["time_wasted_hours", "@"],
  ["frequency", "0"],
  ["pain_point", "@"]
];

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var data = JSON.parse(e.postData.contents);
    var sheet = getSheet();

    var values = [];
    var formats = [];
    for (var i = 0; i < COLUMNS.length; i++) {
      var key = COLUMNS[i][0];
      var format = COLUMNS[i][1];
      formats.push(format);
      if (key === "timestamp") {
        values.push(data.timestamp ? new Date(data.timestamp) : new Date());
      } else if (format === "0") {
        var n = Number(data[key]);
        values.push(isFinite(n) && data[key] !== "" && data[key] !== null ? n : "");
      } else {
        values.push(safeText(data[key]));
      }
    }

    var range = sheet.getRange(sheet.getLastRow() + 1, 1, 1, COLUMNS.length);
    range.setNumberFormats([formats]);
    range.setValues([values]);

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

function getSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    var headers = [];
    for (var i = 0; i < COLUMNS.length; i++) {
      headers.push(COLUMNS[i][0]);
    }
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
    sheet.setRightToLeft(true);
  }
  return sheet;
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
