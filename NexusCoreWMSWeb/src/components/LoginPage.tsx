import { useState, type FormEvent } from 'react';
import { Box, Eye, EyeOff, Lock, LogIn, Mail, Moon, Sun } from 'lucide-react';

interface LoginPageProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  onSubmit: (email: string, password: string) => Promise<void>;
  error?: string | null;
}

export default function LoginPage({
  darkMode,
  onToggleTheme,
  onSubmit,
  error,
}: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const bgCls = darkMode
    ? 'bg-[#0E0D16] text-[#E4E1EE]'
    : 'bg-[#F8F7FC] text-[#1B1B24]';
  const cardCls = darkMode
    ? 'border-[#353445] bg-[#161520]'
    : 'border-[#C7C4D8] bg-white';
  const inputCls = darkMode
    ? 'border-[#353445] bg-[#1B1B27] text-[#E4E1EE] placeholder:text-[#777587] focus:border-[#C3C0FF]'
    : 'border-[#C7C4D8] bg-[#F3F1FA] text-[#1B1B24] placeholder:text-[#777587] focus:border-[#3525CD]';
  const mutedText = darkMode ? 'text-[#B4B2C4]' : 'text-[#464555]';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(email.trim(), password);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`flex min-h-screen flex-col transition-colors ${bgCls}`}>
      {/* Top right theme toggle */}
      <div className="flex justify-end p-6">
        <button
          type="button"
          onClick={onToggleTheme}
          className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
            darkMode
              ? 'border-[#353445] bg-[#1B1B27] text-[#E4E1EE] hover:bg-[#242332]'
              : 'border-[#C7C4D8] bg-white text-[#1B1B24] hover:bg-[#ECE9F6]'
          }`}
          aria-label="Ubah mode gelap atau terang"
        >
          {darkMode ? (
            <>
              <Sun className="h-4 w-4 text-[#F59E0B]" />
              <span>Mode Terang</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4 text-[#B45309]" />
              <span>Mode Gelap</span>
            </>
          )}
        </button>
      </div>

      {/* Centered Login Card */}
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
          {error && (
            <div
              role="alert"
              className={`mb-5 rounded-xl border px-4 py-3 text-xs font-medium ${
                darkMode
                  ? 'border-[#881337] bg-[#881337]/40 text-[#FFE4E6]'
                  : 'border-[#FFE4E6] bg-[#FFE4E6] text-[#9F1239]'
              }`}
            >
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-email" className="text-xs font-semibold">
                Email
              </label>
              <div className="relative flex items-center">
                <Mail className={`pointer-events-none absolute left-3 h-4 w-4 ${mutedText}`} />
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@nexuscore.com"
                  className={`w-full rounded-lg border py-2.5 pl-10 pr-4 text-sm outline-none transition-colors ${inputCls}`}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-password" className="text-xs font-semibold">
                Password
              </label>
              <div className="relative flex items-center">
                <Lock className={`pointer-events-none absolute left-3 h-4 w-4 ${mutedText}`} />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className={`w-full rounded-lg border py-2.5 pl-10 pr-10 text-sm outline-none transition-colors ${inputCls}`}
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