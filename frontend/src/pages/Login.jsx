import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { loginUser, isValidGmail } from '../utils/auth';
import { Activity, Eye, EyeOff, Shield, Zap } from 'lucide-react';

export default function Login() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!isValidGmail(email)) {
            setError('Please enter a valid Gmail address (@gmail.com).');
            return;
        }
        setLoading(true);
        const result = await loginUser(email, password);
        setLoading(false);
        if (result.success) {
            navigate(result.user.role === 'doctor' ? '/doctor' : '/patient');
        } else {
            setError(result.message || 'Authentication failed. Please try again.');
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-blob auth-blob-1" />
            <div className="auth-blob auth-blob-2" />
            <div className="auth-blob auth-blob-3" />

            <div className="auth-card">
                {/* Logo */}
                <div className="auth-logo">
                    <div className="auth-logo-icon">
                        <Activity size={32} />
                        <div className="auth-logo-badge"><Shield size={10} /></div>
                    </div>
                    <h1 className="auth-logo-text">HealthTrack</h1>
                    <p className="auth-logo-sub">AI Medical Intelligence Portal</p>
                </div>

                {/* Error */}
                {error && (
                    <div className="auth-error">
                        <Zap size={14} /> {error}
                    </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="auth-field">
                        <label>Gmail Address</label>
                        <input
                            type="email"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            placeholder="yourname@gmail.com"
                            required
                        />
                        <span className="auth-field-hint">Only @gmail.com accounts supported</span>
                    </div>

                    <div className="auth-field">
                        <label>Password</label>
                        <div className="auth-input-wrap">
                            <input
                                type={showPass ? 'text' : 'password'}
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                placeholder="••••••••"
                                required
                            />
                            <button type="button" className="auth-eye" onClick={() => setShowPass(p => !p)}>
                                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                    </div>

                    <button type="submit" disabled={loading} className="auth-btn">
                        {loading ? (
                            <span className="auth-spinner" />
                        ) : (
                            <><Activity size={16} /> Access Portal</>
                        )}
                    </button>
                </form>

                <p className="auth-footer">
                    No account?{' '}
                    <Link to="/signup">Create Identity →</Link>
                </p>
            </div>
        </div>
    );
}
