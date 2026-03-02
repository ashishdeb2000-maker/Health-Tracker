import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getCurrentUser } from '../../utils/auth';
import { api } from '../../utils/api';
import { Activity, Upload, History, Syringe, Pill, BarChart3, User, AlertCircle, CheckCircle, Clock } from 'lucide-react';

const quickLinks = [
    { to: '/patient/upload', icon: <Upload size={22} />, label: 'Upload Scan', color: '#6366F1', bg: 'rgba(99,102,241,0.12)' },
    { to: '/patient/profile', icon: <User size={22} />, label: 'Health Profile', color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
    { to: '/patient/vaccination', icon: <Syringe size={22} />, label: 'Vaccinations', color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
    { to: '/patient/medication', icon: <Pill size={22} />, label: 'Medications', color: '#EC4899', bg: 'rgba(236,72,153,0.12)' },
    { to: '/patient/history', icon: <History size={22} />, label: 'History', color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)' },
    { to: '/patient/analytics', icon: <BarChart3 size={22} />, label: 'Lab Analytics', color: '#14B8A6', bg: 'rgba(20,184,166,0.12)' },
];

export default function PatientDashboard() {
    const user = getCurrentUser();
    const [stats, setStats] = useState(null);
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        (async () => {
            try {
                const [s, r] = await Promise.all([
                    api.get('/stats'),
                    api.get('/records'),
                ]);
                setStats(s);
                setRecords(r.slice(0, 5));
            } catch { /* ignore */ }
            finally { setLoading(false); }
        })();
    }, []);

    const name = user?.name || user?.email?.split('@')[0] || 'User';

    return (
        <div>
            {/* Welcome Header */}
            <div className="page-header" style={{ marginBottom: 24 }}>
                <h1>Welcome back, <span className="grad-text">{name}</span> 👋</h1>
                <p>Here's an overview of your health intelligence dashboard.</p>
            </div>

            {/* Stats */}
            <div className="stats-grid">
                {loading ? (
                    [1, 2, 3, 4].map(i => <div key={i} className="skeleton" style={{ height: 100, borderRadius: 16 }} />)
                ) : (
                    <>
                        <div className="stat-card">
                            <div className="stat-card-icon" style={{ background: 'linear-gradient(135deg,#6366F1,#8B5CF6)' }}>
                                <History size={18} />
                            </div>
                            <div className="stat-card-value">{stats?.recordCount ?? 0}</div>
                            <div className="stat-card-label">Medical Records</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-card-icon" style={{ background: 'linear-gradient(135deg,#F59E0B,#EF4444)' }}>
                                <Syringe size={18} />
                            </div>
                            <div className="stat-card-value">{stats?.vaccinationCount ?? 0}</div>
                            <div className="stat-card-label">Vaccinations</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-card-icon" style={{ background: 'linear-gradient(135deg,#EC4899,#8B5CF6)' }}>
                                <Pill size={18} />
                            </div>
                            <div className="stat-card-value">{stats?.medicationCount ?? 0}</div>
                            <div className="stat-card-label">Medications</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-card-icon" style={{ background: stats?.profileComplete ? 'linear-gradient(135deg,#10B981,#059669)' : 'linear-gradient(135deg,#F59E0B,#D97706)' }}>
                                {stats?.profileComplete ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
                            </div>
                            <div className="stat-card-value" style={{ fontSize: 20, marginTop: 4 }}>
                                {stats?.profileComplete ? 'Complete' : 'Incomplete'}
                            </div>
                            <div className="stat-card-label">Health Profile</div>
                        </div>
                    </>
                )}
            </div>

            {/* Profile Prompt */}
            {!loading && !stats?.profileComplete && (
                <div style={{
                    background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)',
                    borderRadius: 16, padding: 16, marginBottom: 24,
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <AlertCircle size={20} color="#FCD34D" />
                        <div>
                            <div style={{ fontWeight: 700, fontSize: 14, color: '#FCD34D' }}>Complete your health profile</div>
                            <div style={{ fontSize: 12, color: '#92400E', color: '#D97706' }}>Add your blood group, age, and conditions for accurate AI analysis.</div>
                        </div>
                    </div>
                    <Link to="/patient/profile" className="btn btn-ghost" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                        Update Profile →
                    </Link>
                </div>
            )}

            {/* Quick Access */}
            <div className="section-card">
                <h2><span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#6366F1,#8B5CF6)' }}><Activity size={14} /></span> Quick Access</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))', gap: 12 }}>
                    {quickLinks.map(({ to, icon, label, color, bg }) => (
                        <Link key={to} to={to} style={{ textDecoration: 'none' }}>
                            <div style={{
                                background: bg, border: `1px solid ${color}22`,
                                borderRadius: 14, padding: 20, textAlign: 'center',
                                transition: 'all 0.2s', cursor: 'pointer',
                            }}
                                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-3px)'}
                                onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>
                                <div style={{ color, marginBottom: 10 }}>{icon}</div>
                                <div style={{ fontSize: 12, fontWeight: 700, color: '#CBD5E1' }}>{label}</div>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>

            {/* Recent Records */}
            <div className="section-card">
                <h2 style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#8B5CF6,#6366F1)' }}><History size={14} /></span>
                        Recent Records
                    </span>
                    <Link to="/patient/history" style={{ fontSize: 12, color: '#818CF8', fontWeight: 600, textDecoration: 'none' }}>View All →</Link>
                </h2>
                {loading ? (
                    [1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 48, marginBottom: 8, borderRadius: 10 }} />)
                ) : records.length === 0 ? (
                    <div className="empty-state" style={{ padding: 32 }}>
                        <History size={32} />
                        <h3>No records yet</h3>
                        <p>Upload your first medical scan to get started.</p>
                        <Link to="/patient/upload" className="btn btn-primary" style={{ marginTop: 16, fontSize: 13 }}>
                            <Upload size={14} /> Upload Scan
                        </Link>
                    </div>
                ) : (
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Title</th>
                                <th>Type</th>
                                <th>Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            {records.map(r => (
                                <tr key={r.id}>
                                    <td style={{ fontWeight: 600 }}>{r.title || 'Untitled Record'}</td>
                                    <td><span className="badge badge-indigo">{r.type || 'General'}</span></td>
                                    <td style={{ color: '#64748B', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <Clock size={12} />
                                        {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
