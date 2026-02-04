import React, { useState } from 'react';
import { useAuth } from '@/store/authContext';
import { useToast } from '@/store/ToastContext';
import { LoginSchema } from '@/lib/validation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useNavigate } from 'react-router-dom';
import { Loader2, ArrowLeft } from 'lucide-react';
import './Login.css';

export default function Login() {
    const [phone, setPhone] = useState('');
    const [pin, setPin] = useState('');
    const { login, isLoading } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState('');
    const { showToast } = useToast();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault(); // STOP RELOAD
        setError('');

        try {
            // 1. Zod Validation
            const validation = LoginSchema.safeParse({ phone, pin });

            if (!validation.success) {
                const zodError = validation.error;
                const firstError = zodError.issues?.[0]?.message || 'Input tidak valid';
                setError(firstError);
                showToast(firstError, 'error');
                return;
            }

            // 2. Auth Process
            const result = await login(phone, pin);

            if (result.success && result.workshopId) {
                showToast('Login Berhasil!', 'success');

                // FORCE HARD RELOAD (Stabil & Anti-Mental)
                const targetUrl = result.role === 'cashier'
                    ? `/pos/${result.workshopId}`
                    : `/dashboard/${result.workshopId}`;

                // Delay sejenak biar toast terbaca
                setTimeout(() => {
                    window.location.assign(targetUrl);
                }, 500);

            } else {
                const errMsg = result.error || 'Login gagal / Data Workshop tidak ditemukan';
                setError(errMsg);
                showToast(errMsg, 'error');
            }
        } catch (err) {
            console.error(err);
            setError('Terjadi kesalahan sistem');
            showToast('Terjadi kesalahan sistem', 'error');
        }
    };

    return (
        <div className="login-container">
            {/* Background Decorations */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="bg-blob blob-1"></div>
                <div className="bg-blob blob-2"></div>
                <div className="bg-blob blob-3"></div>
            </div>

            {/* Removed Absolute Back Button */}

            <Card className="login-card">
                <CardHeader className="login-header relative">
                    <Button
                        variant="ghost"
                        size="sm"
                        className="absolute left-4 top-4 text-slate-400 hover:text-blue-600 p-0 h-auto hover:bg-transparent transition-colors"
                        onClick={() => navigate('/')}
                    >
                        <ArrowLeft size={24} />
                    </Button>

                    <div className="brand-icon mt-4">
                        <span className="brand-text">BP</span>
                    </div>
                    <h2 className="welcome-title">Selamat Datang</h2>
                    <p className="welcome-subtitle">Masuk untuk mengelola kasir</p>
                </CardHeader>
                <CardContent className="px-8 pb-8">
                    <form onSubmit={handleSubmit} className="login-form">
                        <div className="form-group">
                            <Label htmlFor="phone" className="form-label">Nomor HP</Label>
                            <Input
                                id="phone"
                                type="tel"
                                placeholder="08xxxxxxxxxx"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                required
                                className="input-phone"
                            />
                        </div>
                        <div className="form-group">
                            <div className="flex justify-between">
                                <Label htmlFor="pin" className="form-label">PIN</Label>
                            </div>
                            <Input
                                id="pin"
                                type="password"
                                placeholder="• • • • • •"
                                maxLength={6}
                                value={pin}
                                onChange={(e) => setPin(e.target.value)}
                                required
                                className="input-pin"
                            />
                        </div>
                        {error && (
                            <div className="error-message">
                                {error}
                            </div>
                        )}
                        <Button type="submit" className="submit-btn" disabled={isLoading}>
                            {isLoading ? <Loader2 className="spin-loader" /> : null}
                            {isLoading ? 'Memproses...' : 'Masuk Aplikasi'}
                        </Button>
                        <div className="mt-4 text-center">
                            <p className="text-sm text-slate-500">
                                Belum punya akun?{' '}
                                <span
                                    onClick={() => navigate('/register')}
                                    className="font-bold text-blue-600 hover:underline cursor-pointer"
                                >
                                    Daftar Owner
                                </span>
                            </p>
                        </div>
                    </form>

                    <div className="footer-text">
                        <p>© 2026 BluePOS Indonesia - v1.0.0</p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
