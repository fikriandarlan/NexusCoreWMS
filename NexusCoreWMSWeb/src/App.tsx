import { useEffect, useMemo, useState } from 'react';
import { api, ApiError } from './api';
import type { Category, CreateStockMovementPayload, MovementType, Product, StockMovement, User } from './types';
import LoginPage from './components/LoginPage';
import Navbar, { type TabKey } from './components/Navbar';
import StockBarChart from './components/StockBarChart';
import StatsCards from './components/StatsCards';
import CatalogSection from './components/CatalogSection';
import MovementsSection from './components/MovementsSection';
import ReportsSection from './components/ReportsSection';
import AdminSection from './components/AdminSection';
import AuthModal from './components/modals/AuthModal';
import MovementModal from './components/modals/MovementModal';
import ProductModal from './components/modals/ProductModal';

const TOKEN_KEY = 'nexuscore_wms_token';
const THEME_KEY = 'nexuscore_wms_theme';

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved ? saved === 'dark' : true;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('catalog');

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [cacheStatus, setCacheStatus] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(0);
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [movementFilter, setMovementFilter] = useState('');

  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [movementTarget, setMovementTarget] = useState<{ product: Product; type: MovementType } | null>(null);
  const [productModalState, setProductModalState] = useState<{ open: boolean; editing: Product | null }>({
    open: false,
    editing: null,
  });

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }
    api
      .me(token)
      .then((res) => setUser(res.data))
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setUser(null);
      });
  }, [token]);

  const loadCatalog = async () => {
    setLoading(true);
    try {
      const [catRes, prodRes] = await Promise.all([
        api.listCategories(),
        api.listProducts({
          search: search.trim() || undefined,
          category_id: selectedCategory || undefined,
        }),
      ]);
      setCategories(catRes.data || []);
      setProducts(prodRes.data || []);
      setCacheStatus(prodRes.cacheStatus || null);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal memuat katalog gudang');
    } finally {
      setLoading(false);
    }
  };

  const loadMovements = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await api.listStockMovements(token, {
        movement_type: movementFilter || undefined,
        limit: 100,
      });
      setMovements(res.data || []);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal memuat riwayat mutasi');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, [selectedCategory]);

  useEffect(() => {
    if ((activeTab === 'movements' || activeTab === 'reports') && token) {
      loadMovements();
    }
  }, [activeTab, movementFilter, token]);

  const filteredProducts = useMemo(
    () => products.filter((p) => (!onlyLowStock ? true : p.stock <= (p.min_stock ?? 5))),
    [products, onlyLowStock]
  );

  const stats = useMemo(
    () => ({
      totalSku: products.length,
      totalUnits: products.reduce((sum, p) => sum + p.stock, 0),
      lowStockCount: products.filter((p) => p.stock <= (p.min_stock ?? 5)).length,
    }),
    [products]
  );

  const handleAuthSubmit = async (
    mode: 'login' | 'register',
    data: { fullName: string; email: string; password: string }
  ) => {
    try {
      const res =
        mode === 'login'
          ? await api.login(data.email, data.password)
          : await api.register(data.fullName, data.email, data.password);
      const authToken = res.data.access_token ?? res.data.token;
      localStorage.setItem(TOKEN_KEY, authToken);
      setToken(authToken);
      setUser(res.data.user);
      setShowAuthModal(false);
      showToast('success', mode === 'login' ? 'Berhasil login' : 'Registrasi berhasil');
    } catch (err) {
      showToast('error', err instanceof ApiError ? err.message : 'Autentikasi gagal');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setMovements([]);
    setActiveTab('catalog');
    showToast('success', 'Anda telah keluar');
  };

  const handleRecordMovement = async (payload: CreateStockMovementPayload) => {
    if (!token) return;
    try {
      await api.recordStockMovement(token, payload);
      setMovementTarget(null);
      showToast('success', `Mutasi ${payload.movement_type} berhasil dicatat`);
      await loadCatalog();
      if ((activeTab === 'movements' || activeTab === 'reports')) await loadMovements();
    } catch (err) {
      showToast('error', err instanceof ApiError ? err.message : 'Gagal mencatat mutasi stok');
    }
  };

  const handleSaveProduct = async (data: {
    category_id: number | null;
    sku: string;
    name: string;
    description: string;
    price: number;
    stock: number;
    min_stock: number;
    location: string;
    is_active: boolean;
  }) => {
    if (!token) return;
    try {
      if (productModalState.editing) {
        await api.updateProduct(token, productModalState.editing.id, {
          category_id: data.category_id,
          name: data.name,
          description: data.description,
          price: data.price,
          stock: data.stock,
          min_stock: data.min_stock,
          location: data.location,
          is_active: data.is_active,
        });
        showToast('success', 'Produk berhasil diperbarui');
      } else {
        await api.createProduct(token, {
          category_id: data.category_id,
          sku: data.sku,
          name: data.name,
          description: data.description,
          price: data.price,
          stock: data.stock,
          min_stock: data.min_stock,
          location: data.location,
        });
        showToast('success', 'Produk baru ditambahkan');
      }
      setProductModalState({ open: false, editing: null });
      await loadCatalog();
    } catch (err) {
      showToast('error', err instanceof ApiError ? err.message : 'Gagal menyimpan produk');
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    if (!token || !confirm(`Hapus produk "${p.name}" (${p.sku}) dari gudang?`)) return;
    try {
      await api.deleteProduct(token, p.id);
      showToast('success', 'Produk berhasil dihapus');
      await loadCatalog();
    } catch (err) {
      showToast('error', err instanceof ApiError ? err.message : 'Gagal menghapus produk');
    }
  };

  const handleCreateCategory = async (name: string, description: string) => {
    if (!token) return;
    try {
      await api.createCategory(token, { name, description });
      showToast('success', 'Kategori ditambahkan');
      await loadCatalog();
    } catch (err) {
      showToast('error', err instanceof ApiError ? err.message : 'Gagal menambah kategori');
    }
  };

  if (!token || !user) {
    return (
      <LoginPage
        darkMode={false}
        onSubmit={async (email, password) => {
          const res = await api.login(email, password);
          const authToken = res.data.access_token ?? res.data.token;
          localStorage.setItem(TOKEN_KEY, authToken);
          setToken(authToken);
          setUser(res.data.user);
        }}
      />
    );
  }

  return (
    <div className={`min-h-screen transition-colors ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {toast && (
        <div
          className={`fixed top-6 left-1/2 z-[100] animate-toast-in rounded-xl border px-5 py-3 text-sm font-medium shadow-xl ${
            toast.type === 'success'
              ? 'border-emerald-500 bg-emerald-600 text-white'
              : 'border-rose-500 bg-rose-600 text-white'
          }`}
        >
          {toast.message}
        </div>
      )}

      <Navbar
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((d) => !d)}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        user={user}
        hasToken={!!token}
        onRequireAuth={() => setShowAuthModal(true)}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6">
        <StatsCards
          totalSku={stats.totalSku}
          totalUnits={stats.totalUnits}
          lowStockCount={stats.lowStockCount}
          cacheStatus={cacheStatus}
          darkMode={darkMode}
        />

        {activeTab === 'catalog' && (
          <StockBarChart darkMode={darkMode} products={products} />
        )}

        {activeTab === 'catalog' && (
          <CatalogSection
            darkMode={darkMode}
            categories={categories}
            products={filteredProducts}
            search={search}
            onSearchChange={setSearch}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            onlyLowStock={onlyLowStock}
            onToggleLowStock={() => setOnlyLowStock((v) => !v)}
            loading={loading}
            onRefresh={loadCatalog}
            onOpenMovement={(product, type) => {
              if (!token) {
                setShowAuthModal(true);
                showToast('error', 'Silakan login terlebih dahulu untuk mencatat mutasi stok');
                return;
              }
              setMovementTarget({ product, type });
            }}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsSection
            darkMode={darkMode}
            products={products}
            movements={movements}
            loading={loading}
            onRefresh={() => {
              loadCatalog();
              loadMovements();
            }}
          />
        )}

        {activeTab === 'movements' && (
          <MovementsSection
            darkMode={darkMode}
            movements={movements}
            movementFilter={movementFilter}
            onFilterChange={setMovementFilter}
            loading={loading}
            onRefresh={loadMovements}
          />
        )}

        {activeTab === 'admin' && user?.role === 'admin' && (
          <AdminSection
            token={token}
            darkMode={darkMode}
            products={products}
            categories={categories}
            onAddProduct={() => setProductModalState({ open: true, editing: null })}
            onEditProduct={(p) => setProductModalState({ open: true, editing: p })}
            onDeleteProduct={handleDeleteProduct}
            onCreateCategory={handleCreateCategory}
          />
        )}
      </main>

      {showAuthModal && (
        <AuthModal darkMode={darkMode} onClose={() => setShowAuthModal(false)} onSubmit={handleAuthSubmit} />
      )}

      {movementTarget && (
        <MovementModal
          darkMode={darkMode}
          product={movementTarget.product}
          defaultType={movementTarget.type}
          onClose={() => setMovementTarget(null)}
          onSubmit={handleRecordMovement}
        />
      )}

      {productModalState.open && (
        <ProductModal
          darkMode={darkMode}
          categories={categories}
          editingProduct={productModalState.editing}
          onClose={() => setProductModalState({ open: false, editing: null })}
          onSubmit={handleSaveProduct}
        />
      )}
    </div>
  );
}