import React, { useState, useEffect } from 'react';
import { CalendarDays, Plus, Trash2, CheckCircle, Clock, XCircle, Loader2 } from 'lucide-react';
import { api } from '../../utils/api';

const STATUS = {
    upcoming: { label: 'Upcoming', badge: 'badge-indigo', icon: <Clock size={12} /> },
    completed: { label: 'Completed', badge: 'badge-emerald', icon: <CheckCircle size={12} /> },
    cancelled: { label: 'Cancelled', badge: 'badge-rose', icon: <XCircle size={12} /> },
};

const SPECIALTIES = ['General Physician', 'Cardiologist', 'Dermatologist', 'Orthopedic', 'Neurologist', 'Gynecologist', 'Ophthalmologist', 'Dentist', 'Psychiatrist', 'Other'];

const emptyForm = () => ({
    doctorName: '', specialty: '', date: '', time: '', location: '', notes: '', status: 'upcoming',
});

export default function Appointments() {
    const [appts, setAppts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState(emptyForm());
    const [success, setSuccess] = useState('');

    useEffect(() => {
        (async () => {
            try { setAppts(await api.get('/appointments')); }
            catch { }
            finally { setLoading(false); }
        })();
    }, []);

    const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

    const handleSave = async e => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.post('/appointments', form);
            const fresh = await api.get('/appointments');
            setAppts(fresh);
            setForm(emptyForm());
            setOpen(false);
            setSuccess('Appointment added!');
            setTimeout(() => setSuccess(''), 3000);
        } catch { }
        finally { setSaving(false); }
    };

    const handleStatus = async (id, status) => {
        try {
            await api.put(`/appointments/${id}`, { status });
            setAppts(p => p.map(a => a.id === id ? { ...a, status } : a));
        } catch { }
    };

    const handleDelete = async (id) => {
        try { await api.delete(`/appointments/${id}`); setAppts(p => p.filter(a => a.id !== id)); }
        catch { }
    };

    const upcoming = appts.filter(a => a.status === 'upcoming').sort((a, b) => new Date(a.date) - new Date(b.date));
    const past = appts.filter(a => a.status !== 'upcoming').sort((a, b) => new Date(b.date) - new Date(a.date));

    return (
        <div>
            <div className="page-header">
                <h1>📅 Appointments</h1>
                <p>Track upcoming and past doctor appointments.</p>
            </div>

            {success && <div className="alert-success" style={{ marginBottom: 16 }}><CheckCircle size={14} />{success}</div>}

            {/* Upcoming Count */}
            {upcoming.length > 0 && (
                <div style={{
                    background: 'linear-gradient(135deg,rgba(99,102,241,0.1),rgba(139,92,246,0.1))',
                    border: '1px solid rgba(99,102,241,0.2)',
                    borderRadius: 14, padding: 16, marginBottom: 20,
                    display: 'flex', alignItems: 'center', gap: 14,
                }}>
                    <div style={{ width: 44, height: 44, background: 'linear-gradient(135deg,var(--indigo),var(--violet))', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                        <CalendarDays size={20} />
                    </div>
                    <div>
                        <div style={{ fontWeight: 800, fontSize: 18, color: 'var(--text)' }}>{upcoming.length} Upcoming Appointment{upcoming.length !== 1 ? 's' : ''}</div>
                        <div style={{ fontSize: 13, color: 'var(--muted)' }}>Next: {upcoming[0]?.doctorName} · {upcoming[0]?.date} {upcoming[0]?.time}</div>
                    </div>
                </div>
            )}

            {/* Add New */}
            <div className="section-card" style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: open ? 20 : 0 }}>
                    <h2 style={{ marginBottom: 0 }}>
                        <span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#6366F1,#8B5CF6)' }}><Plus size={14} /></span>
                        Add Appointment
                    </h2>
                    <button className={`btn ${open ? 'btn-ghost' : 'btn-primary'}`} onClick={() => setOpen(p => !p)}>
                        <Plus size={14} /> {open ? 'Cancel' : 'Add'}
                    </button>
                </div>

                {open && (
                    <form onSubmit={handleSave}>
                        <div className="form-grid">
                            <div className="form-field"><label>Doctor Name</label><input name="doctorName" value={form.doctorName} onChange={handleChange} placeholder="Dr. Smith" required /></div>
                            <div className="form-field">
                                <label>Specialty</label>
                                <select name="specialty" value={form.specialty} onChange={handleChange}>
                                    <option value="">Select specialty</option>
                                    {SPECIALTIES.map(s => <option key={s}>{s}</option>)}
                                </select>
                            </div>
                            <div className="form-field"><label>Date</label><input name="date" type="date" value={form.date} onChange={handleChange} required /></div>
                            <div className="form-field"><label>Time</label><input name="time" type="time" value={form.time} onChange={handleChange} /></div>
                            <div className="form-field full"><label>Location / Hospital</label><input name="location" value={form.location} onChange={handleChange} placeholder="St. Mary's Hospital or Telemedicine" /></div>
                            <div className="form-field full"><label>Notes</label><textarea name="notes" value={form.notes} onChange={handleChange} placeholder="Reason for visit, symptoms, questions to ask..." /></div>
                        </div>
                        <button type="submit" disabled={saving} className="btn btn-primary" style={{ marginTop: 16 }}>
                            {saving ? <><Loader2 size={14} style={{ animation: 'spin 0.8s linear infinite' }} /> Saving…</> : <><CalendarDays size={14} /> Save Appointment</>}
                        </button>
                    </form>
                )}
            </div>

            {/* Upcoming List */}
            <div className="section-card" style={{ marginBottom: 20 }}>
                <h2><span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#6366F1,#8B5CF6)' }}><Clock size={14} /></span>Upcoming</h2>
                {loading ? [1, 2].map(i => <div key={i} className="skeleton" style={{ height: 72, marginBottom: 8, borderRadius: 12 }} />) :
                    upcoming.length === 0 ? <div className="empty-state" style={{ padding: 24 }}><CalendarDays size={28} /><h3>No upcoming appointments</h3></div> :
                        upcoming.map(a => <AppCard key={a.id} a={a} onStatus={handleStatus} onDelete={handleDelete} />)}
            </div>

            {/* Past List */}
            {past.length > 0 && (
                <div className="section-card">
                    <h2><span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#64748B,#475569)' }}><CheckCircle size={14} /></span>Past Appointments</h2>
                    {past.map(a => <AppCard key={a.id} a={a} onStatus={handleStatus} onDelete={handleDelete} />)}
                </div>
            )}
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
    );
}

function AppCard({ a, onStatus, onDelete }) {
    const s = STATUS[a.status] || STATUS.upcoming;
    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '14px 16px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', borderRadius: 12, marginBottom: 8, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg,#6366F1,#8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 800, fontSize: 16, flexShrink: 0 }}>
                    {(a.doctorName || 'Dr')[3]?.toUpperCase() || 'D'}
                </div>
                <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>{a.doctorName}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>{a.specialty} · {a.date}{a.time ? ` at ${a.time}` : ''}</div>
                    {a.location && <div style={{ fontSize: 11, color: 'var(--subtle)' }}>{a.location}</div>}
                </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className={`badge ${s.badge}`}>{s.icon}{s.label}</span>
                {a.status === 'upcoming' && <>
                    <button className="btn-success btn" style={{ fontSize: 11, padding: '4px 10px' }} onClick={() => onStatus(a.id, 'completed')}><CheckCircle size={11} /> Done</button>
                    <button className="btn btn-ghost" style={{ fontSize: 11, padding: '4px 10px' }} onClick={() => onStatus(a.id, 'cancelled')}><XCircle size={11} /> Cancel</button>
                </>}
                <button className="btn btn-danger" style={{ padding: '4px 8px' }} onClick={() => onDelete(a.id)}><Trash2 size={12} /></button>
            </div>
        </div>
    );
}
