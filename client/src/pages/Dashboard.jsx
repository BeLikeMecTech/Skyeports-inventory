import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { Package, Users, Wrench, AlertTriangle, ArrowRightLeft, Clock, MapPin, Database, TrendingUp, Shield, Activity, Zap } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useContext(AuthContext);
  const [stats, setStats] = useState(null);
  const [greeting, setGreeting] = useState('');

  useEffect(() => {
    fetchStats();
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good Morning');
    else if (hour < 18) setGreeting('Good Afternoon');
    else setGreeting('Good Evening');
  }, []);

  const fetchStats = async () => {
    try {
      const res = await axios.get('/api/dashboard');
      setStats(res.data);
    } catch {}
  };

  if (!stats) return (
    <div style={{ height: '80vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
       <div className="pulse-glow" style={{ width: 60, height: 60, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Activity color="black" />
       </div>
       <div style={{ color: 'var(--text-secondary)', fontFamily: 'Rajdhani', letterSpacing: 2 }}>SYNCING SYSTEMS...</div>
    </div>
  );

  return (
    <div className="animate-fade-in" style={{ paddingBottom: 60 }}>
      
      {/* Welcome Banner */}
      <div className="glass-card animate-scale-up" style={{ padding: '40px', marginBottom: 32, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.1) 0%, rgba(168, 85, 247, 0.05) 100%)' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'var(--accent)', marginBottom: 8 }}>
            <Zap size={18} fill="currentColor" />
            <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase' }}>System Status: Operational</span>
          </div>
          <h1 style={{ fontFamily: 'Rajdhani', fontSize: 42, margin: 0, fontWeight: 700 }}>{greeting}, {user?.full_name?.split(' ')[0] || 'Commander'}</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 16, marginTop: 8 }}>Here's what's happening with the Skyesports inventory today.</p>
        </div>
        <div className="desktop-only" style={{ textAlign: 'right' }}>
           <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>ESTIMATED INVENTORY VALUE</div>
           <div style={{ fontSize: 32, fontWeight: 800, color: 'white', fontFamily: 'monospace' }}>{stats.total_value}</div>
        </div>
      </div>

      {/* Primary Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 24, marginBottom: 40 }}>
        
        <div className="glass-panel glass-card-hover" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
             <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(56, 189, 248, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)' }}>
                <Package size={24} />
             </div>
             <TrendingUp size={20} color="var(--success)" />
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 4 }}>TOTAL ASSETS</div>
          <div style={{ fontSize: 36, fontWeight: 800, fontFamily: 'Rajdhani' }}>{stats.total_assets}</div>
          <div style={{ marginTop: 12, height: 4, background: 'rgba(255,255,255,0.05)', borderRadius: 2 }}>
             <div style={{ width: '100%', height: '100%', background: 'var(--accent)', borderRadius: 2 }}></div>
          </div>
        </div>

        <div className="glass-panel glass-card-hover" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
             <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(52, 211, 153, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--success)' }}>
                <ArrowRightLeft size={24} />
             </div>
             <div style={{ fontSize: 11, background: 'rgba(52, 211, 153, 0.1)', color: 'var(--success)', padding: '2px 8px', borderRadius: 4 }}>ACTIVE</div>
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 4 }}>ACTIVE CHECKOUTS</div>
          <div style={{ fontSize: 36, fontWeight: 800, fontFamily: 'Rajdhani' }}>{stats.active_checkouts}</div>
          <div style={{ marginTop: 12, height: 4, background: 'rgba(255,255,255,0.05)', borderRadius: 2 }}>
             <div style={{ width: `${(stats.active_checkouts / stats.total_assets) * 100}%`, height: '100%', background: 'var(--success)', borderRadius: 2 }}></div>
          </div>
        </div>

        <div className="glass-panel glass-card-hover" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
             <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(248, 113, 113, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--danger)' }}>
                <Wrench size={24} />
             </div>
             <AlertTriangle size={20} color="var(--warning)" />
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 4 }}>UNDER MAINTENANCE</div>
          <div style={{ fontSize: 36, fontWeight: 800, fontFamily: 'Rajdhani' }}>{stats.maintenance}</div>
          <div style={{ marginTop: 12, height: 4, background: 'rgba(255,255,255,0.05)', borderRadius: 2 }}>
             <div style={{ width: `${(stats.maintenance / stats.total_assets) * 100}%`, height: '100%', background: 'var(--danger)', borderRadius: 2 }}></div>
          </div>
        </div>

      </div>

      {/* Secondary Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 32 }}>
        
        {/* Categories Distribution */}
        <div className="glass-panel" style={{ padding: 32 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
             <h3 style={{ margin: 0, fontSize: 18, display: 'flex', alignItems: 'center', gap: 12 }}><Database size={20} color="var(--accent)" /> Asset Categories</h3>
             <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>TOP 5 GROUPS</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {stats.categories?.map(c => (
              <div key={c.name}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                     <span style={{ fontSize: 20 }}>{c.icon}</span>
                     <span style={{ fontWeight: 600 }}>{c.name}</span>
                  </div>
                  <span style={{ color: 'var(--text-secondary)' }}>{c.count} items</span>
                </div>
                <div style={{ height: 8, background: 'rgba(255,255,255,0.03)', borderRadius: 4, overflow: 'hidden' }}>
                   <div style={{ width: `${(c.count / stats.total_assets) * 100}%`, height: '100%', background: c.color, borderRadius: 4 }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="glass-panel" style={{ padding: 32 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
             <h3 style={{ margin: 0, fontSize: 18, display: 'flex', alignItems: 'center', gap: 12 }}><Activity size={20} color="var(--accent-secondary)" /> Live Audit Log</h3>
             <button className="primary-btn" style={{ padding: '6px 12px', fontSize: 12 }}>View Full Logs</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
             {stats.recent_activity?.map((act, i) => (
                <div key={i} style={{ display: 'flex', gap: 16, padding: '16px 0', borderBottom: i === stats.recent_activity.length - 1 ? 'none' : '1px solid rgba(255,255,255,0.05)' }}>
                   <div style={{ 
                      width: 40, height: 40, borderRadius: 10, background: 'rgba(255,255,255,0.03)', 
                      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                      color: act.action === 'CREATED' ? 'var(--success)' : act.action === 'UPDATED' ? 'var(--accent)' : 'var(--accent-secondary)'
                   }}>
                      {act.action === 'CREATED' ? <Zap size={18} /> : <Clock size={18} />}
                   </div>
                   <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                         <span style={{ fontSize: 14, fontWeight: 600 }}>{act.asset_name || 'System Update'}</span>
                         <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                         {act.action} by <span style={{ color: 'white' }}>{act.user_name}</span>
                      </div>
                   </div>
                </div>
             ))}
          </div>
        </div>

      </div>

    </div>
  );
}
