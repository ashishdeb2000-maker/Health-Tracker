import React, { useState, useEffect } from 'react';
import { Users, Search, ChevronRight, Droplets, ShieldCheck, Loader2, AlertTriangle, Key } from 'lucide-react';
import { Link } from 'react-router-dom';
import { doctorApi, api } from '../../utils/api';
import { getCurrentUser } from '../../utils/auth';

export default function DoctorDashboard() {
    const user = getCurrentUser();
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');

    // OTP Flow State
    const [otpPhase, setOtpPhase] = useState('idle'); // idle | requesting | verifying | done | error
    const [otpTarget, setOtpTarget] = useState(null);   // { patientId, patientName }
    const [otp, setOtp] = useState('');
    const [emailInput, setEmailInput] = useState('');
    const [otpMsg, setOtpMsg] = useState('');
    const [consentTokens, setConsentTokens] = useState({}); // patientId -> token

    useEffect(() => {
        (async () => {
            try { setPatients(await doctorApi.getPatients()); }
            catch { }
            finally { setLoading(false); }
        })();
    }, []);

    const filtered = patients.filter(p =>
        [p.name, p.email, p.bloodGroup].some(v => v?.toLowerCase().includes(search.toLowerCase()))
    );

    const requestAccess = async (email) => {
        setOtpPhase('requesting');
        setOtpMsg('');
        try {
            const data = await api.post('/doctor/request-access', { patientEmail: email });
            setOtpTarget({ patientId: data.patientId, patientName: data.patientName, email });
            setOtpPhase('verifying');
            setOtpMsg(data.message);
        } catch (err) {
            setOtpMsg(err.message);
            setOtpPhase('error');
        }
    };

    const verifyOtp = async () => {
        if (!otp || otp.length !== 6) return;
        setOtpPhase('requesting');
        try {
            const data = await api.post('/doctor/verify-otp', { patientId: otpTarget.patientId, otp });
            // Store consent token keyed by patient ID
            setConsentTokens(prev => ({ ...prev, [otpTarget.patientId]: data.consentToken }));
            setOtpPhase('done');
            setOtpMsg(data.message);
            setOtp('');
        } catch (err) {
            setOtpPhase('error');
            setOtpMsg(err.message);
        }
    };

    const hasAccess = (id) => !!consentTokens[id];

    return (
        <div>
            <div className="page-header">
                <h1>👨‍⚕️ Patient Intelligence</h1>
                <p>View patients and request consent-based access to their full health history.</p>
            </div>

            {/* Stats */}
            <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', marginBottom: 24 }}>
                <div className="stat-card">
                    <div className="stat-card-icon" style={{ background: 'linear-gradient(135deg,#6366F1,#8B5CF6)' }}><Users size={18} /></div>
                    <div className="stat-card-value">{patients.length}</div>
                    <div className="stat-card-label">Total Patients</div>
                </div>
                <div className="stat-card">
                    <div className="stat-card-icon" style={{ background: 'linear-gradient(135deg,#10B981,#059669)' }}><ShieldCheck size={18} /></div>
                    <div className="stat-card-value">{Object.keys(consentTokens).length}</div>
                    <div className="stat-card-label">Active Consents</div>
                </div>
                <div className="stat-card">
                    <div className="stat-card-icon" style={{ background: 'linear-gradient(135deg,#F59E0B,#EF4444)' }}><Key size={18} /></div>
                    <div className="stat-card-value">{patients.reduce((s, p) => s + (p.recordCount || 0), 0)}</div>
                    <div className="stat-card-label">Total Records</div>
                </div>
            </div>

            {/* Request Access Panel */}
            <div className="section-card" style={{ marginBottom: 20, borderColor: 'rgba(99,102,241,0.2)', background: 'rgba(99,102,241,0.04)' }}>
                <h2>
                    <span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#6366F1,#8B5CF6)' }}><ShieldCheck size={14} /></span>
                    Consent-Based Access
                </h2>
                <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16, lineHeight: 1.6 }}>
                    To view a patient's full health history, enter their Gmail. An OTP will be sent to the patient — they must share it with you to grant 24-hour access.
                </p>

                {(otpPhase === 'idle' || otpPhase === 'done' || otpPhase === 'error') && (
                    <div style={{ display: 'flex', gap: 10 }}>
                        <input
                            value={emailInput}
                            onChange={e => setEmailInput(e.target.value)}
                            placeholder="patient@gmail.com"
                            style={{
                                flex: 1, padding: '11px 14px', background: 'rgba(255,255,255,0.04)',
                                border: '1px solid var(--border)', borderRadius: 10,
                                color: 'var(--text)', fontFamily: 'inherit', fontSize: 14, outline: 'none',
                            }}
                            onKeyDown={e => e.key === 'Enter' && requestAccess(emailInput)}
                        />
                        <button
                            className="btn btn-primary"
                            onClick={() => requestAccess(emailInput)}
                            disabled={!emailInput.trim()}>
                            <Key size={14} /> Request OTP
                        </button>
                    </div>
                )}

                {otpPhase === 'requesting' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#A5B4FC', padding: '12px 0' }}>
                        <Loader2 size={18} style={{ animation: 'spin 0.8s linear infinite' }} /> Processing…
                    </div>
                )}

                {otpPhase === 'verifying' && (
                    <div>
                        <div className="alert-success" style={{ marginBottom: 12, fontSize: 12 }}>{otpMsg}</div>
                        <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>Enter the 6-digit OTP that <strong>{otpTarget?.email}</strong> received:</p>
                        <div style={{ display: 'flex', gap: 10 }}>
                            <input
                                value={otp}
                                onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                placeholder="000000"
                                maxLength={6}
                                style={{
                                    width: 160, textAlign: 'center', fontSize: 24, fontWeight: 800, letterSpacing: 8,
                                    padding: '12px 14px', background: 'rgba(255,255,255,0.04)',
                                    border: '1px solid rgba(99,102,241,0.4)', borderRadius: 10,
                                    color: 'var(--text)', fontFamily: 'inherit', outline: 'none',
                                }}
                            />
                            <button className="btn btn-primary" onClick={verifyOtp} disabled={otp.length !== 6}>
                                <ShieldCheck size={14} /> Verify OTP
                            </button>
                            <button className="btn btn-ghost" onClick={() => { setOtpPhase('idle'); setOtp(''); setOtpMsg(''); }}>
                                Cancel
                            </button>
                        </div>
                    </div>
                )}

                {otpPhase === 'done' && (
                    <div className="alert-success">
                        <ShieldCheck size={14} /> {otpMsg} — You can now view <Link to={`/doctor/patient/${otpTarget?.patientId}`} style={{ color: '#6EE7B7', fontWeight: 700 }}>{otpTarget?.patientName}'s full history →</Link>
                    </div>
                )}
                {otpPhase === 'error' && (
                    <div className="alert-error"><AlertTriangle size={14} />{otpMsg} <button className="btn btn-ghost" style={{ fontSize: 11, marginLeft: 8 }} onClick={() => setOtpPhase('idle')}>Try Again</button></div>
                )}
            </div>

            {/* Patient Roster */}
            <div className="section-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginBottom: 20, flexWrap: 'wrap' }}>
                    <h2 style={{ marginBottom: 0 }}>
                        <span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#6366F1,#8B5CF6)' }}><Users size={14} /></span>
                        Patient Roster
                    </h2>
                    <div style={{ position: 'relative' }}>
                        <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                        <input
                            value={search} onChange={e => setSearch(e.target.value)}
                            placeholder="Search patients…"
                            style={{ padding: '9px 14px 9px 36px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text)', fontFamily: 'inherit', fontSize: 13, outline: 'none', width: 260 }}
                        />
                    </div>
                </div>

                {loading ? [1, 2, 3, 4].map(i => <div key={i} className="skeleton" style={{ height: 64, marginBottom: 10, borderRadius: 12 }} />) :
                    filtered.length === 0 ? <div className="empty-state"><Users size={32} /><h3>No patients found</h3></div> :
                        filtered.map(p => (
                            <div key={p.id} style={{
                                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                padding: '14px 18px', background: 'rgba(255,255,255,0.03)',
                                border: `1px solid ${hasAccess(p.id) ? 'rgba(16,185,129,0.3)' : 'var(--border)'}`,
                                borderRadius: 12, marginBottom: 8, flexWrap: 'wrap', gap: 10,
                                transition: 'all 0.18s',
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                    <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'linear-gradient(135deg,#6366F1,#EC4899)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 800, fontSize: 14, flexShrink: 0 }}>
                                        {(p.name || p.email || 'P')[0].toUpperCase()}
                                    </div>
                                    <div>
                                        <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 }}>
                                            {p.name || p.email?.split('@')[0]}
                                            {hasAccess(p.id) && <span className="badge badge-emerald"><ShieldCheck size={10} /> Consented</span>}
                                        </div>
                                        <div style={{ fontSize: 12, color: 'var(--muted)' }}>{p.email}</div>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    {p.age && <span className="badge badge-indigo">{p.age} yrs</span>}
                                    {p.bloodGroup && <span className="badge badge-rose"><Droplets size={10} />{p.bloodGroup}</span>}
                                    <span className="badge badge-violet">{p.recordCount || 0} records</span>
                                    {hasAccess(p.id) ? (
                                        <Link to={`/doctor/patient/${p.id}`} className="btn btn-primary" style={{ fontSize: 12, padding: '6px 12px' }}>
                                            View History →
                                        </Link>
                                    ) : (
                                        <button className="btn btn-ghost" style={{ fontSize: 12, padding: '6px 12px' }} onClick={() => { setEmailInput(p.email); requestAccess(p.email); }}>
                                            <Key size={12} /> Request Access
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
            </div>
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
    );
}
