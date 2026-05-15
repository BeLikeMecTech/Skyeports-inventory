const express = require('express');
const db = require('../db/database');
const fs = require('fs');
const path = require('path');
const { makeAuth, adminOnly, logAction } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { z } = require('zod');
const { appendAssetToSheet, updateAssetInSheet } = require('../services/google.service');

const router = express.Router();
const auth = makeAuth(db);

const assetSchema = z.object({
  body: z.object({
    name: z.string().min(1),
    asset_id: z.string().optional().or(z.literal('')),
    description: z.string().optional(),
    category_id: z.number().nullable().optional(),
    location_id: z.number().nullable().optional(),
    status: z.enum(['available', 'in-use', 'maintenance', 'retired', 'lost']).optional(),
    condition: z.string().optional(),
    serial_number: z.string().optional(),
    model: z.string().optional(),
    manufacturer: z.string().optional(),
    purchase_price: z.coerce.number().optional().nullable(),
    current_value: z.coerce.number().optional().nullable(),
    barcode: z.string().optional(),
    notes: z.string().optional(),
    tags: z.string().optional(),
    is_consumable: z.boolean().or(z.number()).optional(),
    quantity: z.coerce.number().min(1).optional(),
    assigned_to: z.number().nullable().optional(),
    assigned_to_employee_id: z.number().nullable().optional(),
    purchase_date: z.string().optional().nullable(),
    warranty_expiry: z.string().optional().nullable(),
    sub_category_id: z.number().nullable().optional(),
    invoice_url: z.string().optional(),
    warranty_url: z.string().optional(),
    bulk_serials: z.array(z.string()).optional(),
    media: z.array(z.object({
      url: z.string(),
      type: z.string().optional()
    })).optional()
  })
}).passthrough();

// Dashboard quick-scan
router.get('/barcode/:code', auth, (req, res) => {
  const c = req.params.code;
  const asset = db.prepare("SELECT a.*,c.name as category_name,c.icon as category_icon,c.color as category_color,l.name as location_name FROM assets a LEFT JOIN categories c ON a.category_id=c.id LEFT JOIN locations l ON a.location_id=l.id WHERE a.barcode=? OR a.asset_id=? OR a.serial_number=?").get(c,c,c);
  if (!asset) return res.status(404).json({ error: 'Asset not found' });
  res.json(asset);
});

router.get('/', auth, (req, res) => {
  const { search, category, location, status, condition, page=1, limit=20 } = req.query;
  let where = ['1=1'], params = [];
  
  if (search) { 
    where.push('(a.name LIKE ? OR a.asset_id LIKE ? OR a.serial_number LIKE ? OR a.model LIKE ? OR a.manufacturer LIKE ? OR a.barcode LIKE ?)'); 
    const s = `%${search}%`; 
    params.push(s,s,s,s,s,s); 
  }
  if (category) { where.push('a.category_id=?'); params.push(category); }
  if (location) { where.push('a.location_id=?'); params.push(location); }
  if (status) { where.push('a.status=?'); params.push(status); }
  if (condition) { where.push('a.condition=?'); params.push(condition); }
  
  const w = where.join(' AND ');
  const total = db.prepare(`SELECT COUNT(*) as c FROM assets a WHERE ${w}`).get(...params)?.c||0;
  const offset = (parseInt(page)-1)*parseInt(limit);
  const assets = db.prepare(`SELECT a.*,c.name as category_name,c.icon as category_icon,c.color as category_color,l.name as location_name, u.full_name as assigned_to_name, e.full_name as assigned_to_employee_name FROM assets a LEFT JOIN categories c ON a.category_id=c.id LEFT JOIN locations l ON a.location_id=l.id LEFT JOIN users u ON a.assigned_to=u.id LEFT JOIN employees e ON a.assigned_to_employee_id=e.id WHERE ${w} ORDER BY a.created_at DESC LIMIT ? OFFSET ?`).all(...params,parseInt(limit),offset);
  
  res.json({ assets, total, page: parseInt(page), pages: Math.ceil(total/parseInt(limit)) });
});

router.get('/:id', auth, (req, res) => {
  const id = req.params.id;
  const asset = db.prepare("SELECT a.*,c.name as category_name,sc.name as sub_category_name,c.icon as category_icon,c.color as category_color,l.name as location_name,u.full_name as assigned_to_name, e.full_name as assigned_to_employee_name, u2.full_name as created_by_name FROM assets a LEFT JOIN categories c ON a.category_id=c.id LEFT JOIN categories sc ON a.sub_category_id=sc.id LEFT JOIN locations l ON a.location_id=l.id LEFT JOIN users u ON a.assigned_to=u.id LEFT JOIN employees e ON a.assigned_to_employee_id=e.id LEFT JOIN users u2 ON a.created_by=u2.id WHERE a.id=? OR a.asset_id=? OR a.barcode=?").get(id,id,id);
  if (!asset) return res.status(404).json({ error: 'Not found' });
  
  asset.history = db.prepare("SELECT h.*,u.full_name as changed_by_name FROM asset_history h LEFT JOIN users u ON h.changed_by=u.id WHERE h.asset_id=? ORDER BY h.created_at DESC LIMIT 20").all(asset.id);
  asset.checkouts = db.prepare("SELECT co.*,u.full_name as checked_out_by_name, e.full_name as checked_out_employee_name FROM checkouts co LEFT JOIN users u ON co.checked_out_by=u.id LEFT JOIN employees e ON co.checked_out_to_employee=e.id WHERE co.asset_id=? ORDER BY co.created_at DESC LIMIT 10").all(asset.id);
  asset.serials = db.prepare("SELECT * FROM asset_serials WHERE asset_id=?").all(asset.id);
  asset.media = db.prepare("SELECT * FROM asset_media WHERE asset_id=?").all(asset.id);
  
  res.json(asset);
});

function processFile(url, asset_id, type_prefix) {
  if (!url || !url.includes('/uploads/temp/')) return url;
  const fileName = path.basename(url);
  const ext = path.extname(fileName);
  const assetDir = path.join(process.cwd(), 'uploads', asset_id);
  if (!fs.existsSync(assetDir)) fs.mkdirSync(assetDir, { recursive: true });
  
  const oldPath = path.join(process.cwd(), 'uploads', 'temp', fileName);
  const newFileName = `${asset_id}_${type_prefix}${ext}`;
  const newPath = path.join(assetDir, newFileName);
  
  if (fs.existsSync(oldPath)) {
     fs.renameSync(oldPath, newPath);
     return `/uploads/${asset_id}/${newFileName}`;
  }
  return url;
}

router.post('/', auth, validate(assetSchema), (req, res) => {
  const d = req.body;
  const n = (db.prepare('SELECT COUNT(*) as c FROM assets').get()?.c||0) + 1;
  const asset_id = d.asset_id || `SKY-${String(n).padStart(4,'0')}`;
  const barcode = d.barcode || `SKY${Date.now()}`;
  const is_consumable = d.is_consumable ? 1 : 0;
  
  try {
    // Process specific file fields
    const finalInvoiceUrl = processFile(d.invoice_url, asset_id, 'invoice');
    const finalWarrantyUrl = processFile(d.warranty_url, asset_id, 'warranty');

    const r = db.prepare('INSERT INTO assets (asset_id,name,description,category_id,sub_category_id,location_id,status,condition,serial_number,model,manufacturer,purchase_price,purchase_date,warranty_expiry,barcode,qr_code,notes,tags,assigned_to,assigned_to_employee_id,is_consumable,quantity,invoice_url,warranty_url,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(asset_id, d.name, d.description||'', d.category_id||null, d.sub_category_id||null, d.location_id||null, d.status||'available', d.condition||'Working', d.serial_number||'', d.model||'', d.manufacturer||'', d.purchase_price||null, d.purchase_date||null, d.warranty_expiry||null, barcode, asset_id, d.notes||'', d.tags||'', d.assigned_to||null, d.assigned_to_employee_id||null, is_consumable, d.quantity || 1, finalInvoiceUrl, finalWarrantyUrl, req.user.id);
      
    const newAssetId = r.lastInsertRowid;

    // Handle Bulk Serials
    if (d.bulk_serials && Array.isArray(d.bulk_serials)) {
      const serialStmt = db.prepare('INSERT INTO asset_serials (asset_id, serial_number) VALUES (?, ?)');
      for (const sn of d.bulk_serials) {
        if (sn.trim()) {
          try { serialStmt.run(newAssetId, sn.trim()); } catch(e) {} // Ignore duplicate serials for now
        }
      }
    }

    // Handle Multi-Media
    if (d.media && Array.isArray(d.media)) {
      const mediaStmt = db.prepare('INSERT INTO asset_media (asset_id, url, type) VALUES (?, ?, ?)');
      let imageCounter = 1;
      for (const m of d.media) {
         let tempUrl = m.localUrl || m.url;
         let typePrefix = m.type === 'image' ? `image_${imageCounter++}` : `attachment_${Date.now()}`;
         
         let finalUrl = processFile(tempUrl, asset_id, typePrefix);
         
         // If it wasn't a local temp file, or processFile failed, use the original primary url
         if (finalUrl === tempUrl && tempUrl !== m.url) {
           finalUrl = m.url;
         }
         
         mediaStmt.run(newAssetId, finalUrl, m.type || 'image');
      }
    }

    db.prepare('INSERT INTO asset_history (asset_id,action,new_value,changed_by,notes) VALUES (?,?,?,?,?)')
      .run(newAssetId, 'CREATED', JSON.stringify({ name: d.name, quantity: d.quantity }), req.user.id, 'Asset created');
    
    logAction(db, req, 'CREATE_ASSET', 'assets', newAssetId, { asset_id, name: d.name });
    
    // Sync to Google Sheets
    const newAsset = db.prepare("SELECT a.*, c.name as category_name, l.name as location_name FROM assets a LEFT JOIN categories c ON a.category_id=c.id LEFT JOIN locations l ON a.location_id=l.id WHERE a.id=?").get(newAssetId);
    appendAssetToSheet(newAsset);

    res.json({ id: newAssetId, asset_id, barcode });
  } catch(e) { 
    res.status(400).json({ error: e.message }); 
  }
});

router.put('/:id', auth, validate(assetSchema), (req, res) => {
  const old = db.prepare('SELECT * FROM assets WHERE id=?').get(req.params.id);
  if (!old) return res.status(404).json({ error: 'Not found' });
  const d = req.body;
  const is_consumable = d.is_consumable ? 1 : 0;
  
  const finalInvoiceUrl = processFile(d.invoice_url, old.asset_id, 'invoice');
  const finalWarrantyUrl = processFile(d.warranty_url, old.asset_id, 'warranty');

  // Handle Asset ID change (Force Edit)
  const newAssetId = d.asset_id || old.asset_id;
  if (newAssetId !== old.asset_id) {
    const oldDir = path.join(process.cwd(), 'uploads', old.asset_id);
    const newDir = path.join(process.cwd(), 'uploads', newAssetId);
    if (fs.existsSync(oldDir)) {
      try { fs.renameSync(oldDir, newDir); } catch(e) { console.error("Folder rename failed:", e); }
    }
    // Update all existing URLs in DB for this asset
    const oldPrefix = `/uploads/${old.asset_id}/`;
    const newPrefix = `/uploads/${newAssetId}/`;
    db.prepare("UPDATE asset_media SET url = REPLACE(url, ?, ?) WHERE asset_id=?").run(oldPrefix, newPrefix, req.params.id);
    // Note: invoice/warranty URLs will be updated by the main UPDATE stmt below using processed URLs
  }

  db.prepare("UPDATE assets SET asset_id=?,name=?,description=?,category_id=?,sub_category_id=?,location_id=?,status=?,condition=?,serial_number=?,model=?,manufacturer=?,purchase_price=?,purchase_date=?,warranty_expiry=?,notes=?,tags=?,assigned_to=?,assigned_to_employee_id=?,is_consumable=?,quantity=?,invoice_url=?,warranty_url=?,updated_at=datetime('now') WHERE id=?")
    .run(newAssetId, d.name, d.description||'', d.category_id||null, d.sub_category_id||null, d.location_id||null, d.status||old.status, d.condition||old.condition, d.serial_number||'', d.model||'', d.manufacturer||'', d.purchase_price||null, d.purchase_date||null, d.warranty_expiry||null, d.notes||'', d.tags||'', d.assigned_to||null, d.assigned_to_employee_id||null, is_consumable, d.quantity || 1, finalInvoiceUrl, finalWarrantyUrl, req.params.id);
    
  // Sync Serials
  if (d.bulk_serials && Array.isArray(d.bulk_serials)) {
    db.prepare('DELETE FROM asset_serials WHERE asset_id=?').run(req.params.id);
    const serialStmt = db.prepare('INSERT INTO asset_serials (asset_id, serial_number) VALUES (?, ?)');
    for (const sn of d.bulk_serials) {
      if (sn.trim()) {
        try { serialStmt.run(req.params.id, sn.trim()); } catch(e) {}
      }
    }
  }

  // Sync Media
  if (d.media && Array.isArray(d.media)) {
    db.prepare('DELETE FROM asset_media WHERE asset_id=?').run(req.params.id);
    const mediaStmt = db.prepare('INSERT INTO asset_media (asset_id, url, type) VALUES (?, ?, ?)');
    let imageCounter = 1;
    for (const m of d.media) {
       let tempUrl = m.localUrl || m.url;
       let typePrefix = m.type === 'image' ? `image_${imageCounter++}` : `attachment_${Date.now()}`;
       
       let finalUrl = processFile(tempUrl, old.asset_id, typePrefix);
       
       if (finalUrl === tempUrl && tempUrl !== m.url) {
         finalUrl = m.url;
       }
       mediaStmt.run(req.params.id, finalUrl, m.type || 'image');
    }
  }

  db.prepare('INSERT INTO asset_history (asset_id,action,old_value,new_value,changed_by) VALUES (?,?,?,?,?)')
    .run(req.params.id, 'UPDATED', JSON.stringify(old), JSON.stringify(d), req.user.id);
    
  logAction(db, req, 'UPDATE_ASSET', 'assets', req.params.id, d);
  
  // Sync to Google Sheets
  const updatedAsset = db.prepare("SELECT a.*, c.name as category_name, l.name as location_name FROM assets a LEFT JOIN categories c ON a.category_id=c.id LEFT JOIN locations l ON a.location_id=l.id WHERE a.id=?").get(req.params.id);
  updateAssetInSheet(updatedAsset);

  res.json({ message: 'Updated' });
});

// Excel Import
const multer = require('multer');
const upload = multer({ dest: 'uploads/temp/' });
const XLSX = require('xlsx');
const AdmZip = require('adm-zip');

router.post('/import/preview', auth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const tempDir = path.join(process.cwd(), 'uploads', 'temp', `import_${req.user.id}`);
  
  try {
    let data = [];
    if (req.file.originalname.endsWith('.zip')) {
      const zip = new AdmZip(req.file.path);
      if (fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true });
      fs.mkdirSync(tempDir, { recursive: true });
      zip.extractAllTo(tempDir, true);

      // Find XLSX
      const files = fs.readdirSync(tempDir);
      const xlsxFile = files.find(f => f.endsWith('.xlsx'));
      if (!xlsxFile) throw new Error("No XLSX found in ZIP");
      
      const workbook = XLSX.readFile(path.join(tempDir, xlsxFile));
      data = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
    } else {
      const workbook = XLSX.readFile(req.file.path);
      data = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
    }
    
    if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.json({ success: true, data });
  } catch (e) {
    res.status(500).json({ error: 'Preview failed: ' + e.message });
  }
});

router.post('/import/excel', auth, upload.single('file'), (req, res) => {
  let data = [];
  const tempImportDir = path.join(process.cwd(), 'uploads', 'temp', `import_${req.user.id}`);
  
  try {
    if (req.file) {
      const workbook = XLSX.readFile(req.file.path);
      data = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
      fs.unlinkSync(req.file.path);
    } else if (req.body.data) {
      data = req.body.data;
    }

    let imported = 0;
    let errors = [];
    const n_start = (db.prepare('SELECT COUNT(*) as c FROM assets').get()?.c||0) + 1;

    const getVal = (row, possibleNames) => {
      const keys = Object.keys(row);
      for (const p of possibleNames) {
        const match = keys.find(k => k.toLowerCase().replace(/[^a-z0-9]/g, '') === p.toLowerCase().replace(/[^a-z0-9]/g, ''));
        if (match) return row[match];
      }
      return null;
    };

    const getCategoryId = (name) => {
      if (!name) return null;
      let cat = db.prepare('SELECT id FROM categories WHERE name LIKE ? AND parent_id IS NULL').get(name.trim());
      if (!cat) {
        const r = db.prepare('INSERT INTO categories (name, icon, color) VALUES (?, ?, ?)').run(name.trim(), '📦', '#6366f1');
        return r.lastInsertRowid;
      }
      return cat.id;
    };

    const getSubCategoryId = (name, parentId) => {
      if (!name || !parentId) return null;
      let cat = db.prepare('SELECT id FROM categories WHERE name LIKE ? AND parent_id = ?').get(name.trim(), parentId);
      if (!cat) {
        const r = db.prepare('INSERT INTO categories (name, parent_id) VALUES (?, ?)').run(name.trim(), parentId);
        return r.lastInsertRowid;
      }
      return cat.id;
    };

    const getLocationId = (name) => {
      if (!name) return null;
      let loc = db.prepare('SELECT id FROM locations WHERE name LIKE ?').get(name.trim());
      if (!loc) {
        const r = db.prepare('INSERT INTO locations (name, type) VALUES (?, ?)').run(name.trim(), 'storage');
        return r.lastInsertRowid;
      }
      return loc.id;
    };

    const stmt = db.prepare(`
      INSERT INTO assets (
        asset_id, name, manufacturer, model, serial_number, 
        quantity, is_consumable, category_id, sub_category_id, location_id, 
        purchase_date, warranty_expiry, status, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    data.forEach((row, index) => {
      try {
        const name = getVal(row, ['Name', 'AssetName', 'Asset Name']);
        if (!name) throw new Error("Name is missing");
        
        const asset_id = getVal(row, ['AssetID', 'Asset ID', 'ID']) || `SKY-${String(n_start + index).padStart(4,'0')}`;
        const category_id = getCategoryId(getVal(row, ['Category']));
        const sub_category_id = getSubCategoryId(getVal(row, ['SubCategory', 'Sub Category']), category_id);
        const location_id = getLocationId(getVal(row, ['Location']));

        const r = stmt.run(
          asset_id, name, getVal(row, ['Brand', 'Manufacturer']) || '', getVal(row, ['Model']) || '',
          getVal(row, ['SerialNumber', 'Serial']) || '', parseInt(getVal(row, ['Quantity'])) || 1,
          getVal(row, ['IsConsumable']) == 1 ? 1 : 0, category_id, sub_category_id, location_id,
          getVal(row, ['PurchaseDate']), getVal(row, ['WarrantyExpiry']), 'available', req.user.id
        );
        const db_id = r.lastInsertRowid;

        // Process Media from ZIP if exists
        if (fs.existsSync(tempImportDir)) {
          const assetMediaDir = path.join(tempImportDir, 'assets_media', asset_id);
          if (fs.existsSync(assetMediaDir)) {
             const targetDir = path.join(process.cwd(), 'uploads', asset_id);
             if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
             
             const mediaFiles = fs.readdirSync(assetMediaDir);
             for (const f of mediaFiles) {
                const ext = path.extname(f);
                const newName = f; 
                fs.copyFileSync(path.join(assetMediaDir, f), path.join(targetDir, newName));
                
                const url = `/uploads/${asset_id}/${newName}`;
                if (f.includes('_INVOICE')) {
                  db.prepare("UPDATE assets SET invoice_url=? WHERE id=?").run(url, db_id);
                } else if (f.includes('_WARRANTY')) {
                  db.prepare("UPDATE assets SET warranty_url=? WHERE id=?").run(url, db_id);
                } else {
                  db.prepare("INSERT INTO asset_media (asset_id, url, type) VALUES (?, ?, ?)").run(db_id, url, 'image');
                }
             }
          }
        }
        imported++;
      } catch (err) {
        errors.push({ row: index + 2, name: row.Name || 'Unknown', error: err.message });
      }
    });

    if (fs.existsSync(tempImportDir)) fs.rmSync(tempImportDir, { recursive: true, force: true });
    res.json({ success: true, imported, total: data.length, errors });
  } catch (e) {
    res.status(500).json({ error: 'Import failed: ' + e.message });
  }
});

// Global "Search Everywhere"
router.get('/search/global', auth, (req, res) => {
  const { q } = req.query;
  if (!q) return res.json({ assets: [], employees: [], users: [] });
  const term = `%${q}%`;
  
  const assets = db.prepare("SELECT id, asset_id, name, 'asset' as type FROM assets WHERE name LIKE ? OR asset_id LIKE ? OR serial_number LIKE ? LIMIT 5").all(term, term, term);
  const employees = db.prepare("SELECT id, full_name as name, 'employee' as type FROM employees WHERE full_name LIKE ? OR department LIKE ? LIMIT 5").all(term, term);
  const users = db.prepare("SELECT id, full_name as name, 'user' as type FROM users WHERE full_name LIKE ? OR username LIKE ? LIMIT 5").all(term, term);
  
  res.json({ assets, employees, users });
});

// ZIP Export
router.get('/export/excel', auth, async (req, res) => {
  const XLSX = require('xlsx');
  const archiver = require('archiver');
  
  const data = db.prepare(`
    SELECT 
      a.asset_id as "Asset ID", 
      a.name as "Asset Name", 
      a.manufacturer as "Brand", 
      a.model as "Model", 
      a.serial_number as "Serial Number", 
      a.quantity as "Quantity", 
      c.name as "Category", 
      sc.name as "Sub Category",
      l.name as "Location",
      a.purchase_date as "Purchase Date",
      a.warranty_expiry as "Warranty Expiry",
      a.status as "Status",
      a.current_value as "Valuation",
      a.is_consumable as "Is Consumable"
    FROM assets a 
    LEFT JOIN categories c ON a.category_id=c.id AND c.parent_id IS NULL
    LEFT JOIN categories sc ON a.sub_category_id=sc.id
    LEFT JOIN locations l ON a.location_id=l.id
  `).all();
  
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(data);
  XLSX.utils.book_append_sheet(wb, ws, "Inventory");
  
  const excelBuffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  
  res.setHeader('Content-Disposition', 'attachment; filename=inventory_export.zip');
  res.setHeader('Content-Type', 'application/zip');
  
  const archive = archiver('zip', { zlib: { level: 9 } });
  archive.pipe(res);
  
  // Append Excel
  archive.append(excelBuffer, { name: 'inventory_export.xlsx' });
  
  // Append local files if they exist
  const uploadsDir = path.join(process.cwd(), 'uploads');
  if (fs.existsSync(uploadsDir)) {
    // Only archive asset folders, skip 'temp'
    const dirs = fs.readdirSync(uploadsDir);
    for (const d of dirs) {
      if (d === 'temp') continue;
      const assetPath = path.join(uploadsDir, d);
      if (fs.statSync(assetPath).isDirectory()) {
         archive.directory(assetPath, `assets_media/${d}`);
      }
    }
  }
  
  await archive.finalize();
});

// Category Quick Add
router.post('/categories', auth, (req, res) => {
  const { name, icon, color, parent_id } = req.body;
  const r = db.prepare("INSERT INTO categories (name, icon, color, parent_id) VALUES (?, ?, ?, ?)").run(name, icon || '📦', color || '#6366f1', parent_id || null);
  res.json({ id: r.lastInsertRowid, name, parent_id });
});

// Asset DOCX Export
router.get('/:id/export/docx', auth, async (req, res) => {
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, BorderStyle, WidthType, HeadingLevel } = require('docx');
  const id = req.params.id;
  
  const asset = db.prepare("SELECT a.*, c.name as category_name, l.name as location_name, u.full_name as assigned_to_name, e.full_name as assigned_to_employee_name FROM assets a LEFT JOIN categories c ON a.category_id=c.id LEFT JOIN locations l ON a.location_id=l.id LEFT JOIN users u ON a.assigned_to=u.id LEFT JOIN employees e ON a.assigned_to_employee_id=e.id WHERE a.id=?").get(id);
  
  if (!asset) return res.status(404).json({ error: 'Asset not found' });

  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        new Paragraph({
          text: "Asset Detail Report",
          heading: HeadingLevel.HEADING_1,
          spacing: { after: 400 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: "Asset Name: ", bold: true }),
            new TextRun(asset.name || "N/A"),
          ],
          spacing: { after: 200 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: "Asset ID: ", bold: true }),
            new TextRun(asset.asset_id || "N/A"),
          ],
          spacing: { after: 200 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: "Status: ", bold: true }),
            new TextRun(asset.status ? asset.status.toUpperCase() : "N/A"),
          ],
          spacing: { after: 200 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: "Manufacturer / Brand: ", bold: true }),
            new TextRun(asset.manufacturer || "N/A"),
          ],
          spacing: { after: 200 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: "Model: ", bold: true }),
            new TextRun(asset.model || "N/A"),
          ],
          spacing: { after: 200 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: "Serial Number: ", bold: true }),
            new TextRun(asset.serial_number || "N/A"),
          ],
          spacing: { after: 200 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: "Category: ", bold: true }),
            new TextRun(asset.category_name || "N/A"),
          ],
          spacing: { after: 200 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: "Location: ", bold: true }),
            new TextRun(asset.location_name || "N/A"),
          ],
          spacing: { after: 200 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: "Assigned To: ", bold: true }),
            new TextRun(asset.assigned_to_employee_name || asset.assigned_to_name || "Unassigned"),
          ],
          spacing: { after: 400 },
        }),
        new Paragraph({
          text: "Additional Details",
          heading: HeadingLevel.HEADING_2,
          spacing: { after: 200, before: 400 },
        }),
        new Paragraph({
          children: [
            new TextRun({ text: "Notes: ", bold: true }),
            new TextRun(asset.notes || "None"),
          ],
        }),
      ],
    }],
  });

  const b64string = await Packer.toBase64String(doc);
  const buffer = Buffer.from(b64string, 'base64');

  res.setHeader('Content-Disposition', `attachment; filename=Asset_Report_${asset.asset_id}.docx`);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  res.send(buffer);
});

router.delete('/bulk-delete', auth, (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ error: 'No IDs provided' });

  try {
    const assets = db.prepare(`SELECT asset_id, id FROM assets WHERE id IN (${ids.map(() => '?').join(',')})`).all(...ids);
    
    const deleteStmt = db.prepare("DELETE FROM assets WHERE id=?");
    const deleteSerials = db.prepare("DELETE FROM asset_serials WHERE asset_id=?");
    const deleteMedia = db.prepare("DELETE FROM asset_media WHERE asset_id=?");
    const deleteHistory = db.prepare("DELETE FROM asset_history WHERE asset_id=?");

    db.transaction(() => {
      for (const asset of assets) {
        logAction(db, req, 'BULK_DELETE_ASSET', 'assets', asset.id, { asset_id: asset.asset_id });
        deleteStmt.run(asset.id);
        deleteSerials.run(asset.id);
        deleteMedia.run(asset.id);
        deleteHistory.run(asset.id);

        const assetDir = path.join(process.cwd(), 'uploads', asset.asset_id);
        if (fs.existsSync(assetDir)) {
          fs.rmSync(assetDir, { recursive: true, force: true });
        }
      }
    })();

    res.json({ success: true, message: `${assets.length} assets purged` });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/import/preview', auth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  try {
    const XLSX = require('xlsx');
    const workbook = XLSX.readFile(req.file.path);
    const sheetName = workbook.SheetNames[0];
    const data = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
    
    // Cleanup temp file
    require('fs').unlinkSync(req.file.path);
    
    res.json({ success: true, data });
  } catch (e) {
    res.status(500).json({ error: 'Preview failed: ' + e.message });
  }
});

router.delete('/:id', auth, (req, res) => {
  const asset = db.prepare("SELECT asset_id FROM assets WHERE id=?").get(req.params.id);
  if (!asset) return res.status(404).json({ error: 'Asset not found' });

  try {
    // Log the action BEFORE deleting references
    logAction(db, req, 'DELETE_ASSET', 'assets', req.params.id, { asset_id: asset.asset_id });

    // Delete from DB
    db.prepare("DELETE FROM assets WHERE id=?").run(req.params.id);
    db.prepare("DELETE FROM asset_serials WHERE asset_id=?").run(req.params.id);
    db.prepare("DELETE FROM asset_media WHERE asset_id=?").run(req.params.id);
    db.prepare("DELETE FROM asset_history WHERE asset_id=?").run(req.params.id);

    // Delete local files
    const assetDir = path.join(process.cwd(), 'uploads', asset.asset_id);
    if (fs.existsSync(assetDir)) {
      fs.rmSync(assetDir, { recursive: true, force: true });
    }

    res.json({ success: true, message: 'Asset purged from system' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
