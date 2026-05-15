import React, { useState } from 'react';
import axios from 'axios';
import { X, FileUp, FileDown, Plus, Download, AlertCircle, CheckCircle2, Loader2, Info } from 'lucide-react';

export default function BulkOperationsModal({ onClose, onComplete }) {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [selectedIndices, setSelectedIndices] = useState([]);

  const handleExport = () => {
    window.open('/api/assets/export/excel', '_blank');
  };

  const downloadTemplate = () => {
    const headers = ["AssetName", "Brand", "Model", "SerialNumber", "Quantity", "IsConsumable", "Category", "SubCategory", "Location", "PurchaseDate", "WarrantyExpiry"];
    const csvContent = headers.join(",") + "\nExample Camera,Sony,A7III,S12345,1,0,Camera,Digital,Studio A,2024-01-01,2025-01-01";
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'inventory_template.csv';
    a.click();
  };

  const handleFileUpload = async (file) => {
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    
    setLoading(true);
    try {
      const res = await axios.post('/api/assets/import/preview', formData);
      setPreviewData(res.data.data);
      setSelectedIndices(res.data.data.map((_, i) => i)); // Default select all
    } catch (err) {
      alert(err.response?.data?.error || "Preview failed");
    }
    setLoading(false);
  };

  const confirmImport = async () => {
    const dataToImport = previewData.filter((_, i) => selectedIndices.includes(i));
    if (dataToImport.length === 0) return alert("Select at least one row");

    setLoading(true);
    try {
      const res = await axios.post('/api/assets/import/excel', { data: dataToImport });
      setResults(res.data);
      setPreviewData(null);
      if (res.data.imported > 0) onComplete();
    } catch (err) {
      alert(err.response?.data?.error || "Import failed");
    }
    setLoading(false);
  };

  const toggleAll = () => {
    if (selectedIndices.length === previewData.length) setSelectedIndices([]);
    else setSelectedIndices(previewData.map((_, i) => i));
  };

  const toggleOne = (idx) => {
    if (selectedIndices.includes(idx)) setSelectedIndices(selectedIndices.filter(i => i !== idx));
    else setSelectedIndices([...selectedIndices, idx]);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: 20 }}>
      <div className="glass-panel animate-scale-up" style={{ width: '100%', maxWidth: 600, overflow: 'hidden' }}>
        
        <div style={{ padding: '24px 32px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
           <h2 style={{ fontFamily: 'Rajdhani', fontSize: 24, margin: 0, display: 'flex', alignItems: 'center', gap: 12 }}>
              <FileUp color="var(--accent)" /> Bulk Inventory Operations
           </h2>
           <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}><X /></button>
        </div>

        <div style={{ padding: 32 }}>
           {!results ? (
            <div style={{ display: 'grid', gap: 32 }}>
              
              {!previewData ? (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    <button onClick={handleExport} className="glass-panel glass-card-hover" style={{ padding: 20, textAlign: 'left', border: '1px solid rgba(255,255,255,0.05)', cursor: 'pointer' }}>
                        <FileDown color="var(--accent)" style={{ marginBottom: 12 }} />
                        <div style={{ fontWeight: 'bold', fontSize: 15 }}>Export Database</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>Download all assets (Excel / Google Sheets .xlsx)</div>
                    </button>
                    <button onClick={downloadTemplate} className="glass-panel glass-card-hover" style={{ padding: 20, textAlign: 'left', border: '1px solid rgba(255,255,255,0.05)', cursor: 'pointer' }}>
                        <Download color="var(--accent-secondary)" style={{ marginBottom: 12 }} />
                        <div style={{ fontWeight: 'bold', fontSize: 15 }}>Get Template</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>CSV with correct headers</div>
                    </button>
                  </div>

                  <div 
                    onDragOver={e => { e.preventDefault(); setDragActive(true); }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={e => { e.preventDefault(); setDragActive(false); handleFileUpload(e.dataTransfer.files[0]); }}
                    style={{ 
                      height: 180, border: `2px dashed ${dragActive ? 'var(--accent)' : 'rgba(255,255,255,0.1)'}`,
                      borderRadius: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                      background: dragActive ? 'rgba(56, 189, 248, 0.05)' : 'rgba(255,255,255,0.01)',
                      transition: 'all 0.2s', cursor: 'pointer'
                    }}
                    onClick={() => document.getElementById('bulk-upload-input').click()}
                  >
                    <input type="file" id="bulk-upload-input" style={{ display: 'none' }} accept=".xlsx, .xls, .csv, .zip" onChange={e => handleFileUpload(e.target.files[0])} />
                    {loading ? (
                        <>
                          <Loader2 className="animate-spin" color="var(--accent)" size={32} />
                          <div style={{ marginTop: 16, color: 'var(--accent)', fontWeight: 600 }}>PARSING FILE...</div>
                        </>
                    ) : (
                        <>
                          <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                              <Plus color="var(--text-secondary)" />
                          </div>
                          <div style={{ fontWeight: 'bold' }}>Drop Inventory File to Preview</div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>Review items before they hit the database</div>
                        </>
                    )}
                  </div>
                </>
              ) : (
                <div className="animate-fade-in">
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <div style={{ fontSize: 14, fontWeight: 'bold' }}>Review {previewData.length} Items</div>
                      <button onClick={toggleAll} style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', fontSize: 12 }}>
                         {selectedIndices.length === previewData.length ? 'Unselect All' : 'Select All'}
                      </button>
                   </div>
                   <div style={{ maxHeight: 300, overflowY: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 12 }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                         <thead style={{ background: 'rgba(255,255,255,0.02)', position: 'sticky', top: 0 }}>
                            <tr>
                               <th style={{ padding: 12, textAlign: 'left', width: 40 }}></th>
                               <th style={{ padding: 12, textAlign: 'left' }}>Asset ID</th>
                               <th style={{ padding: 12, textAlign: 'left' }}>Asset Name</th>
                               <th style={{ padding: 12, textAlign: 'left' }}>Category</th>
                               <th style={{ padding: 12, textAlign: 'left' }}>SN</th>
                            </tr>
                         </thead>
                         <tbody>
                            {previewData.map((row, i) => {
                               const find = (keys) => {
                                  for (const k of keys) {
                                     const match = Object.keys(row).find(rk => rk.toLowerCase().replace(/[^a-z0-9]/g,'') === k.toLowerCase().replace(/[^a-z0-9]/g,''));
                                     if (match) return row[match];
                                  }
                                  return '-';
                               };
                               return (
                                  <tr key={i} style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                                     <td style={{ padding: 12 }}><input type="checkbox" checked={selectedIndices.includes(i)} onChange={() => toggleOne(i)} /></td>
                                     <td style={{ padding: 12 }}><code style={{ color: 'var(--accent)' }}>{find(['AssetID', 'ID', 'Asset ID'])}</code></td>
                                     <td style={{ padding: 12 }}>{find(['AssetName', 'Name', 'Item', 'Asset Name'])}</td>
                                     <td style={{ padding: 12, color: 'var(--text-secondary)' }}>{find(['Category', 'CategoryName'])}</td>
                                     <td style={{ padding: 12, color: 'var(--text-secondary)' }}>{find(['SerialNumber', 'Serial', 'SN'])}</td>
                                  </tr>
                               );
                            })}
                         </tbody>
                      </table>
                   </div>
                   <div style={{ display: 'flex', gap: 16, marginTop: 24 }}>
                      <button onClick={() => setPreviewData(null)} style={{ flex: 1, padding: 12, background: 'rgba(255,255,255,0.05)', border: 'none', color: 'white', borderRadius: 8, cursor: 'pointer' }}>Cancel</button>
                      <button onClick={confirmImport} className="primary-btn" style={{ flex: 2 }} disabled={loading}>
                         {loading ? <Loader2 className="animate-spin" /> : `Import ${selectedIndices.length} Selected`}
                      </button>
                   </div>
                </div>
              )}

              {!previewData && (
                <div style={{ background: 'rgba(56, 189, 248, 0.05)', padding: 16, borderRadius: 12, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <Info size={18} color="var(--accent)" style={{ marginTop: 2 }} />
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      <strong>Pro Tip:</strong> You can now use Category and Location <strong>Names</strong> in your file. The system will automatically map them or create them if they don't exist.
                  </div>
                </div>
              )}

            </div>
          ) : (
            <div className="animate-fade-in">
               <div style={{ textAlign: 'center', marginBottom: 32 }}>
                  <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(52, 211, 153, 0.1)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                     <CheckCircle2 color="var(--success)" size={32} />
                  </div>
                  <h3 style={{ margin: 0, fontSize: 24 }}>Ingestion Complete</h3>
                  <div style={{ color: 'var(--text-secondary)', marginTop: 8 }}>Processed {results.total} records</div>
               </div>

               <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 32 }}>
                  <div className="glass-panel" style={{ padding: 20, textAlign: 'center' }}>
                     <div style={{ fontSize: 24, fontWeight: 'bold', color: 'var(--success)' }}>{results.imported}</div>
                     <div style={{ fontSize: 11, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Imported Successfully</div>
                  </div>
                  <div className="glass-panel" style={{ padding: 20, textAlign: 'center' }}>
                     <div style={{ fontSize: 24, fontWeight: 'bold', color: results.errors.length > 0 ? 'var(--danger)' : 'var(--text-secondary)' }}>{results.errors.length}</div>
                     <div style={{ fontSize: 11, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Rows Skipped</div>
                  </div>
               </div>

               {results.errors.length > 0 && (
                  <div style={{ maxHeight: 200, overflowY: 'auto', background: 'rgba(0,0,0,0.2)', borderRadius: 12, padding: 16 }}>
                     {results.errors.map((err, i) => (
                        <div key={i} style={{ fontSize: 13, display: 'flex', gap: 12, marginBottom: 8, paddingBottom: 8, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                           <AlertCircle size={14} color="var(--danger)" style={{ marginTop: 2 }} />
                           <div>
                              <span style={{ fontWeight: 'bold' }}>Row {err.row}:</span> {err.error}
                              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Item: {err.name}</div>
                           </div>
                        </div>
                     ))}
                  </div>
               )}

               <button onClick={() => setResults(null)} className="primary-btn" style={{ width: '100%', marginTop: 32 }}>Batch New Import</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
