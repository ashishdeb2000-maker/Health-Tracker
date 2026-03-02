import React, { useState, useEffect } from 'react';
import { User, Save, Heart, Phone, Ruler, Weight, AlertTriangle, Activity, CheckCircle, Droplets, Info } from 'lucide-react';
import { getCurrentUser, getProfile, updateProfile } from '../utils/auth';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const GENDERS = ['Male', 'Female', 'Non-binary', 'Prefer not to say'];

export default function Profile() {
    const user = getCurrentUser();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [status, setStatus] = useState(''); // 'success' | 'error'
    const [statusMsg, setStatusMsg] = useState('');

    const [form, setForm] = useState({
        name: '',
        age: '',
        gender: '',
        bloodGroup: '',
        phone: '',
        address: '',
        emergencyContact: '',
        emergencyPhone: '',
        height: '',
        weight: '',
        allergies: '',
        conditions: '',
        medications: '',
        notes: '',
    });

    useEffect(() => {
        (async () => {
            try {
                const profile = await getProfile();
                if (profile) {
                    setForm(prev => ({ ...prev, ...profile }));
                }
            } catch { /* ignore */ }
            finally { setLoading(false); }
        })();
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const handleBloodGroup = (bg) => {
        setForm(prev => ({ ...prev, bloodGroup: bg }));
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        setStatus('');
        try {
            await updateProfile(form);
            setStatus('success');
            setStatusMsg('Health profile saved successfully!');
        } catch (err) {
            setStatus('error');
            setStatusMsg(err.message || 'Failed to save profile.');
        } finally {
            setSaving(false);
            setTimeout(() => setStatus(''), 4000);
        }
    };

    const bmi = form.height && form.weight
        ? (parseFloat(form.weight) / Math.pow(parseFloat(form.height) / 100, 2)).toFixed(1)
        : null;

    if (loading) return (
        <div>
            <div className="page-header">
                <div className="skeleton" style={{ height: 28, width: 200, marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 16, width: 320 }} />
            </div>
            {[1, 2, 3].map(i => <div key={i} className="section-card" style={{ marginBottom: 16 }}>
                <div className="skeleton" style={{ height: 20, width: 160, marginBottom: 16 }} />
                <div className="form-grid">
                    {[1, 2, 3, 4].map(j => <div key={j} className="skeleton" style={{ height: 44 }} />)}
                </div>
            </div>)}
        </div>
    );

    return (
        <div>
            {/* Page Header */}
            <div className="page-header">
                <h1>🏥 Health Profile</h1>
                <p>Maintain your medical information for accurate AI analysis and doctor consultations.</p>
            </div>

            {/* Health Summary */}
            {(form.bloodGroup || form.age || form.height || form.weight) && (
                <div className="health-summary">
                    {form.bloodGroup && (
                        <div className="health-chip">
                            <Droplets size={18} style={{ color: '#EF4444' }} />
                            <div>
                                <div className="health-chip-label">Blood Type</div>
                                <div className="health-chip-value">{form.bloodGroup}</div>
                            </div>
                        </div>
                    )}
                    {form.age && (
                        <div className="health-chip">
                            <User size={18} style={{ color: '#6366F1' }} />
                            <div>
                                <div className="health-chip-label">Age</div>
                                <div className="health-chip-value">{form.age} yrs</div>
                            </div>
                        </div>
                    )}
                    {form.height && (
                        <div className="health-chip">
                            <Ruler size={18} style={{ color: '#10B981' }} />
                            <div>
                                <div className="health-chip-label">Height</div>
                                <div className="health-chip-value">{form.height} cm</div>
                            </div>
                        </div>
                    )}
                    {form.weight && (
                        <div className="health-chip">
                            <Weight size={18} style={{ color: '#F59E0B' }} />
                            <div>
                                <div className="health-chip-label">Weight</div>
                                <div className="health-chip-value">{form.weight} kg</div>
                            </div>
                        </div>
                    )}
                    {bmi && (
                        <div className="health-chip">
                            <Activity size={18} style={{ color: '#8B5CF6' }} />
                            <div>
                                <div className="health-chip-label">BMI</div>
                                <div className="health-chip-value"
                                    style={{ color: bmi < 18.5 ? '#60A5FA' : bmi < 25 ? '#10B981' : bmi < 30 ? '#F59E0B' : '#EF4444' }}>
                                    {bmi}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            <form onSubmit={handleSave}>
                {/* Status Alert */}
                {status === 'success' && (
                    <div className="alert-success" style={{ marginBottom: 20 }}>
                        <CheckCircle size={16} /> {statusMsg}
                    </div>
                )}
                {status === 'error' && (
                    <div className="alert-error" style={{ marginBottom: 20 }}>
                        <AlertTriangle size={16} /> {statusMsg}
                    </div>
                )}

                {/* Personal Info */}
                <div className="section-card">
                    <h2>
                        <span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#6366F1,#8B5CF6)' }}>
                            <User size={14} />
                        </span>
                        Personal Information
                    </h2>
                    <div className="form-grid">
                        <div className="form-field">
                            <label>Full Name</label>
                            <input name="name" value={form.name} onChange={handleChange} placeholder="Your full name" />
                        </div>
                        <div className="form-field">
                            <label>Age</label>
                            <input name="age" type="number" min="0" max="120" value={form.age} onChange={handleChange} placeholder="Years" />
                        </div>
                        <div className="form-field">
                            <label>Gender</label>
                            <select name="gender" value={form.gender} onChange={handleChange}>
                                <option value="">Select gender</option>
                                {GENDERS.map(g => <option key={g} value={g}>{g}</option>)}
                            </select>
                        </div>
                        <div className="form-field">
                            <label>Phone</label>
                            <input name="phone" value={form.phone} onChange={handleChange} placeholder="+1 555 000 0000" />
                        </div>
                        <div className="form-field full">
                            <label>Address</label>
                            <input name="address" value={form.address} onChange={handleChange} placeholder="Home address" />
                        </div>
                    </div>
                </div>

                {/* Medical Info */}
                <div className="section-card">
                    <h2>
                        <span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#EF4444,#EC4899)' }}>
                            <Heart size={14} />
                        </span>
                        Medical Information
                    </h2>

                    <div className="form-field" style={{ marginBottom: 20 }}>
                        <label>Blood Group</label>
                        <div className="blood-grid">
                            {BLOOD_GROUPS.map(bg => (
                                <button
                                    key={bg}
                                    type="button"
                                    className={`blood-pill${form.bloodGroup === bg ? ' selected' : ''}`}
                                    onClick={() => handleBloodGroup(bg)}
                                >
                                    {bg}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="form-grid">
                        <div className="form-field">
                            <label>Height (cm)</label>
                            <input name="height" type="number" min="0" max="300" value={form.height} onChange={handleChange} placeholder="e.g. 175" />
                        </div>
                        <div className="form-field">
                            <label>Weight (kg)</label>
                            <input name="weight" type="number" min="0" max="500" value={form.weight} onChange={handleChange} placeholder="e.g. 70" />
                        </div>
                        <div className="form-field full">
                            <label>Known Allergies</label>
                            <textarea name="allergies" value={form.allergies} onChange={handleChange}
                                placeholder="List any food, drug, or environmental allergies..." />
                        </div>
                        <div className="form-field full">
                            <label>Chronic Conditions / Diagnoses</label>
                            <textarea name="conditions" value={form.conditions} onChange={handleChange}
                                placeholder="e.g. Diabetes Type 2, Hypertension, Asthma..." />
                        </div>
                        <div className="form-field full">
                            <label>Current Medications</label>
                            <textarea name="medications" value={form.medications} onChange={handleChange}
                                placeholder="List current medications and dosages..." />
                        </div>
                    </div>
                </div>

                {/* Emergency Contact */}
                <div className="section-card">
                    <h2>
                        <span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#F59E0B,#EF4444)' }}>
                            <Phone size={14} />
                        </span>
                        Emergency Contact
                    </h2>
                    <div className="form-grid">
                        <div className="form-field">
                            <label>Contact Name</label>
                            <input name="emergencyContact" value={form.emergencyContact} onChange={handleChange} placeholder="Full name" />
                        </div>
                        <div className="form-field">
                            <label>Contact Phone</label>
                            <input name="emergencyPhone" value={form.emergencyPhone} onChange={handleChange} placeholder="+1 555 000 0000" />
                        </div>
                    </div>
                </div>

                {/* Additional Notes */}
                <div className="section-card">
                    <h2>
                        <span className="icon-wrap" style={{ background: 'linear-gradient(135deg,#10B981,#059669)' }}>
                            <Info size={14} />
                        </span>
                        Additional Notes
                    </h2>
                    <div className="form-field">
                        <textarea name="notes" value={form.notes} onChange={handleChange}
                            placeholder="Any other health notes, surgical history, or information for your doctor..."
                            style={{ minHeight: 120 }} />
                    </div>
                </div>

                {/* Save Button */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 4 }}>
                    <button type="submit" disabled={saving} className="btn btn-primary" style={{ fontSize: 14, padding: '13px 28px' }}>
                        {saving ? <span className="auth-spinner" /> : <Save size={16} />}
                        {saving ? 'Saving...' : 'Save Health Profile'}
                    </button>
                </div>
            </form>
        </div>
    );
}
