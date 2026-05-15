import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, Filter, Plus, MoreVertical, MapPin, QrCode, Zap, Trash2, X } from 'lucide-react';
import AddAssetModal from '../components/AddAssetModal';
import AssetDetailsModal from '../components/AssetDetailsModal';
import BulkOperationsModal from '../components/BulkOperationsModal';

export default function Assets() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showBulk, setShowBulk] = useState(false);
  const [selectedAssetId, setSelectedAssetId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);

  useEffect(() => {
    fetchAssets();
  }, [searchTerm, statusFilter]);

  const fetchAssets = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (searchTerm) qs.append('search', searchTerm);
      if (statusFilter) qs.append('status', statusFilter);
      const res = await axios.get('/api/assets?' + qs.toString());
      setAssets(res.data.assets || []);
      setSelectedIds([]); // Clear selection on refresh
    } catch (err) {
       setAssets([]);
    }
    setLoading(false);
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete ${selectedIds.length} assets and all their associated files?`)) return;
    try {
      await axios.delete('/api/assets/bulk-delete', { data: { ids: selectedIds } });
      fetchAssets();
    } catch (e) { alert("Bulk delete failed"); }
  };

  const toggleAll = () => {
    if (selectedIds.length === assets.length) setSelectedIds([]);
    else setSelectedIds(assets.map(a => a.id));
  };

  const toggleOne = (id) => {
    if (selectedIds.includes(id)) setSelectedIds(selectedIds.filter(x => x !== id));
    else setSelectedIds([...selectedIds, id]);
  };

  return (
    <div className="animate-fade-in" style={{ paddingBottom: 60 }}>
      {/* Header & Actions */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, gap: 16 }}>
        <h1 style={{ fontFamily: 'Rajdhani', fontSize: 28, margin: 0 }}>Inventory Hub</h1>
        
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button className="glass-panel" onClick={() => setShowBulk(true)} style={{ padding: '8px 20px', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', border: '1px solid var(--border-subtle)', background: 'var(--bg-secondary)', color: 'var(--accent)' }}>
            <Zap size={16} fill="currentColor" /> <span className="desktop-only">Bulk Operations</span>
          </button>
          <button className="primary-btn" onClick={() => setShowAdd(true)} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Plus size={18} /> New Asset
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="glass-panel" style={{ padding: 16, marginBottom: 24, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 200, position: 'relative' }}>
          <Search size={18} color="var(--text-secondary)" style={{ position: 'absolute', left: 12, top: 12 }} />
          <input className="glass-input" placeholder="Search by name, generic, or serial..." style={{ paddingLeft: 40 }} value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
        </div>
        <select className="glass-input" style={{ width: 'auto', minWidth: 150 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="available">Available</option>
          <option value="in-use">In Use</option>
          <option value="maintenance">Maintenance</option>
          <option value="retired">Retired</option>
          <option value="lost">Lost</option>
        </select>
        <button className="glass-panel" style={{ padding: '0 16px', border: '1px solid var(--border-subtle)', background: 'var(--bg-secondary)', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Filter size={16} /> Filters
        </button>
      </div>

      {/* Asset List */}
      <div className="glass-panel" style={{ overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--accent)' }}>Fetching Database...</div>
        ) : (
          <div>
            {/* Desktop Table View */}
            <div className="desktop-only" style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr>
                    <th style={{ padding: '16px', borderBottom: '1px solid var(--border-subtle)' }}>
                       <input type="checkbox" checked={assets.length > 0 && selectedIds.length === assets.length} onChange={toggleAll} />
                    </th>
                    <th style={{ padding: '16px', color: 'var(--text-secondary)', fontSize: 13, borderBottom: '1px solid var(--border-subtle)' }}>Asset ID</th>
                    <th style={{ padding: '16px', color: 'var(--text-secondary)', fontSize: 13, borderBottom: '1px solid var(--border-subtle)' }}>Details (Brand/Model)</th>
                    <th style={{ padding: '16px', color: 'var(--text-secondary)', fontSize: 13, borderBottom: '1px solid var(--border-subtle)' }}>Location</th>
                    <th style={{ padding: '16px', color: 'var(--text-secondary)', fontSize: 13, borderBottom: '1px solid var(--border-subtle)' }}>Status</th>
                    <th style={{ padding: '16px', color: 'var(--text-secondary)', fontSize: 13, borderBottom: '1px solid var(--border-subtle)' }}>Availability</th>
                    <th style={{ padding: '16px', color: 'var(--text-secondary)', fontSize: 13, borderBottom: '1px solid var(--border-subtle)' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {assets && assets.map(a => (
                    <tr key={a.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)', background: selectedIds.includes(a.id) ? 'rgba(56,189,248,0.05)' : 'transparent' }}>
                      <td style={{ padding: '16px' }}>
                         <input type="checkbox" checked={selectedIds.includes(a.id)} onChange={() => toggleOne(a.id)} />
                      </td>
                      <td style={{ padding: '16px' }} onClick={() => setSelectedAssetId(a.id)}><code style={{ color: 'var(--accent)', background: 'rgba(56,189,248,0.1)', padding: '4px 8px', borderRadius: 4 }}>{a.asset_id}</code></td>
                      <td style={{ padding: '16px' }} onClick={() => setSelectedAssetId(a.id)}>
                        <strong style={{ display: 'block', fontSize: 15 }}>{a.name}</strong>
                        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{a.manufacturer} {a.model} {a.serial_number ? `| SN: ${a.serial_number}` : ''}</span>
                      </td>
                      <td style={{ padding: '16px', color: 'var(--text-secondary)' }} onClick={() => setSelectedAssetId(a.id)}>{a.location_name || '-'}</td>
                      <td style={{ padding: '16px' }} onClick={() => setSelectedAssetId(a.id)}>
                        <span style={{ 
                          padding: '4px 8px', borderRadius: 6, fontSize: 11, fontWeight: 'bold', textTransform: 'uppercase',
                          background: a.status === 'available' ? 'rgba(52, 211, 153, 0.2)' : 'rgba(248, 113, 113, 0.2)',
                          color: a.status === 'available' ? 'var(--success)' : 'var(--danger)'
                        }}>
                          {a.status}
                        </span>
                      </td>
                      <td style={{ padding: '16px' }} onClick={() => setSelectedAssetId(a.id)}>
                        {a.is_consumable ? <span style={{ color: 'var(--accent-secondary)', fontWeight: 'bold' }}>{a.quantity} in stock</span> : '1 unit'}
                      </td>
                      <td style={{ padding: '16px', textAlign: 'right' }}>
                         <button onClick={() => setSelectedAssetId(a.id)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}><MoreVertical size={18} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className="mobile-only" style={{ display: 'flex', flexDirection: 'column' }}>
              {assets && assets.map(a => (
                <div key={a.id} style={{ padding: 16, borderBottom: '1px solid var(--border-subtle)', position: 'relative', background: selectedIds.includes(a.id) ? 'rgba(56,189,248,0.05)' : 'transparent' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                       <input type="checkbox" checked={selectedIds.includes(a.id)} onChange={() => toggleOne(a.id)} style={{ width: 18, height: 18 }} />
                       <code style={{ fontSize: 11, color: 'var(--accent)', background: 'rgba(56,189,248,0.1)', padding: '2px 6px', borderRadius: 4 }} onClick={() => setSelectedAssetId(a.id)}>{a.asset_id}</code>
                    </div>
                    <span style={{ 
                      padding: '2px 6px', borderRadius: 4, fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase',
                      background: a.status === 'available' ? 'rgba(52, 211, 153, 0.2)' : 'rgba(248, 113, 113, 0.2)',
                      color: a.status === 'available' ? 'var(--success)' : 'var(--danger)'
                    }} onClick={() => setSelectedAssetId(a.id)}>
                      {a.status}
                    </span>
                  </div>
                  <div onClick={() => setSelectedAssetId(a.id)}>
                    <strong style={{ display: 'block', fontSize: 16, marginBottom: 4 }}>{a.name}</strong>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 }}>
                      {a.manufacturer} {a.model} {a.serial_number ? `| SN: ${a.serial_number}` : ''}
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} onClick={() => setSelectedAssetId(a.id)}>
                    <div style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-secondary)' }}>
                      <MapPin size={12} /> {a.location_name || 'Unassigned'}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 'bold', color: a.is_consumable ? 'var(--accent-secondary)' : 'auto' }}>
                      {a.is_consumable ? `${a.quantity} in stock` : 'Single'}
                    </div>
                  </div>
                  <button onClick={() => setSelectedAssetId(a.id)} style={{ position: 'absolute', right: 16, top: 44, background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-subtle)', borderRadius: 8, padding: 8, color: 'var(--text-secondary)' }}>
                    <QrCode size={18} />
                  </button>
                </div>
              ))}
            </div>

            {(!assets || assets.length === 0) && (
              <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>No assets match your search.</div>
            )}
          </div>
        )}
      </div>

      {showAdd && <AddAssetModal onClose={() => setShowAdd(false)} onSaved={fetchAssets} />}
      {selectedAssetId && <AssetDetailsModal assetId={selectedAssetId} onClose={() => setSelectedAssetId(null)} />}
      {showBulk && <BulkOperationsModal onClose={() => setShowBulk(false)} onComplete={fetchAssets} />}

      {/* Floating Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="animate-slide-up" style={{ position: 'fixed', bottom: 32, left: '50%', transform: 'translateX(-50%)', zIndex: 900, width: 'calc(100% - 40px)', maxWidth: 600 }}>
           <div className="glass-panel" style={{ padding: '12px 24px', background: 'var(--bg-secondary)', border: '1px solid var(--accent)', boxShadow: '0 20px 40px rgba(0,0,0,0.4)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderRadius: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                 <button onClick={() => setSelectedIds([])} style={{ background: 'rgba(255,255,255,0.05)', border: 'none', borderRadius: '50%', padding: 4, color: 'white', cursor: 'pointer' }}><X size={16} /></button>
                 <span style={{ fontWeight: 'bold' }}>{selectedIds.length} Assets Selected</span>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                 <button onClick={() => setSelectedIds([])} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 13 }}>Cancel</button>
                 <button onClick={handleBulkDelete} style={{ background: 'var(--danger)', border: 'none', color: 'white', padding: '8px 16px', borderRadius: 8, cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Trash2 size={16} /> Delete Permanently
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
