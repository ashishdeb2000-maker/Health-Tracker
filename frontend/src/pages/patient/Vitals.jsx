import React, { useState, useEffect } from 'react';
import { Heart, Plus, Trash2, TrendingUp, Loader2, AlertTriangle } from 'lucide-react';
import { api } from '../../utils/api';

const VITAL_TYPES = [
    { key: 'systolic', label: 'Systolic BP', unit: 'mmHg', color: '#EF4444', icon: '🫀', normal: '<120' },
    { key: 'diastolic', label: 'Diastolic BP', unit: 'mmHg', color: '#F97316', icon: '💙', normal: '<80' },
    { key: 'heartRate', label: 'Heart Rate', unit: 'bpm', color: '#EC4899', icon: '❤️', normal: '60-100' },
    { key: 'glucose', label: 'Blood Glucose', unit: 'mg/dL', color: '#F59E0B', icon: '🩸', normal: '<140' },
    { key: 'spo2', label: 'SpO₂', unit: '%', color: '#6366F1', icon: '💨', normal: '>95' },
    { key: 'temperature', label: 'Temperature', unit: '°F', color: '#10B981', icon: '🌡', normal: '97-99' },
    { key: 'weight', label: 'Weight', unit: 'kg', color: '#8B5CF6', icon: '⚖️', normal: '—' },
];

const emptyForm = () => Object.fromEntries([...VITAL_TYPES.map(v => [v.key, '']), ['notes', ''], ['recordedAt', new Date().toISOString().slice(0, 16)]]);

export default function Vitals() {
    const [vitals, setVitals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState(emptyForm());
    const [form_open, setOpen] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        (async () => {
            try { setVitals(await api.get('/vitals')); }
            catch { /* ignore */ }
            finally { setLoading(false); }
        })();
    }, []);

    const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

    const handleSave = async e => {
        e.preventDefault();
        setSaving(true); setError(''); setSuccess('');
        try {
            const { data } = await api.post('/vitals', form) || {};
            const res = await api.post('/vitals', form);
            const fresh = await api.get('/vitals');
            setVitals(fresh);
            setSuccess('Vitals logged successfully!');
            setForm(emptyForm());
            setOpen(false);
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) { setError(err.message); }
        finally { setSaving(false); }
    };

    const handleDelete = async (id) => {
        try { await api.delete(`/vitals/${id}`); setVitals(p => p.filter(v => v.id !== id)); }
        catch { /* ignore */ }
    };

    // Latest reading of each type
    const latest = {};
    VITAL_TYPES.forEach(vt => {
        const found = vitals.find(v => v[vt.key]);
        if (found) latest[vt.key] = found[vt.key];
    });

    return (
        <div>
            <div className="page-header">
                <h1>❤️ Vitals Log</h1>
                <p>Track blood pressure, heart rate, glucose levels, and more over time.</p>
            </div>

            {success && <div className="alert-success" style={{ marginBottom: 16 }}>{success}</div>}
            {error && <div className="alert-error" style={{ marginBottom: 16 }}><AlertTriangle size={14} />{error}</div>}

            {/* Latest Readings */}
            {vitals.length > 0 && (
                <div className="stats-grid" style={{ marginBottom: 24 }}>
                    {VITAL_TYPES.filter(vt => latest[vt.key]).map(vt => (
                        <div key={vt.key} className="stat-card">
                            <div className="stat-card-icon" style={{ background: `linear-gradient(135deg,${vt.color}88,${vt.color}44)` }}>
                                <span style={{ fontSize: 18 }}>{vt.icon}</span>
                            </div>
                            <div className="stat-card-value" style={{ color: vt.color, fontSize: 24 }}>{latest[vt.key]}<span style={{ fontSize: 12, color: 'var(--muted)', marginLeft: 4 }}>{vt.unit}</span></div>
                            <div className="stat-card-label">{vt.label} · Normal: {vt.normal}</div>
                        </div>
                    ))}
                </div>
            )}

            {/* Log New Button */}
            <div className="section-card" style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: form_open ? 20 : 0 }}>
                    <h2 style={{ marginBottom: 0 }}>
                        <span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#EF4444,#EC4899)' }}><Plus size={14} /></span>
                        Log New Vitals
                    </h2>
                    <button className={`btn ${form_open ? 'btn-ghost' : 'btn-primary'}`} onClick={() => setOpen(p => !p)}>
                        <Plus size={14} /> {form_open ? 'Cancel' : 'Log Vitals'}
                    </button>
                </div>

                {form_open && (
                    <form onSubmit={handleSave}>
                        <div className="form-grid">
                            {VITAL_TYPES.map(vt => (
                                <div key={vt.key} className="form-field">
                                    <label>{vt.icon} {vt.label} ({vt.unit})</label>
                                    <input name={vt.key} type="number" step="0.1" value={form[vt.key]} onChange={handleChange} placeholder={`Normal: ${vt.normal}`} />
                                </div>
                            ))}
                            <div className="form-field">
                                <label>📅 Date & Time</label>
                                <input name="recordedAt" type="datetime-local" value={form.recordedAt} onChange={handleChange} />
                            </div>
                            <div className="form-field full">
                                <label>Notes</label>
                                <textarea name="notes" value={form.notes} onChange={handleChange} placeholder="e.g. Measured after rest, fasting glucose..." />
                            </div>
                        </div>
                        <button type="submit" disabled={saving} className="btn btn-primary" style={{ marginTop: 16 }}>
                            {saving ? <><Loader2 size={14} style={{ animation: 'spin 0.8s linear infinite' }} /> Saving…</> : <><Heart size={14} /> Save Vitals</>}
                        </button>
                    </form>
                )}
            </div>

            {/* History Table */}
            <div className="section-card">
                <h2><span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#6366F1,#8B5CF6)' }}><TrendingUp size={14} /></span>Vitals History</h2>
                {loading ? (
                    [1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 48, marginBottom: 8, borderRadius: 10 }} />)
                ) : vitals.length === 0 ? (
                    <div className="empty-state"><Heart size={32} /><h3>No vitals logged yet</h3><p>Click "Log Vitals" to record your first reading.</p></div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table className="data-table">
                            <thead><tr>
                                <th>Date & Time</th>
                                {VITAL_TYPES.map(vt => <th key={vt.key}>{vt.icon}{vt.label}</th>)}
                                <th>Notes</th>
                                <th></th>
                            </tr></thead>
                            <tbody>
                                {vitals.map(v => (
                                    <tr key={v.id}>
                                        <td style={{ fontSize: 12, color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                                            {new Date(v.recordedAt).toLocaleString()}
                                        </td>
                                        {VITAL_TYPES.map(vt => (
                                            <td key={vt.key} style={{ fontWeight: v[vt.key] ? 700 : 400, color: v[vt.key] ? vt.color : 'var(--muted)' }}>
                                                {v[vt.key] ? `${v[vt.key]} ${vt.unit}` : '—'}
                                            </td>
                                        ))}
                                        <td style={{ fontSize: 12, color: 'var(--muted)' }}>{v.notes || '—'}</td>
                                        <td>
                                            <button className="btn btn-danger" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => handleDelete(v.id)}>
                                                <Trash2 size={12} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
    );
}
