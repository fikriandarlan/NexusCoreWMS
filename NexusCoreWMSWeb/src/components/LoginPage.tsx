import { useState, type FormEvent } from 'react';
import { AlertCircle, Box, Eye, EyeOff, Lock, LogIn, Mail } from 'lucide-react';

interface LoginPageProps {
  darkMode: boolean;
  onSubmit: (email: string, password: string) => Promise<void>;
  error?: string | null;
}

function formatLoginError(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('invalid email or password') || lower.includes('401') || lower.includes('unauthorized')) {
    return 'Email atau password yang Anda masukkan salah.';
  }
  if (lower.includes('deactivated') || lower.includes('inactive') || lower.includes('nonaktif') || lower.includes('403')) {
    return 'Akun Anda telah dinonaktifkan. Silakan hubungi Super Admin.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Tidak dapat terhubung ke server. Pastikan backend sedang berjalan.';
  }
  return raw;
}

export default function LoginPage({
  darkMode,
  onSubmit,
  error,
}: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const displayError = localError || (error ? formatLoginError(error) : null);

  const bgCls = darkMode
    ? 'bg-[#0E0D16] text-[#E4E1EE]'
    : 'bg-[#F8F7FC] text-[#1B1B24]';
  const cardCls = darkMode
    ? 'border-[#353445] bg-[#161520]'
    : 'border-[#C7C4D8] bg-white';
  const inputBaseCls = darkMode
    ? 'bg-[#1B1B27] text-[#E4E1EE] placeholder:text-[#777587]'
    : 'bg-[#F3F1FA] text-[#1B1B24] placeholder:text-[#777587]';
  const inputBorderCls = displayError
    ? darkMode
      ? 'border-rose-500/80 focus:border-rose-400'
      : 'border-rose-400 focus:border-rose-500'
    : darkMode
    ? 'border-[#353445] focus:border-[#C3C0FF]'
    : 'border-[#C7C4D8] focus:border-[#3525CD]';
  const mutedText = darkMode ? 'text-[#B4B2C4]' : 'text-[#464555]';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setLocalError('Email dan password wajib diisi.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setLocalError('Format email tidak valid.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(trimmedEmail, password);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk. Silakan coba lagi.';
      setLocalError(formatLoginError(msg));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`flex min-h-screen flex-col transition-colors ${bgCls}`}>
      <div className="flex justify-end p-6" />

      <main className="flex flex-1 items-center justify-center px-6 pb-16">
        <div className={`w-full max-w-md rounded-2xl border p-8 shadow-sm ${cardCls}`}>
          {/* Brand */}
          <div className="mb-8 flex flex-col items-center text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#4F46E5] text-[#DAD7FF]">
              <Box className="h-6 w-6" />
            </div>
            <h1 className="font-headline text-2xl font-bold tracking-tight">NexusCore WMS</h1>
            <p className={`mt-1 text-sm ${mutedText}`}>
              Masuk untuk mengakses sistem manajemen gudang
            </p>
          </div>

          {/* Error Banner */}
          {displayError && (
            <div
              role="alert"
              className={`mb-5 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium ${
                darkMode
                  ? 'border-rose-500/40 bg-rose-950/50 text-rose-200'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
              <span>{displayError}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-email" className="text-xs font-semibold">
                Email <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center">
                <Mail className={`pointer-events-none absolute left-3 h-4 w-4 ${mutedText}`} />
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  placeholder="admin@nexuscore.com"
                  className={`w-full rounded-lg border py-2.5 pl-10 pr-4 text-sm outline-none transition-colors ${inputBaseCls} ${inputBorderCls}`}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-password" className="text-xs font-semibold">
                Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center">
                <Lock className={`pointer-events-none absolute left-3 h-4 w-4 ${mutedText}`} />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  placeholder="Masukkan password"
                  className={`w-full rounded-lg border py-2.5 pl-10 pr-10 text-sm outline-none transition-colors ${inputBaseCls} ${inputBorderCls}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className={`absolute right-3 ${mutedText} hover:opacity-80`}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-[#DAD7FF] transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {submitting ? 'Memproses...' : 'Masuk ke Dashboard'}
            </button>
          </form>

          <p className={`mt-6 text-center text-xs ${mutedText}`}>
            Warehouse Management System &bull; Akses terbatas
          </p>
        </div>
      </main>
    </div>
  );
}