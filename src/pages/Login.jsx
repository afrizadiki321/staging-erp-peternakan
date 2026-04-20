import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Egg, Eye, EyeOff, Lock, Mail, ArrowRight, ShieldAlert } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import {
    hashPassword, isHashed,
    checkLoginRateLimit, recordFailedLogin, resetLoginAttempts
} from '../lib/security';

export default function Login({ onLogin }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [lockoutMsg, setLockoutMsg] = useState('');
    const navigate = useNavigate();

    // Check rate limit on mount and periodically
    useEffect(() => {
        const check = () => {
            const result = checkLoginRateLimit();
            if (!result.allowed) {
                setLockoutMsg(result.message);
            } else {
                setLockoutMsg('');
            }
        };
        check();
        const interval = setInterval(check, 1000);
        return () => clearInterval(interval);
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        // Check rate limit
        const rateCheck = checkLoginRateLimit();
        if (!rateCheck.allowed) {
            setLockoutMsg(rateCheck.message);
            return;
        }

        setIsLoading(true);

        // Simulate authentication delay
        await new Promise(r => setTimeout(r, 800));

        if (supabase) {
            try {
                // Try to find user by email in users table
                const { data: usersFound, error: userError } = await supabase
                    .from('users')
                    .select('*')
                    .ilike('email', email.trim());
                
                const userData = (!userError && usersFound && usersFound.length > 0) ? usersFound[0] : null;

                if (!userError && userData) {
                    // User found in database
                    // Check if user is active
                    if (userData.is_active === false) {
                        setError('Akun Anda sudah dinonaktifkan. Hubungi administrator.');
                        setIsLoading(false);
                        return;
                    }

                    // Check password
                    if (userData.password !== undefined && userData.password !== null) {
                        let passwordMatch = false;

                        if (isHashed(userData.password)) {
                            // Password already hashed - compare hashes
                            const inputHash = await hashPassword(password);
                            passwordMatch = (userData.password === inputHash);
                        } else {
                            // Legacy plain text password - compare directly
                            passwordMatch = (userData.password === password);

                            // Auto-migrate: hash the plain text password in DB
                            if (passwordMatch) {
                                try {
                                    const hashedPw = await hashPassword(password);
                                    await supabase.from('users').update({ password: hashedPw }).eq('id', userData.id);
                                } catch (e) { /* ignore migration error */ }
                            }
                        }

                        if (!passwordMatch) {
                            const remaining = recordFailedLogin();
                            setError(`Password salah.${remaining > 0 ? ` (${remaining} percobaan tersisa)` : ''}`);
                            setIsLoading(false);
                            return;
                        }
                    } else {
                        // Password column not migrated yet, check against admin_password from app_settings
                        try {
                            const { data: pwData } = await supabase.from('app_settings').select('value').eq('key', 'admin_password').single();
                            const adminPassword = pwData?.value || import.meta.env.VITE_DEFAULT_PASSWORD || '';
                            if (password !== adminPassword) {
                                const remaining = recordFailedLogin();
                                setError(`Password salah.${remaining > 0 ? ` (${remaining} percobaan tersisa)` : ''}`);
                                setIsLoading(false);
                                return;
                            }
                        } catch (e) {
                            if (password !== (import.meta.env.VITE_DEFAULT_PASSWORD || '')) {
                                const remaining = recordFailedLogin();
                                setError(`Password salah.${remaining > 0 ? ` (${remaining} percobaan tersisa)` : ''}`);
                                setIsLoading(false);
                                return;
                            }
                        }
                    }

                    // Login success! Reset rate limit & log
                    resetLoginAttempts();
                    try {
                        await supabase.from('security_logs').insert({
                            action: 'login',
                            detail: `Login berhasil sebagai ${userData.name} (${userData.role}) - ${email}`,
                            user_agent: navigator.userAgent
                        });
                    } catch (err) { /* ignore */ }

                    onLogin({ 
                        id: userData.id,
                        name: userData.name, 
                        role: userData.role, 
                        email: userData.email,
                        phone: userData.phone
                    });
                    navigate('/');
                    return;
                }

                // User not found
                const remaining = recordFailedLogin();
                setError(`Email atau password salah.${remaining > 0 ? ` (${remaining} percobaan tersisa)` : ''}`);
                setIsLoading(false);
            } catch (err) {
                setError('Terjadi kesalahan. Silakan coba lagi.');
                setIsLoading(false);
            }
        } else {
            // Fallback tanpa Supabase
            setError('Database tidak terhubung.');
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
                        <p>Sistem manajemen peternakan terintegrasi dengan fitur lengkap: manajemen ternak, inventori, penjualan, dan keuangan.</p>

                        <div className="branding-features">
                            <div className="branding-feature">
                                <div className="feature-dot"></div>
                                <span>Dashboard & Analitik Real-time</span>
                            </div>
                            <div className="branding-feature">
                                <div className="feature-dot"></div>
                                <span>Manajemen Ternak & Inventory</span>
                            </div>
                            {/* [HIDDEN] E-Commerce feature
                            <div className="branding-feature">
                                <div className="feature-dot"></div>
                                <span>E-Commerce & Toko Online</span>
                            </div>
                            */}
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
                        <p>© {new Date().getFullYear()} AyamKu ERP. All rights reserved. Built with ❤️ <a href="https://dickyafriza.github.io/" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }} onMouseOver={e => e.target.style.textDecoration = 'underline'} onMouseOut={e => e.target.style.textDecoration = 'none'}>Muhammad Dicky Afriza</a></p>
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
                            <p>Masuk ke akun Anda</p>
                        </div>

                        <form onSubmit={handleSubmit} className="login-form">
                            {lockoutMsg && (
                                <div className="login-error" style={{ background: 'rgba(239,68,68,0.12)', borderColor: 'rgba(239,68,68,0.3)' }}>
                                    <ShieldAlert size={16} />
                                    <p>{lockoutMsg}</p>
                                </div>
                            )}

                            {error && !lockoutMsg && (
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
                                        placeholder="email@ayamsejahtera.com"
                                        value={email}
                                        onChange={e => setEmail(e.target.value)}
                                        required
                                        autoComplete="email"
                                        disabled={!!lockoutMsg}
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
                                        disabled={!!lockoutMsg}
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
                                disabled={isLoading || !!lockoutMsg}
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

                        {/* [HIDDEN] E-Commerce guest button */}
                        {/* <button
                            className="login-guest-btn"
                            onClick={() => navigate('/shop')}
                        >
                            🛒 Kunjungi Toko Online (Guest)
                        </button> */}

                        <div className="login-demo-info">
                            <p><strong>Akun Tersedia:</strong></p>
                            <div style={{ fontSize: '0.78rem', display: 'flex', flexDirection: 'column', gap: 3, marginTop: 4 }}>
                                <p>👤 <code>dicky@ayamsejahtera.com</code> <span style={{ color: '#a78bfa' }}>(Admin)</span></p>
                                <p>👤 <code>budi@ayamsejahtera.com</code> <span style={{ color: '#60a5fa' }}>(Operator)</span></p>
                                <p>👤 <code>siti@ayamsejahtera.com</code> <span style={{ color: '#34d399' }}>(Kasir)</span></p>
                                <p>👤 <code>dedi@ayamsejahtera.com</code> <span style={{ color: '#fb923c' }}>(Petugas)</span></p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
