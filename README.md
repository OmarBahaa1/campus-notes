# Campus Notes

صفحة بسيطة (عربي، RTL، من غير اسم) بتجمع مشاكل حقيقية بيقابلها طلبة الجامعة، وبتحفظها في Google Sheet.

Built with Next.js (App Router) + TypeScript + Tailwind CSS. No database: submissions go to `/api/submit`, which validates them and forwards them to a Google Apps Script web app that appends a row to a sheet.

## Run locally

```bash
npm install
cp .env.example .env.local   # then paste your Apps Script URL
npm run dev
```

Open http://localhost:3000.

## Connect Google Sheets (≈5 minutes)

1. Create a new Google Sheet (e.g. "Campus Notes").
2. In the sheet: **Extensions → Apps Script**.
3. Delete everything in `Code.gs`, paste the full contents of [`apps-script/Code.gs`](apps-script/Code.gs), and click Save (disk icon). See **Copying the script** below.
4. Click **Deploy → New deployment**.
   - Gear icon → **Web app**
   - **Execute as:** Me
   - **Who has access:** Anyone
   - Click **Deploy** and authorize when asked (Advanced → Go to project → Allow).
5. Copy the **Web app URL** (ends with `/exec`) and put it in `.env.local`:
   ```
   GOOGLE_SHEET_WEBHOOK_URL=https://script.google.com/macros/s/XXXX/exec
   ```
6. Restart `npm run dev`, submit a test note, and check the sheet.

> If you edit the script later, use **Deploy → Manage deployments → Edit → Version: New version**, otherwise the old code keeps running at the same URL.

### Copying the script

The easiest way: open `apps-script/Code.gs` in your editor, select all (Ctrl+A), copy, and paste into the Apps Script editor.

If you copy from the block below instead, copy **only the code inside it**: the first line must be `// Campus Notes - Google Sheets webhook`. Don't include the fence lines (````javascript` / `````) or the heading above it.

**If you see `SyntaxError: Invalid or unexpected token line: 1`:** something that isn't code ended up at the top of `Code.gs` (usually a markdown line like `### ...`, or curly quotes added by a word processor or chat app). Delete everything in `Code.gs` and paste again from `apps-script/Code.gs`.

```javascript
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
```

## Deploy

Works on any Next.js host (e.g. Vercel). Set `GOOGLE_SHEET_WEBHOOK_URL` in the host's environment variables.

## Data collected

Only: `category`, `pain_point`, `faculty` (optional), `frequency` (1–5), and a server `timestamp`. No names, emails, IPs, cookies, or analytics.

## Project structure

```
app/
  layout.tsx          IBM Plex Sans Arabic, lang="ar" dir="rtl"
  page.tsx            Page shell
  globals.css         Color tokens + step transition
  api/submit/route.ts Validation + forward to Google Sheets
apps-script/
  Code.gs             Google Apps Script webhook (paste into your sheet)
components/
  NoteForm.tsx        Intro → 3 steps → confirmation
lib/
  options.ts          Categories, frequency labels, limits
```
