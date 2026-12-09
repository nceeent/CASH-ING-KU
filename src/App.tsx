import { useEffect, useMemo, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from './firebase';
import {
  CaseMaterial,
  FILTER_CATEGORIES,
  FilterCategory,
  INITIAL_CATALOG_SEED,
  OrderItem,
  Product,
  ProductCategory,
  StockStatus,
  buildWhatsAppUrl,
  formatRupiah,
  formatSupportedTypesLabel,
} from './data/catalog';
import { ProductImage } from './components/ProductImage';
import { OrderModal } from './components/OrderModal';
import { OrderBagDrawer } from './components/OrderBagDrawer';
import { ReviewsSection } from './components/ReviewsSection';
import { AdminPage } from './components/AdminPage';

function isAdminPath(pathname: string): boolean {
  return pathname.replace(/\/+$/, '') === '/admin';
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState<FilterCategory>('Semua');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [bagItems, setBagItems] = useState<OrderItem[]>([]);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const path = 'catalogCases';
    const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(50));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: Product[] = snapshot.docs.map((snap) => {
          const data = snap.data();
          const category: ProductCategory =
            data.kategori === 'iPhone' ||
            data.kategori === 'Samsung' ||
            data.kategori === 'Android Lain' ||
            data.kategori === 'Custom Desain'
              ? data.kategori
              : 'iPhone';
          const material: CaseMaterial =
            data.bahan === 'Softcase' || data.bahan === 'Hardcase' || data.bahan === 'MagSafe'
              ? data.bahan
              : 'Softcase';
          const stockStatus: StockStatus =
            data.status === 'Ready Stock' || data.status === 'Pre-Order'
              ? data.status
              : 'Ready Stock';

          return {
            id: snap.id,
            namaDesain: typeof data.namaDesain === 'string' ? data.namaDesain : '',
            kategori: category,
            daftarTipeHp: Array.isArray(data.daftarTipeHp)
              ? data.daftarTipeHp.filter((v): v is string => typeof v === 'string')
              : [],
            bahan: material,
            harga: typeof data.harga === 'number' ? data.harga : 0,
            status: stockStatus,
            deskripsiSingkat:
              typeof data.deskripsiSingkat === 'string' ? data.deskripsiSingkat : '',
            imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
            imageAlt: typeof data.imageAlt === 'string' ? data.imageAlt : '',
          };
        });
        setCatalogProducts(items);
        setCatalogLoading(false);
      },
      (error) => {
        setCatalogLoading(false);
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (err) {
          setAsyncError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    );

    return unsubscribe;
  }, []);

  const navigateHome = () => {
    window.history.pushState({}, '', '/');
    setPathname('/');
  };

  const navigateAdmin = () => {
    window.history.pushState({}, '', '/admin');
    setPathname('/admin');
  };

  const isUsingFallback = !catalogLoading && catalogProducts.length === 0;
  const activeCatalog = catalogProducts.length > 0 ? catalogProducts : INITIAL_CATALOG_SEED;

  const filteredProducts = useMemo(() => {
    if (selectedFilter === 'Semua') return activeCatalog;
    return activeCatalog.filter((product) => product.kategori === selectedFilter);
  }, [activeCatalog, selectedFilter]);

  const totalBagCount = useMemo(
    () => bagItems.reduce((sum, item) => sum + item.quantity, 0),
    [bagItems]
  );

  if (isAdminPath(pathname)) {
    return <AdminPage user={user} authReady={authReady} onNavigateHome={navigateHome} />;
  }

  const handleAddToBag = (
    product: Product,
    selectedModel: string,
    customNote: string,
    quantity: number
  ) => {
    const key = `${product.id}__${selectedModel}__${customNote}`;
    setBagItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [...prev, { key, product, selectedModel, customNote, quantity }];
    });
  };

  const handleUpdateQuantity = (key: string, delta: number) => {
    setBagItems((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setBagItems((prev) => prev.filter((item) => item.key !== key));
  };

  const handleClearBag = () => {
    setBagItems([]);
  };

  const heroWhatsAppUrl = buildWhatsAppUrl(
    'Halo CASH ING KU, saya ingin tanya dan pesan casing HP.'
  );

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* (1) Bagian Atas / Hero */}
      <header className="w-full border-b border-light-outline-variant bg-light-surface">
        <div className="max-w-5xl mx-auto px-page-margin md:px-gutter-xl py-section md:py-16 flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-md max-w-prose">
            <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container">
              <span className="material-symbols-outlined text-label-lg text-light-primary" aria-hidden="true">
                shield
              </span>
              <span className="font-label text-label-sm">Katalog Resmi</span>
            </div>

            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface tracking-tight text-balance">
              CASH ING KU
            </h1>

            <p className="font-body text-body-md text-light-on-surface-muted text-pretty">
              Casing HP kekinian dengan desain eksklusif, material anti-menguning, dan perlindungan tahan
              benturan untuk pemakaian harian.
            </p>
          </div>

          {/* Keunggulan ringkas */}
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-card border border-light-outline-variant text-light-on-surface font-label text-label-sm">
              <span className="material-symbols-outlined text-label-lg text-light-primary" aria-hidden="true">
                palette
              </span>
              <span>Desain Eksklusif</span>
            </span>
            <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-card border border-light-outline-variant text-light-on-surface font-label text-label-sm">
              <span className="material-symbols-outlined text-label-lg text-light-primary" aria-hidden="true">
                auto_awesome
              </span>
              <span>Anti-Menguning</span>
            </span>
            <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-card border border-light-outline-variant text-light-on-surface font-label text-label-sm">
              <span className="material-symbols-outlined text-label-lg text-light-primary" aria-hidden="true">
                verified_user
              </span>
              <span>Tahan Benturan</span>
            </span>
          </div>

          {/* Tombol Utama */}
          <div className="pt-gutter-xs">
            <a
              href={heroWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary px-gutter-xl py-gutter-md rounded-md font-label text-label-lg transition-colors duration-state-change ease-state-change hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                chat
              </span>
              <span>Pesan via WhatsApp / DM Instagram</span>
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-page-margin md:px-gutter-xl py-section flex flex-col gap-section">
        {/* (2) Bagian Katalog Produk (diambil dari Firestore) */}
        <section aria-labelledby="katalog-heading" className="flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h2 id="katalog-heading" className="font-headline text-headline-md text-light-on-surface">
              Katalog Pilihan
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-muted">
              Pilih kategori HP kamu untuk melihat desain dan ketersediaan stok.
            </p>
          </div>

          {/* Filter Kategori */}
          <div role="group" aria-label="Filter kategori casing HP" className="flex flex-wrap items-center gap-gutter-sm">
            {FILTER_CATEGORIES.map((category) => {
              const isSelected = selectedFilter === category;
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedFilter(category)}
                  className={`inline-flex items-center justify-center px-gutter-lg py-gutter-sm rounded-full border font-label text-label-lg transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                    isSelected
                      ? 'bg-light-primary text-light-on-primary border-light-primary'
                      : 'bg-light-surface-card text-light-on-surface border-light-outline-variant hover:bg-light-secondary-container'
                  }`}
                >
                  <span>{category}</span>
                </button>
              );
            })}
          </div>

          {isUsingFallback && (
            <div className="rounded-lg bg-light-secondary-container border border-light-outline-variant px-gutter-lg py-gutter-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm">
              <p className="font-body text-body-sm text-light-on-secondary-container">
                Database Firestore masih kosong sehingga katalog awal ditampilkan sementara. Buka halaman Admin untuk memindahkan 6 menu ini ke Firestore.
              </p>
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  navigateAdmin();
                }}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-md bg-light-primary text-light-on-primary font-label text-label-sm hover:opacity-90 whitespace-nowrap shrink-0"
              >
                <span>Buka Admin</span>
              </a>
            </div>
          )}

          {/* Grid Kartu Produk */}
          {catalogLoading ? (
            <div className="bg-light-surface-card border border-light-outline-variant rounded-lg p-gutter-xl text-center">
              <p className="font-body text-body-md text-light-on-surface-muted">Memuat katalog dari database...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-light-surface-card border border-light-outline-variant rounded-lg p-gutter-xl text-center flex flex-col items-center gap-gutter-xs">
              <span className="material-symbols-outlined text-[32px] text-light-on-surface-muted" aria-hidden="true">
                inventory_2
              </span>
              <p className="font-title text-title-md text-light-on-surface">
                Belum ada casing di kategori ini
              </p>
              <p className="font-body text-body-sm text-light-on-surface-muted">
                Silakan pilih kategori HP lainnya.
              </p>
            </div>
          ) : (
            <div id="catalog-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
              {filteredProducts.map((product) => (
                <article
                  key={product.id}
                  className="h-full bg-light-surface-card text-light-on-surface-card border border-light-outline-variant rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-gutter-md">
                    <button
                      type="button"
                      onClick={() => setActiveProduct(product)}
                      aria-label={`Lihat detail ${product.namaDesain}`}
                      className="relative aspect-square w-full overflow-hidden rounded-md bg-light-surface text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary group"
                    >
                      <ProductImage
                        src={product.imageUrl}
                        alt={product.imageAlt || product.namaDesain}
                        title={product.namaDesain}
                        className="transition-transform duration-surface-enter ease-surface-enter group-hover:scale-[1.02]"
                      />
                      <span
                        className={`absolute top-gutter-sm left-gutter-sm inline-flex items-center px-gutter-md py-gutter-xs rounded-full font-label text-label-sm ${
                          product.status === 'Ready Stock'
                            ? 'bg-light-status-ready text-light-on-status-ready'
                            : 'bg-light-status-preorder text-light-on-status-preorder'
                        }`}
                      >
                        {product.status}
                      </span>
                    </button>
                    <header className="flex flex-col gap-gutter-xs">
                      <h3 className="font-title text-title-md text-light-on-surface-card">
                        {product.namaDesain}
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-muted text-balance">
                        {formatSupportedTypesLabel(product.daftarTipeHp)}
                      </p>
                    </header>
                    <p className="font-body text-body-sm text-light-on-surface-muted">
                      {product.deskripsiSingkat}
                    </p>
                  </div>

                  <footer className="flex flex-col gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
                    <div className="flex items-baseline justify-between">
                      <span className="font-title text-title-lg text-light-on-surface-card tabular-nums">
                        {formatRupiah(product.harga)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveProduct(product)}
                      className="w-full inline-flex items-center justify-center bg-light-primary text-light-on-primary px-gutter-lg py-gutter-md rounded-md font-label text-label-lg transition-colors duration-state-change ease-state-change hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                    >
                      <span>Pesan Casing Ini</span>
                    </button>
                  </footer>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* (3) Bagian Ulasan Pembeli (Firebase Firestore + Login Google) */}
        <ReviewsSection user={user} authReady={authReady} />

        {/* (4) Bagian Panduan Singkat Cara Pemesanan & Info Keamanan Pengiriman */}
        <section
          aria-labelledby="panduan-heading"
          className="flex flex-col gap-gutter-lg pt-gutter-md border-t border-light-outline-variant"
        >
          <div className="flex flex-col gap-gutter-xs">
            <h2 id="panduan-heading" className="font-headline text-headline-md text-light-on-surface">
              Cara Pemesanan &amp; Jaminan Pengiriman
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-muted">
              Pesan langsung tanpa ribet, dikemas aman sampai tujuan.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
            {/* Panduan Pemesanan */}
            <article className="h-full bg-light-surface-card text-light-on-surface-card border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
              <header className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-title-lg text-light-primary" aria-hidden="true">
                  checklist
                </span>
                <h3 className="font-title text-title-lg text-light-on-surface-card">Cara Pemesanan</h3>
              </header>
              <div className="flex flex-col gap-gutter-md">
                <div className="flex items-start gap-gutter-md">
                  <span className="material-symbols-outlined text-title-md text-light-primary shrink-0" aria-hidden="true">
                    touch_app
                  </span>
                  <div className="flex flex-col gap-gutter-xs">
                    <p className="font-title text-title-md text-light-on-surface-card">Pilih Desain</p>
                    <p className="font-body text-body-sm text-light-on-surface-muted">
                      Jelajahi katalog lalu tekan tombol “Pesan Casing Ini” pada motif yang kamu suka.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-gutter-md">
                  <span className="material-symbols-outlined text-title-md text-light-primary shrink-0" aria-hidden="true">
                    smartphone
                  </span>
                  <div className="flex flex-col gap-gutter-xs">
                    <p className="font-title text-title-md text-light-on-surface-card">Konfirmasi Tipe HP</p>
                    <p className="font-body text-body-sm text-light-on-surface-muted">
                      Sebutkan seri HP lengkap kamu via WhatsApp atau DM Instagram agar ukuran presisi.
                    </p>
                  </div>
                </div>
              </div>
            </article>

            {/* Info Keamanan Pengiriman */}
            <article className="h-full bg-light-surface-card text-light-on-surface-card border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
              <header className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-title-lg text-light-primary" aria-hidden="true">
                  local_shipping
                </span>
                <h3 className="font-title text-title-lg text-light-on-surface-card">Keamanan Pengiriman</h3>
              </header>
              <div className="flex flex-col gap-gutter-md">
                <div className="flex items-start gap-gutter-md">
                  <span className="material-symbols-outlined text-title-md text-light-primary shrink-0" aria-hidden="true">
                    inventory_2
                  </span>
                  <div className="flex flex-col gap-gutter-xs">
                    <p className="font-title text-title-md text-light-on-surface-card">Free Bubble Wrap Tebal</p>
                    <p className="font-body text-body-sm text-light-on-surface-muted">
                      Setiap paket dilapisi bubble wrap ekstra untuk menjaga casing aman selama pengiriman.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-gutter-md">
                  <span className="material-symbols-outlined text-title-md text-light-primary shrink-0" aria-hidden="true">
                    published_with_changes
                  </span>
                  <div className="flex flex-col gap-gutter-xs">
                    <p className="font-title text-title-md text-light-on-surface-card">Garansi Tukar Baru</p>
                    <p className="font-body text-body-sm text-light-on-surface-muted">
                      Salah kirim tipe HP dari pihak kami? Kami ganti baru tanpa biaya tambahan.
                    </p>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </section>
      </main>

      {/* (5) Bagian Bawah / Footer */}
      <footer className="w-full border-t border-light-outline-variant bg-light-surface-card">
        <div className="max-w-5xl mx-auto px-page-margin md:px-gutter-xl py-gutter-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-headline text-title-lg text-light-on-surface">CASH ING KU</span>
            <p className="font-body text-body-sm text-light-on-surface-muted">
              Casing HP estetik dengan perlindungan maksimal.
            </p>
          </div>
          <nav aria-label="Media sosial CASH ING KU" className="flex flex-wrap items-center gap-gutter-md">
            <a
              href="https://instagram.com/cashingku"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-light-surface border border-light-outline-variant text-light-on-surface font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-secondary-container"
            >
              <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                photo_camera
              </span>
              <span>Instagram @cashingku</span>
            </a>
            <a
              href="https://tiktok.com/@cashingku"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-light-surface border border-light-outline-variant text-light-on-surface font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-secondary-container"
            >
              <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                music_note
              </span>
              <span>TikTok @cashingku</span>
            </a>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                navigateAdmin();
              }}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-light-surface border border-light-outline-variant text-light-on-surface font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-secondary-container"
            >
              <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                admin_panel_settings
              </span>
              <span>Admin</span>
            </a>
          </nav>
        </div>
      </footer>

      {/* Discreet floating order list button (only appears when items are saved) */}
      {totalBagCount > 0 && (
        <button
          type="button"
          onClick={() => setIsBagOpen(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-gutter-sm bg-light-primary text-light-on-primary px-gutter-lg py-gutter-md rounded-full font-label text-label-lg shadow-lg transition-transform duration-state-change hover:scale-[1.02] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            shopping_bag
          </span>
          <span className="tabular-nums">Daftar Pesanan ({totalBagCount})</span>
        </button>
      )}

      {/* Order Modal */}
      <OrderModal
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
        onAddToBag={handleAddToBag}
      />

      {/* Order Bag Drawer */}
      <OrderBagDrawer
        isOpen={isBagOpen}
        items={bagItems}
        onClose={() => setIsBagOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearBag={handleClearBag}
      />
    </div>
  );
}
