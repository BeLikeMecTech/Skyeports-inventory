const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

async function test() {
  const SQL = await initSqlJs();
  const dbPath = path.join(process.cwd(), 'data', 'inventory.db');
  if (!fs.existsSync(dbPath)) {
      console.log("Database not found at", dbPath);
      return;
  }
  const db = new SQL.Database(fs.readFileSync(dbPath));
  
  console.log("Checking tables...");
  const res = db.exec("SELECT name FROM sqlite_master WHERE type='table'");
  if (!res || !res[0]) {
      console.log("No tables found.");
      return;
  }
  const tables = res[0].values.flat();
  console.log("Tables found:", tables.join(', '));

  console.log("\nChecking employees table for employee_id...");
  const empColsRes = db.exec("PRAGMA table_info(employees)");
  if (empColsRes && empColsRes[0]) {
      const empCols = empColsRes[0].values;
      const hasEmpId = empCols.some(c => c[1] === 'employee_id');
      console.log("Has employee_id column:", hasEmpId);
  } else {
      console.log("Could not read employees table info.");
  }

  console.log("\nChecking asset_serials and asset_media...");
  const hasSerials = tables.includes('asset_serials');
  const hasMedia = tables.includes('asset_media');
  console.log("Has asset_serials:", hasSerials);
  console.log("Has asset_media:", hasMedia);

  db.close();
}

test();
