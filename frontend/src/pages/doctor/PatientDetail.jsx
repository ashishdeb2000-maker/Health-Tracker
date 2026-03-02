import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, User, History, Syringe, Pill, Heart, CalendarDays, ShieldAlert, Loader2, FileImage, ZoomIn, X } from 'lucide-react';
import { api } from '../../utils/api';

const TABS = [
    { id: 'profile', label: 'Profile', icon: <User size={14} /> },
    { id: 'records', label: 'Records', icon: <History size={14} /> },
    { id: 'vitals', label: 'Vitals', icon: <Heart size={14} /> },
    { id: 'medications', label: 'Medications', icon: <Pill size={14} /> },
    { id: 'vaccinations', label: 'Vaccinations', icon: <Syringe size={14} /> },
    { id: 'appointments', label: 'Appointments', icon: <CalendarDays size={14} /> },
    { id: 'prescriptions', label: 'Documents', icon: <FileImage size={14} /> },
];

export default function PatientDetail() {
    const { id } = useParams();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState('profile');
    const [error, setError] = useState('');

    useEffect(() => {
        (async () => {
            try {
                const res = await api.get(`/doctor/patients/${id}`);
                setData(res);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        })();
    }, [id]);

    if (loading) return (
        <div>
            <div className="skeleton" style={{ height: 28, width: 200, marginBottom: 16 }} />
            <div className="skeleton" style={{ height: 120, borderRadius: 16 }} />
        </div>
    );

    if (error) return (
        <div>
            <Link to="/doctor" className="btn btn-ghost" style={{ marginBottom: 20, fontSize: 13 }}><ArrowLeft size={14} /> Back to Patients</Link>
            <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 16, padding: 40, textAlign: 'center' }}>
                <ShieldAlert size={40} style={{ color: '#FCA5A5', marginBottom: 12 }} />
                <div style={{ color: '#FCA5A5', fontWeight: 700, fontSize: 16, marginBottom: 6 }}>Access Denied</div>
                <div style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 20 }}>{error}</div>
                <Link to="/doctor" className="btn btn-ghost">
                    <ArrowLeft size={14} /> Request Consent from Dashboard
                </Link>
            </div>
        </div>
    );

    const { profile, records = [], vaccinations = [], medications = [], vitals = [], appointments = [], prescriptions = [], consentExpiresAt } = data;

    // local lightbox for prescription images (doctor view)
    const [rxLightbox, setRxLightbox] = useState(null);

    return (
        <div>
            {/* Back + Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
                <Link to="/doctor" className="btn btn-ghost" style={{ fontSize: 13 }}><ArrowLeft size={14} /> Back</Link>
                <div style={{ flex: 1 }}>
                    <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text)', margin: 0 }}>{profile.name || profile.email?.split('@')[0]}</h1>
                    <div style={{ fontSize: 13, color: 'var(--muted)' }}>{profile.email}</div>
                </div>
                <div style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 10, padding: '8px 14px', fontSize: 12, color: '#6EE7B7' }}>
                    🔓 Access expires: {new Date(consentExpiresAt).toLocaleString()}
                </div>
            </div>

            {/* Health Summary Chips */}
            <div className="health-summary" style={{ marginBottom: 20 }}>
                {profile.bloodGroup && <div className="health-chip"><span style={{ fontSize: 18 }}>🩸</span><div><div className="health-chip-label">Blood Type</div><div className="health-chip-value">{profile.bloodGroup}</div></div></div>}
                {profile.age && <div className="health-chip"><span style={{ fontSize: 18 }}>🧑</span><div><div className="health-chip-label">Age</div><div className="health-chip-value">{profile.age} yrs</div></div></div>}
                {profile.gender && <div className="health-chip"><span style={{ fontSize: 18 }}>⚤</span><div><div className="health-chip-label">Gender</div><div className="health-chip-value">{profile.gender}</div></div></div>}
                <div className="health-chip"><span style={{ fontSize: 18 }}>📋</span><div><div className="health-chip-label">Records</div><div className="health-chip-value">{records.length}</div></div></div>
                <div className="health-chip"><span style={{ fontSize: 18 }}>💊</span><div><div className="health-chip-label">Medications</div><div className="health-chip-value">{medications.length}</div></div></div>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: 4, marginBottom: 20, flexWrap: 'wrap', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', borderRadius: 14, padding: 4 }}>
                {TABS.map(t => (
                    <button key={t.id} onClick={() => setTab(t.id)}
                        style={{
                            display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px',
                            borderRadius: 10, border: 'none', cursor: 'pointer',
                            background: tab === t.id ? 'linear-gradient(135deg,var(--indigo),var(--violet))' : 'transparent',
                            color: tab === t.id ? 'white' : 'var(--muted)',
                            fontFamily: 'inherit', fontSize: 13, fontWeight: 600, transition: 'all 0.15s',
                        }}>
                        {t.icon}{t.label}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className="section-card">
                {tab === 'profile' && <ProfileTab p={profile} />}
                {tab === 'records' && <SimpleList items={records} cols={[
                    { key: 'title', label: 'Title', bold: true }, { key: 'type', label: 'Type', badge: true }, { key: 'createdAt', label: 'Date', date: true }
                ]} emptyMsg="No records uploaded" />}
                {tab === 'vitals' && <VitalsTab vitals={vitals} />}
                {tab === 'medications' && <SimpleList items={medications} cols={[
                    { key: 'name', label: 'Medicine', bold: true }, { key: 'dosage', label: 'Dosage', badge: true }, { key: 'frequency', label: 'Frequency' }, { key: 'status', label: 'Status', badge: true }, { key: 'createdAt', label: 'Added', date: true }
                ]} emptyMsg="No medications" />}
                {tab === 'vaccinations' && <SimpleList items={vaccinations} cols={[
                    { key: 'name', label: 'Vaccine', bold: true }, { key: 'date', label: 'Date' }, { key: 'nextDue', label: 'Next Due' }, { key: 'doctor', label: 'Doctor' }
                ]} emptyMsg="No vaccinations" />}
                {tab === 'appointments' && <SimpleList items={appointments} cols={[
                    { key: 'doctorName', label: 'Doctor', bold: true }, { key: 'specialty', label: 'Specialty' }, { key: 'date', label: 'Date' }, { key: 'status', label: 'Status', badge: true }
                ]} emptyMsg="No appointments" />}
                {tab === 'prescriptions' && <PrescriptionsTab prescriptions={prescriptions} />}
            </div>
        </div>
    );
}

function ProfileTab({ p }) {
    const fields = [
        ['Name', p.name], ['Age', p.age ? `${p.age} years` : null], ['Gender', p.gender],
        ['Blood Group', p.bloodGroup], ['Phone', p.phone], ['Address', p.address],
        ['Emergency Contact', p.emergencyContact], ['Emergency Phone', p.emergencyPhone],
        ['Height', p.height ? `${p.height} cm` : null], ['Weight', p.weight ? `${p.weight} kg` : null],
        ['Allergies', p.allergies], ['Chronic Conditions', p.conditions],
        ['Current Medications', p.medications], ['Additional Notes', p.notes],
    ].filter(([, v]) => v);
    return (
        <div>
            <h2 style={{ marginBottom: 16 }}><span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#6366F1,#8B5CF6)' }}><User size={14} /></span>Patient Profile</h2>
            {fields.length === 0 ? <div className="empty-state" style={{ padding: 24 }}><User size={28} /><h3>Profile not filled in</h3></div> : (
                <div className="form-grid">
                    {fields.map(([k, v]) => (
                        <div key={k}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>{k}</div>
                            <div style={{ fontSize: 14, color: 'var(--text)', fontWeight: 500 }}>{v}</div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function VitalsTab({ vitals }) {
    if (!vitals.length) return <div className="empty-state"><Heart size={28} /><h3>No vitals logged</h3></div>;
    return (
        <div>
            <h2 style={{ marginBottom: 16 }}><span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#EF4444,#EC4899)' }}><Heart size={14} /></span>Vitals History</h2>
            <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                    <thead><tr><th>Date</th><th>Sys BP</th><th>Dia BP</th><th>Heart Rate</th><th>Glucose</th><th>SpO₂</th><th>Temp</th><th>Weight</th><th>Notes</th></tr></thead>
                    <tbody>
                        {vitals.map(v => (
                            <tr key={v.id}>
                                <td style={{ fontSize: 11, color: 'var(--muted)' }}>{new Date(v.recordedAt).toLocaleDateString()}</td>
                                {['systolic', 'diastolic', 'heartRate', 'glucose', 'spo2', 'temperature', 'weight'].map(k => (
                                    <td key={k} style={{ fontWeight: v[k] ? 600 : 400, color: v[k] ? 'var(--text)' : 'var(--muted)' }}>
                                        {v[k] || '—'}
                                    </td>
                                ))}
                                <td style={{ fontSize: 11, color: 'var(--muted)' }}>{v.notes || '—'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function SimpleList({ items, cols, emptyMsg }) {
    if (!items.length) return <div className="empty-state" style={{ padding: 32 }}><History size={28} /><h3>{emptyMsg}</h3></div>;
    return (
        <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
                <thead><tr>{cols.map(c => <th key={c.key}>{c.label}</th>)}</tr></thead>
                <tbody>
                    {items.map((item, i) => (
                        <tr key={item.id || i}>
                            {cols.map(c => (
                                <td key={c.key} style={{ fontWeight: c.bold ? 700 : 400 }}>
                                    {c.date ? <span style={{ fontSize: 12, color: 'var(--muted)' }}>{item[c.key] ? new Date(item[c.key]).toLocaleDateString() : '—'}</span>
                                        : c.badge ? <span className="badge badge-indigo">{item[c.key] || '—'}</span>
                                            : item[c.key] || '—'}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function PrescriptionsTab({ prescriptions }) {
    const [lightbox, setLightbox] = useState(null);
    const fmtDate = (iso) => iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

    if (!prescriptions.length) return (
        <div className="empty-state" style={{ padding: 32 }}>
            <FileImage size={28} />
            <h3>No prescriptions uploaded</h3>
        </div>
    );

    return (
        <div>
            <h2 style={{ marginBottom: 16 }}>
                <span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#6366F1,#8B5CF6)' }}>
                    <FileImage size={14} />
                </span>
                Prescriptions ({prescriptions.length})
            </h2>

            {/* Lightbox */}
            {lightbox && (
                <div
                    onClick={() => setLightbox(null)}
                    style={{
                        position: 'fixed', inset: 0, zIndex: 1000,
                        background: 'rgba(0,0,0,0.88)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        backdropFilter: 'blur(6px)',
                    }}
                >
                    <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: '90vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div style={{ fontWeight: 800, fontSize: 15, color: '#F1F5F9' }}>{lightbox.title}</div>
                                <div style={{ fontSize: 12, color: '#64748B' }}>{fmtDate(lightbox.date || lightbox.createdAt)}</div>
                            </div>
                            <button onClick={() => setLightbox(null)} style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, padding: '6px 10px', color: '#F1F5F9', cursor: 'pointer' }}>
                                <X size={16} />
                            </button>
                        </div>
                        <img src={lightbox.imageData} alt={lightbox.title}
                            style={{ maxWidth: '85vw', maxHeight: '74vh', objectFit: 'contain', borderRadius: 12, display: 'block' }} />
                        {lightbox.notes && (
                            <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 10, padding: '8px 14px', fontSize: 13, color: '#94A3B8' }}>
                                📝 {lightbox.notes}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Card grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(190px,1fr))', gap: 14 }}>
                {prescriptions.map((rx) => (
                    <div
                        key={rx.id}
                        onClick={() => rx.imageData && setLightbox(rx)}
                        style={{
                            border: '1px solid var(--border)', borderRadius: 14,
                            overflow: 'hidden', background: 'rgba(255,255,255,0.02)',
                            cursor: rx.imageData ? 'pointer' : 'default',
                            transition: 'border-color 0.15s, transform 0.15s',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.45)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                    >
                        {/* Thumbnail */}
                        <div style={{ height: 120, background: 'linear-gradient(135deg,rgba(99,102,241,0.12),rgba(139,92,246,0.12))', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                            {rx.imageData
                                ? <img src={rx.imageData} alt={rx.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                : <FileImage size={30} style={{ color: '#818CF8', opacity: 0.5 }} />}
                        </div>
                        {/* Info */}
                        <div style={{ padding: '10px 12px' }}>
                            <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{rx.title}</div>
                            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>{fmtDate(rx.date || rx.createdAt)}</div>
                            {rx.notes && <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>📝 {rx.notes}</div>}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
