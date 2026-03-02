import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    UploadCloud, Trash2, ZoomIn, X, Loader2,
    FileImage, AlertTriangle, Check, FolderOpen
} from 'lucide-react';
import { api } from '../../utils/api';

// ─── Document type config (matches AI Scanner) ───────────────────────────────
const DOC_TYPES = [
    { value: 'prescription', label: 'Prescription 💊' },
    { value: 'lab_report', label: 'Lab Report 🧪' },
    { value: 'xray', label: 'X-Ray / MRI 🏥' },
    { value: 'other', label: 'Other Document 📄' },
];

const DOC_LABEL = Object.fromEntries(DOC_TYPES.map(({ value, label }) => [value, label]));

// ─── Helpers ──────────────────────────────────────────────────────────────────
const toBase64 = (file) =>
    new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = (e) => resolve(e.target.result);
        r.onerror = reject;
        r.readAsDataURL(file);
    });

const fmtDate = (iso) =>
    iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

// ─── Lightbox ─────────────────────────────────────────────────────────────────
function Lightbox({ doc, onClose }) {
    const [full, setFull] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        (async () => {
            try {
                const data = await api.get(`/prescriptions/${doc.id}`);
                setFull(data);
            } finally {
                setLoading(false);
            }
        })();
    }, [doc.id]);

    useEffect(() => {
        const handler = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [onClose]);

    return (
        <div
            onClick={onClose}
            style={{
                position: 'fixed', inset: 0, zIndex: 1000,
                background: 'rgba(0,0,0,0.88)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                backdropFilter: 'blur(6px)',
                animation: 'fadeIn 0.18s ease',
            }}
        >
            <div onClick={(e) => e.stopPropagation()} style={{ position: 'relative', maxWidth: '90vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
                    <div>
                        <div style={{ fontWeight: 800, fontSize: 16, color: '#F1F5F9' }}>{doc.title}</div>
                        <div style={{ fontSize: 12, color: '#64748B' }}>
                            {DOC_LABEL[doc.docType] || doc.docType} · {fmtDate(doc.date || doc.createdAt)}
                        </div>
                    </div>
                    <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, padding: '6px 10px', color: '#F1F5F9', cursor: 'pointer' }}>
                        <X size={16} />
                    </button>
                </div>

                <div style={{ background: '#0D1628', borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 200 }}>
                    {loading ? (
                        <div style={{ padding: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, color: '#64748B' }}>
                            <Loader2 size={28} style={{ animation: 'spin 0.8s linear infinite' }} />
                            <span style={{ fontSize: 13 }}>Loading image…</span>
                        </div>
                    ) : full?.imageData ? (
                        <img src={full.imageData} alt={doc.title} style={{ maxWidth: '85vw', maxHeight: '75vh', objectFit: 'contain', display: 'block' }} />
                    ) : (
                        <div style={{ padding: 40, color: '#64748B', fontSize: 13 }}>Image not available</div>
                    )}
                </div>

                {doc.notes && (
                    <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#94A3B8' }}>
                        📝 {doc.notes}
                    </div>
                )}
            </div>
        </div>
    );
}

// ─── Main component ────────────────────────────────────────────────────────────
export default function Documents() {
    const fileRef = useRef();

    // Upload form state
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [title, setTitle] = useState('');
    const [docType, setDocType] = useState('prescription');
    const [notes, setNotes] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState('');
    const [saved, setSaved] = useState(false);

    // Gallery state
    const [docs, setDocs] = useState([]);
    const [listLoading, setListLoading] = useState(true);
    const [deleting, setDeleting] = useState(null);
    const [filterType, setFilterType] = useState('all');

    // Lightbox
    const [lightbox, setLightbox] = useState(null);

    // ── Fetch list ──────────────────────────────────────────────────────────────
    const fetchList = useCallback(async () => {
        setListLoading(true);
        try {
            const data = await api.get('/prescriptions');
            setDocs(data);
        } finally {
            setListLoading(false);
        }
    }, []);

    useEffect(() => { fetchList(); }, [fetchList]);

    // ── File pick ───────────────────────────────────────────────────────────────
    const handleFile = async (f) => {
        if (!f || !f.type.startsWith('image/')) return;
        setFile(f);
        setSaved(false);
        setSaveError('');
        const b64 = await toBase64(f);
        setPreview(b64);
        if (!title) setTitle(`${DOC_TYPES.find(t => t.value === docType)?.label?.split(' ')[0] || 'Document'} — ${new Date().toLocaleDateString()}`);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
    };

    // When docType changes, update title hint
    const handleTypeChange = (val) => {
        setDocType(val);
        setTitle(''); // reset so new default is generated on next upload
    };

    // ── Save ────────────────────────────────────────────────────────────────────
    const handleSave = async () => {
        if (!file || !preview) return;
        setSaving(true);
        setSaveError('');
        try {
            await api.post('/prescriptions', {
                title: title || `${DOC_TYPES.find(t => t.value === docType)?.label?.split(' ')[0]} — ${new Date().toLocaleDateString()}`,
                docType,
                notes,
                date,
                imageData: preview,
                imageType: file.type,
            });
            setSaved(true);
            setFile(null); setPreview(null); setTitle('');
            setNotes(''); setDate(new Date().toISOString().split('T')[0]);
            await fetchList();
        } catch (err) {
            setSaveError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const reset = () => {
        setFile(null); setPreview(null); setTitle('');
        setNotes(''); setSaveError(''); setSaved(false);
        setDate(new Date().toISOString().split('T')[0]);
    };

    // ── Delete ──────────────────────────────────────────────────────────────────
    const handleDelete = async (id) => {
        setDeleting(id);
        try {
            await api.delete(`/prescriptions/${id}`);
            setDocs((prev) => prev.filter((d) => d.id !== id));
        } finally {
            setDeleting(null);
        }
    };

    const filteredDocs = filterType === 'all' ? docs : docs.filter(d => d.docType === filterType);

    return (
        <div>
            {lightbox && <Lightbox doc={lightbox} onClose={() => setLightbox(null)} />}

            <div className="page-header">
                <h1>🗂️ Documents</h1>
                <p>Store prescriptions, lab reports, X-rays and other medical documents as images.</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '420px 1fr', gap: 20, alignItems: 'start' }}>

                {/* ── Upload Panel ── */}
                <div className="section-card">
                    <h2>
                        <span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#6366F1,#8B5CF6)' }}>
                            <UploadCloud size={14} />
                        </span>
                        Upload Document
                    </h2>

                    {/* Type selector */}
                    <div className="form-field" style={{ marginBottom: 14 }}>
                        <label>Document Type</label>
                        <select value={docType} onChange={(e) => handleTypeChange(e.target.value)}>
                            {DOC_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                        </select>
                    </div>

                    {/* Drop zone */}
                    <div
                        onDrop={handleDrop}
                        onDragOver={(e) => e.preventDefault()}
                        onClick={() => !preview && fileRef.current?.click()}
                        style={{
                            border: `2px dashed ${preview ? 'var(--indigo)' : 'var(--border)'}`,
                            borderRadius: 14, padding: preview ? 0 : 28,
                            textAlign: 'center', cursor: preview ? 'default' : 'pointer',
                            background: preview ? 'transparent' : 'rgba(99,102,241,0.03)',
                            overflow: 'hidden', transition: 'all 0.2s',
                            marginBottom: 16, position: 'relative',
                        }}
                    >
                        <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
                            onChange={(e) => handleFile(e.target.files[0])} />
                        {preview ? (
                            <>
                                <img src={preview} alt="Preview" style={{ width: '100%', maxHeight: 220, objectFit: 'contain', display: 'block', borderRadius: 10 }} />
                                <button onClick={(e) => { e.stopPropagation(); reset(); }} style={{
                                    position: 'absolute', top: 8, right: 8,
                                    background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: 6,
                                    padding: '4px 8px', cursor: 'pointer', color: '#F1F5F9',
                                    display: 'flex', alignItems: 'center', gap: 4, fontSize: 12,
                                }}>
                                    <X size={12} /> Remove
                                </button>
                            </>
                        ) : (
                            <>
                                <UploadCloud size={36} style={{ color: 'var(--muted)', marginBottom: 10 }} />
                                <div style={{ fontWeight: 700, color: 'var(--muted)', fontSize: 14 }}>Drop image here or click to browse</div>
                                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>JPG, PNG, WEBP</div>
                            </>
                        )}
                    </div>

                    {/* Meta fields */}
                    <div className="form-grid">
                        <div className="form-field">
                            <label>Title</label>
                            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`e.g. Dr. Hossain — ${new Date().toLocaleDateString()}`} />
                        </div>
                        <div className="form-field">
                            <label>Date</label>
                            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                        </div>
                        <div className="form-field" style={{ gridColumn: '1 / -1' }}>
                            <label>Notes (optional)</label>
                            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. 7-day course, take after meals" />
                        </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
                        <button className="btn btn-primary" onClick={handleSave} disabled={!preview || saving} style={{ opacity: (!preview || saving) ? 0.6 : 1 }}>
                            {saving
                                ? <><Loader2 size={14} style={{ animation: 'spin 0.8s linear infinite' }} /> Saving…</>
                                : <><Check size={14} /> Save Document</>}
                        </button>
                        {preview && !saving && (
                            <button className="btn btn-ghost" onClick={reset}><X size={14} /> Clear</button>
                        )}
                    </div>

                    {saved && <div className="alert-success" style={{ marginTop: 12 }}><Check size={14} /> Document saved!</div>}
                    {saveError && <div className="alert-error" style={{ marginTop: 12 }}><AlertTriangle size={14} /> {saveError}</div>}
                </div>

                {/* ── Gallery ── */}
                <div className="section-card">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
                        <h2 style={{ marginBottom: 0 }}>
                            <span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#10B981,#059669)' }}>
                                <FolderOpen size={14} />
                            </span>
                            Saved Documents ({filteredDocs.length}{filterType !== 'all' ? ` of ${docs.length}` : ''})
                        </h2>
                        {/* Filter pills */}
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {[{ value: 'all', label: 'All' }, ...DOC_TYPES].map(t => (
                                <button key={t.value} onClick={() => setFilterType(t.value)} style={{
                                    padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600,
                                    border: `1px solid ${filterType === t.value ? 'var(--indigo)' : 'var(--border)'}`,
                                    background: filterType === t.value ? 'rgba(99,102,241,0.15)' : 'transparent',
                                    color: filterType === t.value ? '#A5B4FC' : 'var(--muted)',
                                    cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
                                }}>
                                    {t.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {listLoading ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 68, borderRadius: 12 }} />)}
                        </div>
                    ) : filteredDocs.length === 0 ? (
                        <div className="empty-state" style={{ padding: 40 }}>
                            <FileImage size={36} style={{ marginBottom: 12, color: 'var(--muted)' }} />
                            <h3>{filterType === 'all' ? 'No documents yet' : `No ${DOC_LABEL[filterType]?.split(' ')[0] || filterType} documents`}</h3>
                            <p>Upload your first document using the panel on the left.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {filteredDocs.map((doc) => (
                                <div key={doc.id} style={{
                                    display: 'flex', alignItems: 'center', gap: 14,
                                    background: 'rgba(255,255,255,0.03)',
                                    border: '1px solid var(--border)',
                                    borderRadius: 12, padding: '12px 14px',
                                    transition: 'border-color 0.15s',
                                }}
                                    onMouseEnter={(e) => e.currentTarget.style.borderColor = 'rgba(99,102,241,0.35)'}
                                    onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border)'}
                                >
                                    {/* Zoom button */}
                                    <button onClick={() => setLightbox(doc)} title="View full image" style={{
                                        width: 52, height: 52, borderRadius: 10, flexShrink: 0,
                                        background: 'linear-gradient(135deg,rgba(99,102,241,0.15),rgba(139,92,246,0.15))',
                                        border: '1px solid rgba(99,102,241,0.2)',
                                        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        color: '#818CF8', transition: 'all 0.15s',
                                    }}
                                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(99,102,241,0.25)'}
                                        onMouseLeave={(e) => e.currentTarget.style.background = 'linear-gradient(135deg,rgba(99,102,241,0.15),rgba(139,92,246,0.15))'}
                                    >
                                        <ZoomIn size={20} />
                                    </button>

                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            {doc.title}
                                        </div>
                                        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                                            <span className="badge badge-indigo" style={{ fontSize: 10 }}>{DOC_LABEL[doc.docType] || doc.docType || 'Document'}</span>
                                            {fmtDate(doc.date || doc.createdAt)}
                                            {doc.notes && <span>· {doc.notes}</span>}
                                        </div>
                                    </div>

                                    <button onClick={() => handleDelete(doc.id)} disabled={deleting === doc.id} title="Delete" style={{
                                        flexShrink: 0, background: 'transparent',
                                        border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8,
                                        padding: '6px 8px', cursor: deleting === doc.id ? 'wait' : 'pointer',
                                        color: '#FCA5A5', display: 'flex', alignItems: 'center', transition: 'all 0.15s',
                                    }}
                                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}
                                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                                    >
                                        {deleting === doc.id ? <Loader2 size={14} style={{ animation: 'spin 0.8s linear infinite' }} /> : <Trash2 size={14} />}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <style>{`
                @keyframes spin { to { transform: rotate(360deg); } }
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
            `}</style>
        </div>
    );
}
