import { BarChart3, Box, History, LogIn, LogOut, Moon, Settings, Sun } from 'lucide-react';
import type { User } from '../types';

export type TabKey = 'catalog' | 'movements' | 'reports' | 'admin';

interface NavbarProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  activeTab: TabKey;
  onChangeTab: (tab: TabKey) => void;
  user: User | null;
  hasToken: boolean;
  onRequireAuth: () => void;
  onLogout: () => void;
}

function getInitials(name?: string) {
  if (!name) return 'U';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('');
}

export default function Navbar({
  darkMode,
  onToggleTheme,
  activeTab,
  onChangeTab,
  user,
  hasToken,
  onRequireAuth,
  onLogout,
}: NavbarProps) {
  const headerCls = darkMode
    ? 'border-[#353445] bg-[#161520]'
    : 'border-[#C7C4D8] bg-white';
  const navWrapCls = darkMode
    ? 'border-[#353445] bg-[#1B1B27]'
    : 'border-[#C7C4D8] bg-[#F3F1FA]';
  const inactiveTabCls = darkMode
    ? 'text-[#B4B2C4] hover:text-[#E4E1EE] hover:bg-[#242332]'
    : 'text-[#464555] hover:text-[#1B1B24] hover:bg-[#ECE9F6]';
  const activeTabCls = 'bg-[#4F46E5] text-[#DAD7FF] shadow-sm';
  const utilBtnCls = darkMode
    ? 'border-[#353445] bg-[#1B1B27] text-[#E4E1EE] hover:bg-[#242332]'
    : 'border-[#C7C4D8] bg-[#F3F1FA] text-[#1B1B24] hover:bg-[#ECE9F6]';
  const mutedText = darkMode ? 'text-[#B4B2C4]' : 'text-[#464555]';

  return (
    <header className={`sticky top-0 z-30 border-b transition-colors ${headerCls}`}>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3">
        {/* Brand Identity */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#4F46E5] text-[#DAD7FF]">
            <Box className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-headline text-base font-bold leading-tight">NexusCore WMS</span>
            <span className={`text-xs leading-tight ${mutedText}`}>Warehouse Management System</span>
          </div>
        </div>

        {/* Primary Navigation Tabs */}
        <nav aria-label="Navigasi utama">
          <div className={`inline-flex items-center gap-1 rounded-xl border p-1 ${navWrapCls}`}>
            <button
              type="button"
              onClick={() => onChangeTab('catalog')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === 'catalog' ? activeTabCls : inactiveTabCls
              }`}
            >
              <Box className="h-4 w-4" />
              Katalog
            </button>
            <button
              type="button"
              onClick={() => {
                if (!hasToken) {
                  onRequireAuth();
                  return;
                }
                onChangeTab('movements');
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === 'movements' ? activeTabCls : inactiveTabCls
              }`}
            >
              <History className="h-4 w-4" />
              Riwayat Mutasi
            </button>
            <button
              type="button"
              onClick={() => {
                if (!hasToken) {
                  onRequireAuth();
                  return;
                }
                onChangeTab('reports');
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === 'reports' ? activeTabCls : inactiveTabCls
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              Laporan
            </button>
            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={() => onChangeTab('admin')}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                  activeTab === 'admin' ? activeTabCls : inactiveTabCls
                }`}
              >
                <Settings className="h-4 w-4" />
                Admin
              </button>
            )}
          </div>
        </nav>

        {/* Right Utility Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${utilBtnCls}`}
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

          {user ? (
            <>
              <div
                className={`hidden items-center gap-2.5 rounded-lg border px-3 py-1.5 sm:flex ${utilBtnCls}`}
              >
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                    darkMode
                      ? 'bg-[#413F82] text-[#E2DFFF]'
                      : 'bg-[#E2DFFF] text-[#2A276A]'
                  }`}
                >
                  {getInitials(user.full_name)}
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-semibold leading-tight">{user.full_name}</span>
                  <span className={`font-mono text-[11px] uppercase leading-tight ${mutedText}`}>
                    {user.role}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold transition-opacity hover:opacity-90 ${
                  darkMode
                    ? 'border-[#881337] bg-[#881337] text-[#FFE4E6]'
                    : 'border-[#FFE4E6] bg-[#FFE4E6] text-[#9F1239]'
                }`}
              >
                <LogOut className="h-4 w-4" />
                Keluar
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onRequireAuth}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-[#DAD7FF] transition-opacity hover:opacity-90"
            >
              <LogIn className="h-4 w-4" />
              Masuk
            </button>
          )}
        </div>
      </div>
    </header>
  );
}