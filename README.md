# Campus Notes

Check-in سريع (عربي، RTL، من غير اسم) بيجمع مشاكل حقيقية بيقابلها طلبة الجامعة مع أرقام بسيطة عن تأثيرها، وبيحفظها في Google Sheet.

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

### Upgrading from the first version

The script now writes to a tab called **Check-ins** with 10 columns. If you set up the earlier version, paste the new `apps-script/Code.gs`, then **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**. The URL stays the same. Your old **Responses** tab is left untouched; you can delete it once you no longer need it.

Until you redeploy, the old script keeps running and will write new submissions into the old 5-column layout with most of the new fields missing.

### Copying the script

The easiest way: open `apps-script/Code.gs` in your editor, select all (Ctrl+A), copy, and paste into the Apps Script editor.

If you copy from the block below instead, copy **only the code inside it**: the first line must be `// Campus Notes - Google Sheets webhook`. Don't include the fence lines (````javascript` / `````) or the heading above it.

**If you see `SyntaxError: Invalid or unexpected token line: 1`:** something that isn't code ended up at the top of `Code.gs` (usually a markdown line like `### ...`, or curly quotes added by a word processor or chat app). Delete everything in `Code.gs` and paste again from `apps-script/Code.gs`.

```javascript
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
```

## Deploy

Works on any Next.js host (e.g. Vercel). Set `GOOGLE_SHEET_WEBHOOK_URL` in the host's environment variables.

## Data collected

One row per check-in, in this column order:

| Column | Values |
| --- | --- |
| `timestamp` | Server time (ISO), set by `/api/submit` |
| `age_range` | أقل من 19 · 19–20 · 21–22 · 23+ |
| `academic_year` | أولى · تانية · تالتة · رابعة / خامسة · خريج / دراسات عليا |
| `faculty_type` | هندسة وتقنية · طبية وصيدلة · تجارة وإدارة · حقوق وآداب · تانية |
| `university` | Free text, optional (max 120 chars) |
| `category` | الدراسة والمذاكرة · الشؤون والإجراءات · المواصلات · التيمات والمشاريع · الجداول والدكاترة · حاجة تانية. One or more, joined with `, ` in a fixed order |
| `pain_score` | Whole number 1–10 |
| `time_wasted_hours` | At most one of: أقل من ساعة في اليوم · من ساعة لـ 3 ساعات في اليوم · بيضيع نص اليوم أو أكتر; plus any of: مش وقت بس — بيسحب طاقتي وأعصابي · مأثر على مذاكرتي ودرجاتي. Joined with `, `. Older rows hold hours per **week** |
| `frequency` | Whole number 1–5 (1 = نادراً, 5 = كل يوم) |
| `pain_point` | One line per problem: `[problem: reason, reason \| "note"]`. Reasons are optional and come from `REASONS` in `lib/options.ts`; a note of 10–300 chars is required for every problem. Older rows may have no note, or be plain free text |

The API rejects any value not in these lists. No names, emails, IPs, cookies, or analytics are collected.

## Project structure

```
app/
  layout.tsx          IBM Plex Sans Arabic, lang="ar" dir="rtl"
  page.tsx            Page shell
  globals.css         Color tokens, step transitions, slider styles
  api/submit/route.ts Validation + forward to Google Sheets
apps-script/
  Code.gs             Google Apps Script webhook (paste into your sheet)
components/
  CheckIn.tsx         Intro → 4 steps → confirmation
  Host.tsx            The "host" line at the top of the card (fixed-height bubble)
  ShareLink.tsx       Link box + copy button on the final screen
  DetailCards.tsx     Per-problem accordion: quick-tap reasons + required one-line note
  Buttons.tsx         Shared primary/back buttons
lib/
  options.ts          All answer options, reasons, limits, pain-score labels
  host.ts             The host's lines and the note prompt, example and hint
  clipboard.ts        Copy with a fallback for in-app browsers
```
