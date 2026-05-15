import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { X, Calendar, MapPin, User, Tag, Hash, Package, Image as ImageIcon, FileText, History, ExternalLink, QrCode, Trash2 } from 'lucide-react';
import QRGenerator from './QRGenerator';
import AddAssetModal from './AddAssetModal';

export default function AssetDetailsModal({ assetId, onClose }) {
  const [asset, setAsset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('specs');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    fetchDetails();
  }, [assetId]);

  const fetchDetails = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`/api/assets/${assetId}`);
      setAsset(res.data);
    } catch {}
    setLoading(false);
  };

  if (loading) return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
       <div style={{ color: 'var(--accent)' }}>Decoding data...</div>
    </div>
  );

  if (!asset) return null;

  if (isEditing) {
    return <AddAssetModal initialData={asset} onClose={() => setIsEditing(false)} onSaved={() => { setIsEditing(false); fetchDetails(); }} />;
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
      <div className="glass-panel animate-slide-up" style={{ width: '100%', maxWidth: 900, height: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        
        {/* Header */}
        <div style={{ padding: '24px 32px', borderBottom: '1px solid var(--border-subtle)', background: 'rgba(255,255,255,0.02)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
               <code style={{ background: 'rgba(56,189,248,0.1)', color: 'var(--accent)', padding: '4px 8px', borderRadius: 6, fontSize: 13, fontWeight: 'bold' }}>{asset.asset_id}</code>
               <span style={{ padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 'bold', textTransform: 'uppercase', background: asset.status === 'available' ? 'rgba(52, 211, 153, 0.2)' : 'rgba(248, 113, 113, 0.2)', color: asset.status === 'available' ? 'var(--success)' : 'var(--danger)' }}>
                  {asset.status}
               </span>
            </div>
            <h1 style={{ fontFamily: 'Rajdhani', fontSize: 32, margin: 0 }}>{asset.name}</h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>{asset.manufacturer} {asset.model}</p>
          </div>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', padding: 8, borderRadius: 8, color: 'white', cursor: 'pointer' }}><X /></button>
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: 'flex', gap: 24, padding: '0 32px', borderBottom: '1px solid var(--border-subtle)' }}>
  <button onClick={() => setActiveTab('specs')} style={{ padding: '16px 0', background: 'none', border: 'none', borderBottom: `2px solid ${activeTab === 'specs' ? 'var(--accent)' : 'transparent'}`, color: activeTab === 'specs' ? 'var(--accent)' : 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600 }}>Specifications</button>
  <button onClick={() => setActiveTab('inventory')} style={{ padding: '16px 0', background: 'none', border: 'none', borderBottom: `2px solid ${activeTab === 'inventory' ? 'var(--accent)' : 'transparent'}`, color: activeTab === 'inventory' ? 'var(--accent)' : 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600 }}>Tracking & Serials</button>
  <button onClick={() => setActiveTab('media')} style={{ padding: '16px 0', background: 'none', border: 'none', borderBottom: `2px solid ${activeTab === 'media' ? 'var(--accent)' : 'transparent'}`, color: activeTab === 'media' ? 'var(--accent)' : 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600 }}>Media & Files ({asset.media?.length || 0})</button>
  <button onClick={() => setActiveTab('history')} style={{ padding: '16px 0', background: 'none', border: 'none', borderBottom: `2px solid ${activeTab === 'history' ? 'var(--accent)' : 'transparent'}`, color: activeTab === 'history' ? 'var(--accent)' : 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600 }}>Audit History</button>
        </div>

        {/* Content Area */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 32 }}>
          
          {activeTab === 'specs' && (
            <div className="animate-fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 32 }}>
              <div>
                <section style={{ marginBottom: 32 }}>
                  <h3 style={{ fontSize: 13, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 16 }}>Deployment Details</h3>
                  <div style={{ display: 'grid', gap: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><MapPin size={16} /></div>
                      <div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Current Location</div>
                        <div style={{ fontSize: 14 }}>{asset.location_name || 'In Transit / Storage'}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><User size={16} /></div>
                      <div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Assigned To</div>
                        <div style={{ fontSize: 14 }}>{asset.assigned_to_employee_name || 'Warehouse Stock'}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Calendar size={16} /></div>
                      <div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Date of Purchase</div>
                        <div style={{ fontSize: 14 }}>{asset.purchase_date ? new Date(asset.purchase_date).toLocaleDateString() : 'N/A'}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Calendar size={16} /></div>
                      <div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Warranty Expiry</div>
                        <div style={{ fontSize: 14, color: asset.warranty_expiry && new Date(asset.warranty_expiry) < new Date() ? 'var(--danger)' : 'inherit' }}>
                           {asset.warranty_expiry ? new Date(asset.warranty_expiry).toLocaleDateString() : 'N/A'}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><User size={16} /></div>
                      <div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Asset Logged By</div>
                        <div style={{ fontSize: 14 }}>{asset.created_by_name || 'System Auto-Import'}</div>
                      </div>
                    </div>
                  </div>
                </section>
                
                <section>
                   <h3 style={{ fontSize: 13, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 16 }}>Identity</h3>
                   <div style={{ display: 'grid', gap: 16 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Hash size={16} /></div>
                        <div>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Serial Number (Primary)</div>
                          <div style={{ fontSize: 14 }}>{asset.serial_number || 'N/A'}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Tag size={16} /></div>
                        <div>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Category</div>
                          <div style={{ fontSize: 14 }}>{asset.category_name || 'General Equipment'}</div>
                        </div>
                      </div>
                      {asset.sub_category_name && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Tag size={16} /></div>
                          <div>
                            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Sub-Category</div>
                            <div style={{ fontSize: 14 }}>{asset.sub_category_name}</div>
                          </div>
                        </div>
                      )}
                   </div>
                </section>
              </div>

              <div className="glass-panel" style={{ padding: 24, background: 'rgba(0,0,0,0.2)' }}>
                <h3 style={{ fontSize: 13, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}><QrCode size={16} /> Asset Identification</h3>
                <div style={{ display: 'flex', justifyContent: 'center', background: 'white', padding: 16, borderRadius: 12, marginBottom: 16 }}>
                   <QRGenerator value={asset.asset_id} size={150} />
                </div>
                <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-secondary)' }}>
                  Scan to check out or view details on mobile
                </div>
              </div>
            </div>
          )}

          {activeTab === 'inventory' && (
            <div className="animate-fade-in">
              <div style={{ display: 'flex', gap: 24, marginBottom: 32 }}>
                <div className="glass-panel" style={{ flex: 1, padding: 24 }}>
                   <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>Tracking Mode</div>
                   <div style={{ fontSize: 18, fontWeight: 'bold' }}>{asset.is_consumable ? 'Consumable / Bulk' : 'Individual Unit'}</div>
                </div>
                <div className="glass-panel" style={{ flex: 1, padding: 24 }}>
                   <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>Current Inventory</div>
                   <div style={{ fontSize: 18, fontWeight: 'bold', color: 'var(--accent)' }}>{asset.quantity} Units</div>
                </div>
              </div>

              {asset.serials?.length > 0 && (
                <section>
                  <h3 style={{ fontSize: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}><Hash size={18} /> Linked Serial Numbers</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
                    {asset.serials.map(s => (
                      <div key={s.id} className="glass-panel" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                         <span style={{ fontSize: 13, fontFamily: 'monospace' }}>{s.serial_number}</span>
                         <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, background: 'rgba(52, 211, 153, 0.1)', color: 'var(--success)' }}>{s.status}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {activeTab === 'media' && (
            <div className="animate-fade-in">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 20 }}>
                {asset.media?.map(m => (
                  <div key={m.id} className="glass-panel" style={{ overflow: 'hidden' }}>
                    <div style={{ height: 160, background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {m.type === 'image' ? (
                        <img src={m.url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <FileText size={48} color="var(--text-secondary)" />
                      )}
                    </div>
                    <div style={{ padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{m.type?.toUpperCase()}</span>
                      <a href={m.url} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}><ExternalLink size={16} /></a>
                    </div>
                  </div>
                ))}
                {(!asset.media || asset.media.length === 0) && (
                  <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 60, color: 'var(--text-secondary)' }}>
                     <ImageIcon size={48} style={{ opacity: 0.2, marginBottom: 16 }} />
                     <p>No media evidence attached to this asset</p>
                  </div>
                )}
              </div>
              
              {asset.invoice_url && (
                 <div className="glass-panel" style={{ marginTop: 32, padding: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                       <FileText color="var(--accent)" />
                       <div>
                          <div style={{ fontWeight: 'bold', fontSize: 14 }}>Primary Invoice / PO</div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Attached during creation</div>
                       </div>
                    </div>
                    <a href={asset.invoice_url} target="_blank" rel="noreferrer" className="primary-btn" style={{ fontSize: 13 }}>View Document</a>
                 </div>
              )}
              {asset.warranty_url && (
                 <div className="glass-panel" style={{ marginTop: 16, padding: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                       <FileText color="var(--success)" />
                       <div>
                          <div style={{ fontWeight: 'bold', fontSize: 14 }}>Warranty Document</div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Attached during creation</div>
                       </div>
                    </div>
                    <a href={asset.warranty_url} target="_blank" rel="noreferrer" className="primary-btn" style={{ fontSize: 13, background: 'var(--success)' }}>View Document</a>
                 </div>
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="animate-fade-in">
               <div style={{ borderLeft: '2px solid var(--border-subtle)', marginLeft: 16, paddingLeft: 32, position: 'relative' }}>
                  {asset.history?.map((h, i) => (
                    <div key={h.id} style={{ marginBottom: 32, position: 'relative' }}>
                       <div style={{ position: 'absolute', left: -41, top: 0, width: 16, height: 16, borderRadius: '50%', background: i === 0 ? 'var(--accent)' : 'var(--bg-primary)', border: `2px solid ${i === 0 ? 'var(--accent)' : 'var(--border-subtle)'}`, zIndex: 1 }}></div>
                       <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                          <span style={{ fontWeight: 'bold', fontSize: 14, color: i === 0 ? 'var(--accent)' : 'inherit' }}>{h.action}</span>
                          <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{new Date(h.created_at).toLocaleString()}</span>
                       </div>
                       <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>by {h.changed_by_name}</div>
                       {h.notes && <div style={{ fontSize: 12, marginTop: 8, padding: '8px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: 6 }}>{h.notes}</div>}
                    </div>
                  ))}
               </div>
            </div>
          )}
        </div>
        
        {/* Footer Actions */}
        <div style={{ padding: 24, borderTop: '1px solid var(--border-subtle)', background: 'rgba(255,255,255,0.02)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
           <button onClick={() => window.open(`/api/assets/${asset.id}/export/docx`, '_blank')} className="glass-panel glass-card-hover" style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', border: '1px solid rgba(255,255,255,0.1)' }}>
              <FileText size={18} color="var(--accent)" /> Download DOCX Report
           </button>
           <div style={{ display: 'flex', gap: 16 }}>
             <button onClick={onClose} style={{ padding: '10px 24px', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600 }}>Close Explorer</button>
             <button 
                onClick={async () => {
                   if (window.confirm("WARNING: Are you sure you want to PERMANENTLY delete this asset and all associated files? This cannot be undone.")) {
                      try {
                         await axios.delete(`/api/assets/${asset.id}`);
                         onClose();
                      } catch (e) { alert("Failed to delete asset: " + e.message); }
                   }
                }}
                style={{ padding: '10px 24px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--danger)', color: 'var(--danger)', borderRadius: 8, cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Trash2 size={16} /> Delete Asset
             </button>
             <button onClick={() => setIsEditing(true)} style={{ padding: '10px 24px', background: 'var(--bg-secondary)', border: '1px solid var(--border-subtle)', color: 'white', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>Edit Asset</button>
             <button className="primary-btn" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                Check Out Asset
             </button>
           </div>
        </div>
      </div>
    </div>
  );
}
