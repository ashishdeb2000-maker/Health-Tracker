import React, { useState, useRef } from 'react';
import { UploadCloud, FileImage, Sparkles, Pill, Check, X, Loader2, MessageSquare, Send, AlertTriangle, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { api } from '../../utils/api';

const SCAN_TYPES = [
    { value: 'prescription', label: 'Prescription 💊' },
    { value: 'lab_report', label: 'Lab Report 🧪' },
    { value: 'xray', label: 'X-Ray / MRI 🏥' },
    { value: 'other', label: 'Other Document 📄' },
];

export default function Upload() {
    const fileRef = useRef();
    const msgEndRef = useRef();

    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [title, setTitle] = useState('');
    const [scanType, setScanType] = useState('prescription');
    const [phase, setPhase] = useState('idle'); // idle | scanning | done | saving | saved | error
    const [errMsg, setErrMsg] = useState('');

    // AI Results
    const [scanResult, setScanResult] = useState(null);
    const [medicines, setMedicines] = useState([]); // editable list
    const [showRaw, setShowRaw] = useState(false);

    // Chat
    const [messages, setMessages] = useState([
        { role: 'ai', text: "Hi! I'm your HealthTrack AI. Upload a prescription image and I'll extract all medicines for you. You can also ask me any health questions!" }
    ]);
    const [chatInput, setChatInput] = useState('');
    const [chatLoading, setChatLoading] = useState(false);

    const handleFile = (f) => {
        if (!f) return;
        setFile(f);
        setPhase('idle');
        setScanResult(null);
        setMedicines([]);
        const reader = new FileReader();
        reader.onload = e => setPreview(e.target.result);
        reader.readAsDataURL(f);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        const f = e.dataTransfer.files[0];
        if (f) handleFile(f);
    };

    const scanPrescription = async () => {
        if (!file) return;
        setPhase('scanning');
        setErrMsg('');

        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const base64 = e.target.result;
                const data = await api.post('/ai/scan-prescription', { imageBase64: base64, mimeType: file.type });
                setScanResult(data);
                setMedicines((data.medicines || []).map(m => ({ ...m, selected: true })));
                setPhase('done');

                const aiMsg = data._demo
                    ? `⚠️ Running in demo mode (no API key). Here's a sample extraction. ${data.medicines.length} medicines found.`
                    : `✅ Scan complete! I found ${data.medicines?.length || 0} medicine(s) in this prescription. You can edit them below and save directly to your Medications tracker.`;
                addAiMsg(aiMsg);
                setTitle(title || `Prescription — ${new Date().toLocaleDateString()}`);
            } catch (err) {
                setPhase('error');
                setErrMsg(err.message);
            }
        };
        reader.readAsDataURL(file);
    };

    const saveToRecord = async () => {
        if (!file) return;
        setPhase('saving');
        try {
            const reader = new FileReader();
            reader.onload = async (e) => {
                const fileDataB64 = e.target.result;

                // Save to generic records archive
                await api.post('/records', {
                    title: title || 'Uploaded Document',
                    type: scanType,
                    fileData: fileDataB64,
                    fileType: file.type,
                    aiExtracted: scanResult,
                });

                // Also save image directly into the Documents store
                await api.post('/prescriptions', {
                    title: title || `${scanType === 'prescription' ? 'Prescription' : scanType === 'lab_report' ? 'Lab Report' : scanType === 'xray' ? 'X-Ray / MRI' : 'Document'} — ${new Date().toLocaleDateString()}`,
                    docType: scanType,
                    date: new Date().toISOString().split('T')[0],
                    notes: scanResult ? `AI extracted ${scanResult.medicines?.length || 0} medicine(s)` : '',
                    imageData: fileDataB64,
                    imageType: file.type,
                });

                // Also save confirmed medicines
                const confirmed = medicines.filter(m => m.selected);
                for (const med of confirmed) {
                    await api.post('/medications', {
                        name: med.name,
                        dosage: med.dosage,
                        frequency: med.frequency,
                        duration: med.duration,
                        instructions: med.instructions,
                        notes: med.notes,
                        status: 'active',
                        source: 'prescription_scan',
                    });
                }
                setPhase('saved');
                addAiMsg(`🎉 Saved! Archived to Documents & Records. ${confirmed.length} medicine(s) added to Medications tracker.`);
            };
            reader.readAsDataURL(file);
        } catch (err) {
            setPhase('error');
            setErrMsg(err.message);
        }
    };

    const toggleMed = (i) => {
        setMedicines(prev => prev.map((m, idx) => idx === i ? { ...m, selected: !m.selected } : m));
    };

    const editMed = (i, field, val) => {
        setMedicines(prev => prev.map((m, idx) => idx === i ? { ...m, [field]: val } : m));
    };

    const addAiMsg = (text) => {
        setMessages(prev => [...prev, { role: 'ai', text }]);
        setTimeout(() => msgEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    };

    const sendChat = async () => {
        const q = chatInput.trim();
        if (!q || chatLoading) return;
        setChatInput('');
        setMessages(prev => [...prev, { role: 'user', text: q }]);
        setChatLoading(true);
        try {
            const data = await api.post('/ai/chat', { question: q });
            setMessages(prev => [...prev, { role: 'ai', text: data.reply }]);
        } catch (err) {
            setMessages(prev => [...prev, { role: 'ai', text: `Sorry, I couldn't process that: ${err.message}` }]);
        } finally {
            setChatLoading(false);
            setTimeout(() => msgEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
        }
    };

    return (
        <div>
            <div className="page-header">
                <h1>📤 Upload & AI Scanner</h1>
                <p>Upload prescriptions or medical documents. Our AI will extract medicines automatically.</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, alignItems: 'start' }}>
                {/* ── Main Upload Panel ── */}
                <div>
                    {/* Drop Zone */}
                    <div className="section-card" style={{ marginBottom: 20 }}>
                        <div
                            onDrop={handleDrop}
                            onDragOver={e => e.preventDefault()}
                            onClick={() => fileRef.current?.click()}
                            style={{
                                border: `2px dashed ${file ? 'var(--indigo)' : 'var(--border)'}`,
                                borderRadius: 14, padding: 32,
                                textAlign: 'center', cursor: 'pointer',
                                background: file ? 'rgba(99,102,241,0.04)' : 'transparent',
                                transition: 'all 0.2s',
                            }}>
                            <input ref={fileRef} type="file" accept="image/*,.pdf" style={{ display: 'none' }}
                                onChange={e => handleFile(e.target.files[0])} />
                            {preview ? (
                                <img src={preview} alt="Preview" style={{ maxHeight: 180, borderRadius: 10, objectFit: 'contain', display: 'block', margin: '0 auto 16px' }} />
                            ) : (
                                <UploadCloud size={40} style={{ color: 'var(--muted)', marginBottom: 12 }} />
                            )}
                            <div style={{ fontWeight: 700, color: file ? 'var(--text)' : 'var(--muted)' }}>
                                {file ? file.name : 'Drop file here or click to browse'}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                                Supports: JPG, PNG, PDF (max 10MB)
                            </div>
                        </div>
                    </div>

                    {/* Meta Fields */}
                    <div className="section-card" style={{ marginBottom: 20 }}>
                        <h2><span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#6366F1,#8B5CF6)' }}><FileImage size={14} /></span>Document Details</h2>
                        <div className="form-grid">
                            <div className="form-field">
                                <label>Title</label>
                                <input value={title} onChange={e => setTitle(e.target.value)} placeholder={`e.g. ${new Date().toLocaleDateString()} Prescription`} />
                            </div>
                            <div className="form-field">
                                <label>Type</label>
                                <select value={scanType} onChange={e => setScanType(e.target.value)}>
                                    {SCAN_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                                </select>
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
                            {scanType === 'prescription' && file && (phase === 'idle' || phase === 'error') && (
                                <button className="btn btn-primary" onClick={scanPrescription} disabled={phase === 'scanning'}>
                                    <Sparkles size={15} /> Scan with AI
                                </button>
                            )}
                            {(phase === 'done' || phase === 'saved') && (
                                <button className="btn btn-ghost" onClick={() => { setFile(null); setPreview(null); setScanResult(null); setMedicines([]); setPhase('idle'); setTitle(''); }}>
                                    <RefreshCw size={14} /> Start Over
                                </button>
                            )}
                            {file && phase !== 'scanning' && scanType !== 'prescription' && (
                                <button className="btn btn-primary" onClick={saveToRecord} disabled={phase === 'saving' || phase === 'saved'}>
                                    {phase === 'saved' ? <><Check size={14} /> Saved!</> : phase === 'saving' ? <><Loader2 size={14} className="spin" /> Saving…</> : <><Check size={14} /> Save Document</>}
                                </button>
                            )}
                        </div>

                        {phase === 'scanning' && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 16, padding: 14, background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 10 }}>
                                <Loader2 size={18} style={{ color: '#818CF8', animation: 'spin 0.8s linear infinite' }} />
                                <div>
                                    <div style={{ fontWeight: 700, fontSize: 13, color: '#A5B4FC' }}>AI Scanning Prescription…</div>
                                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>Extracting medicine names, dosages, and instructions</div>
                                </div>
                            </div>
                        )}
                        {phase === 'error' && (
                            <div className="alert-error" style={{ marginTop: 12 }}><AlertTriangle size={14} />{errMsg}</div>
                        )}
                    </div>

                    {/* AI Extraction Results */}
                    {(phase === 'done' || phase === 'saved') && scanResult && (
                        <div className="section-card">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                                <h2 style={{ marginBottom: 0 }}>
                                    <span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#10B981,#059669)' }}><Pill size={14} /></span>
                                    Extracted Medicines ({medicines.filter(m => m.selected).length} selected)
                                </h2>
                                {scanResult._demo && (
                                    <span className="badge badge-amber">Demo Mode</span>
                                )}
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
                                {medicines.map((med, i) => (
                                    <div key={i} style={{
                                        border: `1px solid ${med.selected ? 'rgba(99,102,241,0.25)' : 'var(--border)'}`,
                                        borderRadius: 12, padding: 16,
                                        background: med.selected ? 'rgba(99,102,241,0.06)' : 'rgba(255,255,255,0.02)',
                                        transition: 'all 0.15s',
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: med.selected ? 12 : 0 }}>
                                            <button onClick={() => toggleMed(i)} style={{
                                                width: 22, height: 22, borderRadius: 6, border: `2px solid ${med.selected ? 'var(--indigo)' : 'var(--border)'}`,
                                                background: med.selected ? 'var(--indigo)' : 'transparent', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                            }}>
                                                {med.selected && <Check size={12} />}
                                            </button>
                                            <div style={{ fontWeight: 700, fontSize: 15, color: med.selected ? 'var(--text)' : 'var(--muted)' }}>{med.name}</div>
                                            {med.dosage && <span className="badge badge-indigo">{med.dosage}</span>}
                                            {med.frequency && <span className="badge badge-violet">{med.frequency}</span>}
                                        </div>
                                        {med.selected && (
                                            <div className="form-grid" style={{ marginTop: 8 }}>
                                                <div className="form-field">
                                                    <label>Dosage</label>
                                                    <input value={med.dosage || ''} onChange={e => editMed(i, 'dosage', e.target.value)} placeholder="e.g. 500mg" />
                                                </div>
                                                <div className="form-field">
                                                    <label>Frequency</label>
                                                    <input value={med.frequency || ''} onChange={e => editMed(i, 'frequency', e.target.value)} placeholder="e.g. Twice daily" />
                                                </div>
                                                <div className="form-field">
                                                    <label>Duration</label>
                                                    <input value={med.duration || ''} onChange={e => editMed(i, 'duration', e.target.value)} placeholder="e.g. 7 days" />
                                                </div>
                                                <div className="form-field">
                                                    <label>Instructions</label>
                                                    <input value={med.instructions || ''} onChange={e => editMed(i, 'instructions', e.target.value)} placeholder="e.g. Take after food" />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {/* Raw Text Toggle */}
                            {scanResult.rawText && (
                                <div>
                                    <button className="btn btn-ghost" style={{ fontSize: 12, marginBottom: 8 }} onClick={() => setShowRaw(p => !p)}>
                                        {showRaw ? <ChevronUp size={12} /> : <ChevronDown size={12} />} {showRaw ? 'Hide' : 'Show'} Raw Extracted Text
                                    </button>
                                    {showRaw && (
                                        <pre style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', borderRadius: 10, padding: 14, fontSize: 12, color: 'var(--muted)', overflowX: 'auto', whiteSpace: 'pre-wrap' }}>
                                            {scanResult.rawText}
                                        </pre>
                                    )}
                                </div>
                            )}

                            {phase !== 'saved' && (
                                <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={saveToRecord} disabled={phase === 'saving'}>
                                    {phase === 'saving' ? <><Loader2 size={14} style={{ animation: 'spin 0.8s linear infinite' }} /> Saving…</> : <><Check size={14} /> Save {medicines.filter(m => m.selected).length} Medicine(s) + Archive</>}
                                </button>
                            )}
                            {phase === 'saved' && (
                                <div className="alert-success" style={{ marginTop: 16 }}><Check size={14} /> Successfully saved! Check your Medications tracker.</div>
                            )}
                        </div>
                    )}
                </div>

                {/* ── AI Chat Side Panel ── */}
                <div className="section-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', height: 'calc(100vh - 180px)', position: 'sticky', top: 80 }}>
                    <h2 style={{ marginBottom: 16, fontSize: 14 }}>
                        <span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#8B5CF6,#EC4899)' }}>
                            <Sparkles size={12} />
                        </span>
                        AI Health Assistant
                    </h2>

                    {/* Messages */}
                    <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12, paddingRight: 4 }}>
                        {messages.map((m, i) => (
                            <div key={i} style={{
                                display: 'flex',
                                justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start',
                            }}>
                                <div style={{
                                    maxWidth: '85%',
                                    padding: '10px 14px',
                                    borderRadius: m.role === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                                    background: m.role === 'user' ? 'linear-gradient(135deg,var(--indigo),var(--violet))' : 'rgba(255,255,255,0.06)',
                                    border: m.role === 'user' ? 'none' : '1px solid var(--border)',
                                    fontSize: 13,
                                    lineHeight: 1.5,
                                    color: 'var(--text)',
                                }}>
                                    {m.text}
                                </div>
                            </div>
                        ))}
                        {chatLoading && (
                            <div>
                                <div style={{ padding: '10px 14px', background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)', borderRadius: '14px 14px 14px 4px', display: 'inline-flex', gap: 4 }}>
                                    {[0, 1, 2].map(i => <span key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--muted)', display: 'inline-block', animation: `bounce 1s ${i * 0.15}s infinite` }} />)}
                                </div>
                            </div>
                        )}
                        <div ref={msgEndRef} />
                    </div>

                    {/* Input */}
                    <div style={{ display: 'flex', gap: 8 }}>
                        <input
                            value={chatInput}
                            onChange={e => setChatInput(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && sendChat()}
                            placeholder="Ask about medicines or health…"
                            style={{
                                flex: 1, padding: '10px 14px',
                                background: 'rgba(255,255,255,0.04)',
                                border: '1px solid var(--border)',
                                borderRadius: 10, color: 'var(--text)',
                                fontSize: 13, fontFamily: 'inherit', outline: 'none',
                            }}
                        />
                        <button onClick={sendChat} disabled={!chatInput.trim() || chatLoading} className="btn btn-primary" style={{ padding: '10px 14px' }}>
                            <Send size={14} />
                        </button>
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes bounce {
                    0%,80%,100%{transform:translateY(0)}
                    40%{transform:translateY(-6px)}
                }
                @keyframes spin {
                    to{transform:rotate(360deg)}
                }
            `}</style>
        </div>
    );
}
