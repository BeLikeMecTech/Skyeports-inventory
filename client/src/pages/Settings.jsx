import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { Settings as SettingsIcon, Building, Bell, Shield, Database, Save, AlertTriangle, Key, Trash2, RefreshCw, Globe, CheckCircle2 } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

export default function Settings() {
  const { user } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('general');
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  // Password reset state
  const [passForm, setPassForm] = useState({ current: '', new: '', confirm: '' });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/settings');
      setSettings(res.data);
    } catch {}
    setLoading(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.post('/api/settings', settings);
      setMessage({ type: 'success', text: 'Global settings updated successfully' });
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Save failed' });
    }
    setSaving(false);
  };

  const handlePassChange = async (e) => {
    e.preventDefault();
    if (passForm.new !== passForm.confirm) return setMessage({ type: 'error', text: 'New passwords do not match' });
    setSaving(true);
    try {
      await axios.post('/api/settings/change-password', { currentPassword: passForm.current, newPassword: passForm.new });
      setMessage({ type: 'success', text: 'Password updated successfully' });
      setPassForm({ current: '', new: '', confirm: '' });
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Update failed' });
    }
    setSaving(false);
  };

  const handleSystemReset = async () => {
     const confirmText = prompt('CRITICAL: This will delete ALL assets, history, and employee records. Type "RESET-ALL-DATA" to confirm:');
     if (!confirmText) return;
     try {
       await axios.post('/api/settings/system-reset', { confirmText });
       alert('System has been reset to defaults.');
       window.location.reload();
     } catch(err) {
       alert(err.response?.data?.error || 'Reset failed');
     }
  };

  if (loading) return <div style={{ padding: 40, color: 'var(--accent)' }}>Loading configuration...</div>;

  const tabs = [
    { id: 'general', label: 'Organization', icon: Building },
    { id: 'notifications', label: 'Alerts', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'system', label: 'System', icon: Database },
  ];

  return (
    <div className="animate-fade-in" style={{ maxWidth: 1000, margin: '0 auto', paddingBottom: 60 }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
         <h1 style={{ fontFamily: 'Rajdhani', fontSize: 32, margin: 0, display: 'flex', alignItems: 'center', gap: 16 }}>
            <SettingsIcon color="var(--accent)" size={28} /> Configuration Hub
         </h1>
         {message && (
            <div className="animate-scale-up" style={{ 
               padding: '8px 16px', borderRadius: 8, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8,
               background: message.type === 'success' ? 'rgba(52, 211, 153, 0.1)' : 'rgba(248, 113, 113, 0.1)',
               color: message.type === 'success' ? 'var(--success)' : 'var(--danger)',
               border: `1px solid ${message.type === 'success' ? 'rgba(52, 211, 153, 0.2)' : 'rgba(248, 113, 113, 0.2)'}`
            }}>
               {message.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
               {message.text}
            </div>
         )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 32 }}>
        
        {/* Sidebar Tabs */}
        <div className="glass-panel" style={{ padding: 12, height: 'fit-content' }}>
           {tabs.map(tab => (
              <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={activeTab === tab.id ? 'menu-item active' : 'menu-item'}
                style={{ width: '100%', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 8 }}
              >
                <tab.icon size={18} /> {tab.label}
              </button>
           ))}
        </div>

        {/* Content Area */}
        <div className="glass-panel" style={{ padding: 32 }}>
          {activeTab === 'general' && (
            <form onSubmit={handleSave} className="animate-fade-in">
              <h3 style={{ margin: '0 0 24px 0', fontSize: 20 }}>Organizational Branding</h3>
              <div style={{ display: 'grid', gap: 20 }}>
                 <div className="form-group">
                    <label style={{ display: 'block', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 8, fontWeight: 600 }}>COMPANY NAME</label>
                    <input className="glass-input" value={settings.company_name} onChange={e => setSettings({...settings, company_name: e.target.value})} maxLength={50} />
                    <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>This appears in reports and the sidebar title.</p>
                 </div>
                 <div className="form-group">
                    <label style={{ display: 'block', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 8, fontWeight: 600 }}>PREFERRED CURRENCY (CODE)</label>
                    <div style={{ display: 'flex', gap: 12 }}>
                       <input className="glass-input" style={{ width: 100 }} value={settings.currency} onChange={e => setSettings({...settings, currency: e.target.value.toUpperCase()})} maxLength={3} />
                       <div style={{ flex: 1, padding: '12px 16px', background: 'rgba(255,255,255,0.03)', borderRadius: 12, fontSize: 13, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Globe size={14} /> Currency symbols are auto-mapped from code.
                       </div>
                    </div>
                 </div>
              </div>
              <button disabled={saving} className="primary-btn" style={{ marginTop: 32, display: 'flex', alignItems: 'center', gap: 10 }}>
                 <Save size={18} /> {saving ? 'Applying...' : 'Save Configuration'}
              </button>
            </form>
          )}

          {activeTab === 'notifications' && (
            <form onSubmit={handleSave} className="animate-fade-in">
              <h3 style={{ margin: '0 0 24px 0', fontSize: 20 }}>Asset Alerts & Thresholds</h3>
              <div style={{ display: 'grid', gap: 24 }}>
                 <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                       <label style={{ fontSize: 13, fontWeight: 600 }}>Low Stock Threshold (Consumables)</label>
                       <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--accent)' }}>{settings.low_stock_threshold}</span>
                    </div>
                    <input type="range" min="1" max="50" className="glass-input" style={{ padding: 0, height: 8 }} value={settings.low_stock_threshold} onChange={e => setSettings({...settings, low_stock_threshold: e.target.value})} />
                    <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 8 }}>Triggers a warning on dashboard when quantity falls below this value.</p>
                 </div>
                 <div className="form-group" style={{ padding: 20, background: 'rgba(255,255,255,0.02)', borderRadius: 16 }}>
                    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 12 }}>Maintenance Reminder</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                       <span>Notify me</span>
                       <input className="glass-input" style={{ width: 80, textAlign: 'center' }} value={settings.maintenance_reminder_days} onChange={e => setSettings({...settings, maintenance_reminder_days: e.target.value})} />
                       <span>days before scheduled service.</span>
                    </div>
                 </div>
              </div>
              <button disabled={saving} className="primary-btn" style={{ marginTop: 32, display: 'flex', alignItems: 'center', gap: 10 }}>
                 <Save size={18} /> {saving ? 'Applying...' : 'Save Configuration'}
              </button>
            </form>
          )}

          {activeTab === 'security' && (
            <div className="animate-fade-in">
               <div style={{ marginBottom: 40, padding: 32, background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.05) 0%, transparent 100%)', borderRadius: 20, border: '1px solid rgba(168, 85, 247, 0.1)' }}>
                  <h3 style={{ margin: '0 0 16px 0', fontSize: 18, display: 'flex', alignItems: 'center', gap: 12 }}><Key size={20} color="var(--accent-secondary)" /> Change My Password</h3>
                  <form onSubmit={handlePassChange}>
                     <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                        <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                           <input type="password" placeholder="Current Password" className="glass-input" value={passForm.current} onChange={e => setPassForm({...passForm, current: e.target.value})} autoComplete="current-password" />
                        </div>
                        <input type="password" placeholder="New Password" className="glass-input" value={passForm.new} onChange={e => setPassForm({...passForm, new: e.target.value})} autoComplete="new-password" />
                        <input type="password" placeholder="Confirm New Password" className="glass-input" value={passForm.confirm} onChange={e => setPassForm({...passForm, confirm: e.target.value})} autoComplete="new-password" />
                     </div>
                     <button disabled={saving} className="primary-btn" style={{ marginTop: 20, background: 'var(--accent-secondary)' }}>
                        Update Personal Credentials
                     </button>
                  </form>
               </div>

               {user.role === 'admin' && (
                 <div className="glass-panel" style={{ padding: 24, border: '1px solid rgba(255,255,255,0.05)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                       <div>
                          <div style={{ fontWeight: 600 }}>Public Registration</div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Allow anyone with the URL to create an account.</div>
                       </div>
                       <button 
                          onClick={() => setSettings({...settings, allow_public_registration: settings.allow_public_registration === '1' ? '0' : '1'})}
                          style={{ 
                             width: 48, height: 24, borderRadius: 12, border: 'none', cursor: 'pointer', position: 'relative',
                             background: settings.allow_public_registration === '1' ? 'var(--success)' : 'rgba(255,255,255,0.1)',
                             transition: 'all 0.3s'
                          }}
                       >
                          <div style={{ 
                             position: 'absolute', top: 2, left: settings.allow_public_registration === '1' ? 26 : 2,
                             width: 20, height: 20, borderRadius: '50%', background: 'white', transition: 'all 0.3s'
                          }}></div>
                       </button>
                    </div>
                    {settings.allow_public_registration === '1' && (
                      <div style={{ marginTop: 16, padding: '12px 16px', background: 'rgba(240, 68, 68, 0.05)', borderRadius: 8, fontSize: 11, color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: 8 }}>
                         <AlertTriangle size={14} /> WARNING: Enabling this allows unauthenticated users to create accounts.
                      </div>
                    )}
                 </div>
               )}
            </div>
          )}

          {activeTab === 'system' && (
            <div className="animate-fade-in" style={{ display: 'grid', gap: 24 }}>
               <div className="glass-panel" style={{ padding: 32 }}>
                  <h3 style={{ margin: '0 0 8px 0', fontSize: 18 }}>Maintenance & Utilities</h3>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 24 }}>Advanced management functions for the system administrator.</p>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
                     <button onClick={() => window.open('/api/assets/export/excel')} className="glass-panel glass-card-hover" style={{ padding: 20, border: '1px solid rgba(255,255,255,0.05)', textAlign: 'left', cursor: 'pointer' }}>
                        <RefreshCw size={20} color="var(--accent)" style={{ marginBottom: 12 }} />
                        <div style={{ fontWeight: 600, fontSize: 14 }}>Full Backup</div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Export entire database to Excel</div>
                     </button>
                     
                     <div className="glass-panel" style={{ padding: 20, border: '1px solid rgba(255,255,255,0.05)' }}>
                        <Database size={20} color="var(--success)" style={{ marginBottom: 12 }} />
                        <div style={{ fontWeight: 600, fontSize: 14 }}>Database Local</div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Status: Active / Healthy</div>
                     </div>
                  </div>
               </div>

               {user.role === 'admin' && (
                  <div style={{ padding: 32, borderRadius: 20, border: '1px solid rgba(248, 113, 113, 0.2)', background: 'rgba(248, 113, 113, 0.02)' }}>
                     <h3 style={{ margin: '0 0 8px 0', fontSize: 18, color: 'var(--danger)' }}>Zone of Destruction</h3>
                     <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 24 }}>Actions here are permanent and cannot be undone.</p>
                     
                     <button onClick={handleSystemReset} className="glass-panel" style={{ padding: '12px 24px', background: 'rgba(248, 113, 113, 0.1)', border: '1px solid rgba(248, 113, 113, 0.2)', color: 'var(--danger)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700 }}>
                        <Trash2 size={18} /> RESET INVENTORY DATABASE
                     </button>
                  </div>
               )}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
