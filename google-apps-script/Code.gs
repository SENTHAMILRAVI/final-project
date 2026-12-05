/**
 * Google Apps Script — Portfolio Contact Me Database (Google Sheets)
 *
 * Setup:
 * 1. Create a Google Sheet with a tab named "Responses" (or it will be auto-created).
 * 2. Open Extensions > Apps Script, paste this file into Code.gs, and save.
 * 3. Deploy > New deployment > Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 4. Copy the Web App URL and paste it into `DEFAULT_GOOGLE_SCRIPT_URL` in `script.js`
 *    (or enter it directly in the Admin Portal's configuration panel).
 */

const SPREADSHEET_ID = "12MTaF0-eqbGzm2Ru8AsOfXhOmqG8L_DhMv_UQSRjX20";
const SHEET_NAME = "Responses";

function getOrCreateSheet() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(["ID", "Timestamp", "Name", "Email", "Subject", "Message"]);
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(["ID", "Timestamp", "Name", "Email", "Subject", "Message"]);
  }
  return sheet;
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Receives Contact Me form submissions and appends a row to Google Sheets.
 */
function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    const data = JSON.parse(raw);

    if (!data.name || !data.email || !data.message) {
      return jsonResponse({ status: "error", message: "Missing required fields." });
    }

    const sheet = getOrCreateSheet();
    const id = data.id || "gs_" + Date.now();
    const timestamp = data.timestamp || new Date().toISOString();

    sheet.appendRow([
      id,
      timestamp,
      String(data.name),
      String(data.email),
      String(data.subject || "General Inquiry"),
      String(data.message)
    ]);

    return jsonResponse({ status: "success", id: id, timestamp: timestamp });
  } catch (err) {
    return jsonResponse({ status: "error", message: err.message });
  }
}

/**
 * Serves all stored responses as JSON for the Admin User Responses panel.
 */
function doGet() {
  try {
    const sheet = getOrCreateSheet();
    const values = sheet.getDataRange().getValues();
    if (values.length <= 1) {
      return jsonResponse({ status: "success", responses: [] });
    }

    const responses = [];
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      responses.push({
        id: row[0],
        timestamp: row[1],
        name: row[2],
        email: row[3],
        subject: row[4],
        message: row[5]
      });
    }

    return jsonResponse({ status: "success", responses: responses });
  } catch (err) {
    return jsonResponse({ status: "error", message: err.message });
  }
}
