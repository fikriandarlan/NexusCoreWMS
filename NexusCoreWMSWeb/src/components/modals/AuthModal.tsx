import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';

interface AuthModalProps {
  darkMode: boolean;
  onClose: () => void;
  onSubmit: (mode: 'login' | 'register', data: { fullName: string; email: string; password: string }) => Promise<void>;
}

export default function AuthModal({ darkMode, onClose, onSubmit }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const cardCls = darkMode
    ? 'bg-slate-900 border-slate-800'
    : 'bg-white border-slate-200 shadow-xl';
  const mutedText = darkMode ? 'text-slate-400' : 'text-slate-500';
  const inputCls = darkMode
    ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-indigo-500';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit(mode, { fullName, email, password });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className={`w-full max-w-md rounded-2xl border p-6 ${cardCls}`}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold">{mode === 'login' ? 'Masuk ke NexusCore WMS' : 'Daftar Akun Baru'}</h3>
          <button onClick={onClose} className={mutedText}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <div>
              <label className={`mb-1 block text-xs font-medium ${mutedText}`}>Nama Lengkap <span className="text-rose-500">*</span></label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputCls}`}
              />
            </div>
          )}
          <div>
            <label className={`mb-1 block text-xs font-medium ${mutedText}`}>Email <span className="text-rose-500">*</span></label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputCls}`}
            />
          </div>
          <div>
            <label className={`mb-1 block text-xs font-medium ${mutedText}`}>Password <span className="text-rose-500">*</span></label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputCls}`}
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            {mode === 'login' ? 'Masuk' : 'Daftar'}
          </button>
        </form>

        <p className={`mt-4 text-center text-xs ${mutedText}`}>
          {mode === 'login' ? 'Belum punya akun?' : 'Sudah punya akun?'}{' '}
          <button
            type="button"
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            className="font-semibold text-indigo-400 hover:underline"
          >
            {mode === 'login' ? 'Daftar di sini' : 'Masuk'}
          </button>
        </p>
      </div>
    </div>
  );
}