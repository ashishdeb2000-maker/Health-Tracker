import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { signupUser, isValidGmail } from '../utils/auth';
import { UserPlus, Eye, EyeOff, Zap, CheckCircle } from 'lucide-react';

export default function Signup() {
    const navigate = useNavigate();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!isValidGmail(email)) { setError('Only Gmail accounts (@gmail.com) are allowed.'); return; }
        if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
        if (password !== confirm) { setError('Passwords do not match.'); return; }

        setLoading(true);
        const result = await signupUser(email, password, name);
        setLoading(false);
        if (result.success) {
            navigate(result.user.role === 'doctor' ? '/doctor' : '/patient');
        } else {
            setError(result.message || 'Registration failed. Please try again.');
        }
    };

    const gmailOk = isValidGmail(email);

    return (
        <div className="auth-page">
            <div className="auth-blob auth-blob-1" style={{ background: 'radial-gradient(circle, rgba(236,72,153,0.35) 0%, transparent 70%)' }} />
            <div className="auth-blob auth-blob-2" style={{ background: 'radial-gradient(circle, rgba(79,70,229,0.25) 0%, transparent 70%)' }} />
            <div className="auth-blob auth-blob-3" style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.15) 0%, transparent 70%)' }} />

            <div className="auth-card">
                <div className="auth-logo">
                    <div className="auth-logo-icon" style={{ background: 'linear-gradient(135deg, #EC4899, #BE185D)' }}>
                        <UserPlus size={32} />
                    </div>
                    <h1 className="auth-logo-text">Create Account</h1>
                    <p className="auth-logo-sub">Join the HealthTrack Intelligence Network</p>
                </div>

                {error && <div className="auth-error"><Zap size={14} /> {error}</div>}

                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="auth-field">
                        <label>Full Name</label>
                        <input
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="Your full name"
                            required
                        />
                    </div>

                    <div className="auth-field">
                        <label>Gmail Address</label>
                        <div className="auth-input-wrap">
                            <input
                                type="email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                placeholder="yourname@gmail.com"
                                required
                            />
                            {email && (
                                <span className={`auth-eye ${gmailOk ? 'text-emerald' : 'text-rose'}`}>
                                    {gmailOk ? <CheckCircle size={16} /> : <Zap size={16} />}
                                </span>
                            )}
                        </div>
                        <span className="auth-field-hint">
                            {email && !gmailOk ? '⚠ Only @gmail.com supported' : 'Only @gmail.com accounts allowed'}
                        </span>
                    </div>

                    <div className="auth-field">
                        <label>Password</label>
                        <div className="auth-input-wrap">
                            <input
                                type={showPass ? 'text' : 'password'}
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                placeholder="Min. 6 characters"
                                required
                                minLength={6}
                            />
                            <button type="button" className="auth-eye" onClick={() => setShowPass(p => !p)}>
                                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                    </div>

                    <div className="auth-field">
                        <label>Confirm Password</label>
                        <input
                            type={showPass ? 'text' : 'password'}
                            value={confirm}
                            onChange={e => setConfirm(e.target.value)}
                            placeholder="Re-enter password"
                            required
                        />
                    </div>

                    <div className="auth-role-hint">
                        <span>👨‍⚕️ Doctor?</span> Use an email containing "doctor" (e.g., doctor.name@gmail.com)
                    </div>

                    <button type="submit" disabled={loading} className="auth-btn"
                        style={{ background: 'linear-gradient(135deg, #EC4899, #7C3AED)' }}>
                        {loading ? <span className="auth-spinner" /> : <><UserPlus size={16} /> Register Identity</>}
                    </button>
                </form>

                <p className="auth-footer">
                    Already have an account? <Link to="/login">Sign In →</Link>
                </p>
            </div>
        </div>
    );
}
