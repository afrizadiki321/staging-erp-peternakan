import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Egg, Eye, EyeOff, Lock, Mail, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function Login({ onLogin }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        // Simulate authentication delay
        await new Promise(r => setTimeout(r, 800));

        // Check password from Supabase if available
        let adminPassword = 'admin123';
        if (supabase) {
            try {
                const { data } = await supabase.from('app_settings').select('value').eq('key', 'admin_password').single();
                if (data && data.value) {
                    adminPassword = data.value;
                }
            } catch (err) {
                // Fallback to default if table doesn't exist yet
            }
        }

        if (email === 'admin@ayamku.com' && password === adminPassword) {
            // Log login to security_logs
            if (supabase) {
                try {
                    await supabase.from('security_logs').insert({
                        action: 'login',
                        detail: `Login berhasil sebagai ${email}`,
                        user_agent: navigator.userAgent
                    });
                } catch (err) { /* ignore if table doesn't exist */ }
            }
            onLogin({ name: 'Dicky Peternak', role: 'Administrator', email });
            navigate('/');
        } else {
            setError('Email atau password salah.');
            setIsLoading(false);
        }
    };


    return (
        <div className="login-page">
            {/* Animated background shapes */}
            <div className="login-bg-shapes">
                <div className="shape shape-1"></div>
                <div className="shape shape-2"></div>
                <div className="shape shape-3"></div>
                <div className="shape shape-4"></div>
                <div className="shape shape-5"></div>
            </div>

            <div className="login-container">
                {/* Left: Branding panel */}
                <div className="login-branding">
                    <div className="branding-content">
                        <div className="branding-logo">
                            <div className="branding-logo-icon">
                                <Egg size={32} />
                            </div>
                            <h1>AyamKu ERP</h1>
                        </div>
                        <h2>Kelola Peternakan Anda dengan Mudah & Modern</h2>
                        <p>Sistem manajemen peternakan terintegrasi dengan fitur lengkap: manajemen ternak, inventori, penjualan, keuangan, dan toko online.</p>

                        <div className="branding-features">
                            <div className="branding-feature">
                                <div className="feature-dot"></div>
                                <span>Dashboard & Analitik Real-time</span>
                            </div>
                            <div className="branding-feature">
                                <div className="feature-dot"></div>
                                <span>Manajemen Ternak & Inventory</span>
                            </div>
                            <div className="branding-feature">
                                <div className="feature-dot"></div>
                                <span>E-Commerce & Toko Online</span>
                            </div>
                            <div className="branding-feature">
                                <div className="feature-dot"></div>
                                <span>Laporan Keuangan Lengkap</span>
                            </div>
                        </div>

                        <div className="branding-stats">
                            <div className="branding-stat">
                                <span className="stat-num">12.5K+</span>
                                <span className="stat-text">Ayam Terkelola</span>
                            </div>
                            <div className="branding-stat">
                                <span className="stat-num">10K+</span>
                                <span className="stat-text">Telur/Hari</span>
                            </div>
                            <div className="branding-stat">
                                <span className="stat-num">99%</span>
                                <span className="stat-text">Uptime</span>
                            </div>
                        </div>
                    </div>
                    <div className="branding-footer">
                        <p>© 2026 AyamKu ERP. All rights reserved.</p>
                    </div>
                </div>

                {/* Right: Login form */}
                <div className="login-form-section">
                    <div className="login-form-wrapper">
                        <div className="login-form-header">
                            <div className="mobile-logo">
                                <Egg size={24} />
                                <span>AyamKu ERP</span>
                            </div>
                            <h2>Selamat Datang! 👋</h2>
                            <p>Masuk ke akun administrator Anda</p>
                        </div>

                        <form onSubmit={handleSubmit} className="login-form">
                            {error && (
                                <div className="login-error">
                                    <span>⚠️</span>
                                    <p>{error}</p>
                                </div>
                            )}

                            <div className="login-field">
                                <label htmlFor="login-email">Email</label>
                                <div className="login-input-wrapper">
                                    <Mail size={18} className="login-input-icon" />
                                    <input
                                        id="login-email"
                                        type="email"
                                        placeholder="admin@ayamku.com"
                                        value={email}
                                        onChange={e => setEmail(e.target.value)}
                                        required
                                        autoComplete="email"
                                    />
                                </div>
                            </div>

                            <div className="login-field">
                                <label htmlFor="login-password">Password</label>
                                <div className="login-input-wrapper">
                                    <Lock size={18} className="login-input-icon" />
                                    <input
                                        id="login-password"
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="Masukkan password"
                                        value={password}
                                        onChange={e => setPassword(e.target.value)}
                                        required
                                        autoComplete="current-password"
                                    />
                                    <button
                                        type="button"
                                        className="login-toggle-pw"
                                        onClick={() => setShowPassword(!showPassword)}
                                        tabIndex={-1}
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>

                            <div className="login-options">
                                <label className="login-remember">
                                    <input type="checkbox" />
                                    <span>Ingat saya</span>
                                </label>
                                <a href="#" className="login-forgot">Lupa password?</a>
                            </div>

                            <button
                                type="submit"
                                className={`login-submit ${isLoading ? 'loading' : ''}`}
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <div className="login-spinner"></div>
                                ) : (
                                    <>
                                        Masuk
                                        <ArrowRight size={18} />
                                    </>
                                )}
                            </button>
                        </form>

                        <div className="login-divider">
                            <span>atau</span>
                        </div>

                        <button
                            className="login-guest-btn"
                            onClick={() => navigate('/shop')}
                        >
                            🛒 Kunjungi Toko Online (Guest)
                        </button>

                        <div className="login-demo-info">
                            <p><strong>Demo Account:</strong></p>
                            <p>Email: <code>admin@ayamku.com</code></p>
                            <p>Password: <code>admin123</code></p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
