const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');

let authClient = null;
let drive = null;
let sheets = null;

try {
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS && fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS)) {
    authClient = new google.auth.GoogleAuth({
      keyFile: process.env.GOOGLE_APPLICATION_CREDENTIALS,
      scopes: [
        'https://www.googleapis.com/auth/drive',
        'https://www.googleapis.com/auth/spreadsheets'
      ],
    });
    drive = google.drive({ version: 'v3', auth: authClient });
    sheets = google.sheets({ version: 'v4', auth: authClient });
    console.log('Google APIs initialized successfully.');
  } else {
    console.warn('Google Credentials not found. Google integration will be disabled.');
  }
} catch (e) {
  console.error('Failed to initialize Google APIs:', e);
}

const getSheetId = () => process.env.GOOGLE_SHEET_ID;
const getDriveFolderId = () => process.env.GOOGLE_DRIVE_FOLDER_ID;

/**
 * Uploads a local file to Google Drive.
 * @param {string} localFilePath - Path to the local file.
 * @param {string} originalName - The original file name.
 * @param {string} mimeType - The mime type.
 * @returns {Promise<string>} The Google Drive File ID or URL.
 */
async function uploadToDrive(localFilePath, originalName, mimeType) {
  if (!drive || !getDriveFolderId()) return null;

  try {
    const fileMetadata = {
      name: originalName,
      parents: [getDriveFolderId()]
    };
    const media = {
      mimeType: mimeType,
      body: fs.createReadStream(localFilePath)
    };

    const file = await drive.files.create({
      resource: fileMetadata,
      media: media,
      fields: 'id, webViewLink'
    });

    // Make the file publicly accessible to anyone with the link
    await drive.permissions.create({
      fileId: file.data.id,
      requestBody: {
        role: 'reader',
        type: 'anyone'
      }
    });

    return file.data.webViewLink;
  } catch (err) {
    console.error('Google Drive Upload Error:', err);
    return null;
  }
}

/**
 * Ensures the Google Sheet has the correct header row.
 */
async function ensureHeaders() {
  if (!sheets || !getSheetId()) return;
  try {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: getSheetId(),
      range: 'Sheet1!A1:Z1'
    });
    
    if (!res.data.values || res.data.values.length === 0) {
      const headers = ['System ID', 'Asset ID', 'Name', 'Category', 'Location', 'Status', 'Condition', 'Serial Number', 'Manufacturer', 'Model'];
      await sheets.spreadsheets.values.update({
        spreadsheetId: getSheetId(),
        range: 'Sheet1!A1',
        valueInputOption: 'RAW',
        resource: { values: [headers] }
      });
    }
  } catch (err) {
    console.error('Failed to ensure headers in Google Sheets:', err);
  }
}

/**
 * Appends a new asset to the Google Sheet.
 * @param {Object} asset - The asset data.
 */
async function appendAssetToSheet(asset) {
  if (!sheets || !getSheetId()) return;
  await ensureHeaders();

  try {
    const row = [
      asset.id,
      asset.asset_id,
      asset.name,
      asset.category_name || asset.category_id || '',
      asset.location_name || asset.location_id || '',
      asset.status,
      asset.condition,
      asset.serial_number,
      asset.manufacturer,
      asset.model
    ];

    await sheets.spreadsheets.values.append({
      spreadsheetId: getSheetId(),
      range: 'Sheet1!A:J',
      valueInputOption: 'USER_ENTERED',
      insertDataOption: 'INSERT_ROWS',
      resource: { values: [row] }
    });
  } catch (err) {
    console.error('Google Sheets Append Error:', err);
  }
}

/**
 * Updates an existing asset in the Google Sheet.
 * Finds the row by System ID (column A) and updates it.
 * @param {Object} asset - The asset data.
 */
async function updateAssetInSheet(asset) {
  if (!sheets || !getSheetId()) return;

  try {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: getSheetId(),
      range: 'Sheet1!A:A'
    });

    const rows = res.data.values;
    if (!rows) return; // empty sheet

    let rowIndex = -1;
    for (let i = 0; i < rows.length; i++) {
      if (rows[i][0] == asset.id) {
        rowIndex = i + 1; // 1-indexed
        break;
      }
    }

    if (rowIndex > -1) {
      const row = [
        asset.id,
        asset.asset_id,
        asset.name,
        asset.category_name || asset.category_id || '',
        asset.location_name || asset.location_id || '',
        asset.status,
        asset.condition,
        asset.serial_number,
        asset.manufacturer,
        asset.model
      ];

      await sheets.spreadsheets.values.update({
        spreadsheetId: getSheetId(),
        range: `Sheet1!A${rowIndex}:J${rowIndex}`,
        valueInputOption: 'USER_ENTERED',
        resource: { values: [row] }
      });
    } else {
      // If not found, append it
      await appendAssetToSheet(asset);
    }
  } catch (err) {
    console.error('Google Sheets Update Error:', err);
  }
}

module.exports = {
  uploadToDrive,
  appendAssetToSheet,
  updateAssetInSheet
};
