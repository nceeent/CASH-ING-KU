import { FormEvent, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  OperationType,
  db,
  formatAuthError,
  handleFirestoreError,
  signInWithGoogle,
  signOutAccount,
} from '../firebase';
import {
  CASE_MATERIALS,
  CATALOG_LIMITS,
  CaseMaterial,
  INITIAL_CATALOG_SEED,
  PRODUCT_CATEGORIES,
  Product,
  ProductCategory,
  ReviewItem,
  STOCK_STATUSES,
  StockStatus,
  formatRupiah,
} from '../data/catalog';
import { ProductImage } from './ProductImage';

const ADMIN_UID_PLACEHOLDER = '[ISI NANTI]';
const ADMIN_EMAIL = 'fincentrichie123@gmail.com';

interface AdminPageProps {
  user: User | null;
  authReady: boolean;
  onNavigateHome: () => void;
}

export function isAdminAccount(user: User | null): boolean {
  if (!user) return false;
  const email = (user.email ?? user.providerData?.[0]?.email ?? '').toLowerCase();
  const isVerified = user.emailVerified || user.providerData?.some((p) => p.providerId === 'google.com');
  if (!isVerified) return false;
  return user.uid === ADMIN_UID_PLACEHOLDER || email === ADMIN_EMAIL.toLowerCase();
}

export function AdminPage({ user, authReady, onNavigateHome }: AdminPageProps) {
  const [catalogItems, setCatalogItems] = useState<Product[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);

  // Add / Edit Menu Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [namaDesain, setNamaDesain] = useState('');
  const [kategori, setKategori] = useState<ProductCategory>('iPhone');
  const [harga, setHarga] = useState('99000');
  const [daftarTipeHpText, setDaftarTipeHpText] = useState('');
  const [bahan, setBahan] = useState<CaseMaterial>('Softcase');
  const [status, setStatus] = useState<StockStatus>('Ready Stock');
  const [deskripsiSingkat, setDeskripsiSingkat] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [savingMenu, setSavingMenu] = useState(false);
  const [seedingMenu, setSeedingMenu] = useState(false);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [menuSuccess, setMenuSuccess] = useState<string | null>(null);
  const [confirmDeleteMenuId, setConfirmDeleteMenuId] = useState<string | null>(null);
  const [deletingMenuId, setDeletingMenuId] = useState<string | null>(null);

  // Inline Quick-Edit State (Nama, Kategori, Harga)
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);
  const [inlineName, setInlineName] = useState('');
  const [inlineCategory, setInlineCategory] = useState<ProductCategory>('iPhone');
  const [inlinePrice, setInlinePrice] = useState('');
  const [inlineSaving, setInlineSaving] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);

  // Reviews Delete State
  const [confirmDeleteReviewId, setConfirmDeleteReviewId] = useState<string | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);

  const [copiedUid, setCopiedUid] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  const authorized = isAdminAccount(user);

  // Subscribe to Catalog Cases
  useEffect(() => {
    if (!authReady || !authorized) {
      setCatalogItems([]);
      setCatalogLoading(false);
      return;
    }

    setCatalogLoading(true);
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
        setCatalogItems(items);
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
  }, [authReady, authorized]);

  // Subscribe to Reviews
  useEffect(() => {
    if (!authReady || !authorized) {
      setReviews([]);
      setReviewsLoading(false);
      return;
    }

    setReviewsLoading(true);
    const path = 'reviews';
    const q = query(collection(db, path), orderBy('waktuKirim', 'desc'), limit(200));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: ReviewItem[] = snapshot.docs.map((snap) => {
          const data = snap.data();
          const ts = data.waktuKirim;
          return {
            id: snap.id,
            namaPanggilan: typeof data.namaPanggilan === 'string' ? data.namaPanggilan : '',
            tipeHpDibeli: typeof data.tipeHpDibeli === 'string' ? data.tipeHpDibeli : '',
            bintang: typeof data.bintang === 'number' ? data.bintang : 5,
            komentar: typeof data.komentar === 'string' ? data.komentar : '',
            waktuKirim: ts && typeof ts.toDate === 'function' ? ts.toDate() : null,
            authorUid: typeof data.authorUid === 'string' ? data.authorUid : '',
          };
        });
        setReviews(items);
        setReviewsLoading(false);
      },
      (error) => {
        setReviewsLoading(false);
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (err) {
          setAsyncError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    );

    return unsubscribe;
  }, [authReady, authorized]);

  const handleCopyUid = async () => {
    if (!user?.uid) return;
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      window.setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      setCopiedUid(false);
    }
  };

  const resetMenuForm = () => {
    setShowAddForm(false);
    setEditingId(null);
    setNamaDesain('');
    setKategori('iPhone');
    setHarga('99000');
    setDaftarTipeHpText('');
    setBahan('Softcase');
    setStatus('Ready Stock');
    setDeskripsiSingkat('');
    setImageUrl('');
    setImageAlt('');
    setMenuError(null);
  };

  const openAddMenu = () => {
    resetMenuForm();
    setShowAddForm(true);
  };

  const startEditMenu = (item: Product) => {
    setShowAddForm(true);
    setEditingId(item.id);
    setNamaDesain(item.namaDesain);
    setKategori(item.kategori);
    setHarga(String(item.harga));
    setDaftarTipeHpText(item.daftarTipeHp.join(', '));
    setBahan(item.bahan);
    setStatus(item.status);
    setDeskripsiSingkat(item.deskripsiSingkat);
    setImageUrl(item.imageUrl);
    setImageAlt(item.imageAlt);
    setMenuError(null);
  };

  const handleSubmitMenu = async (event: FormEvent) => {
    event.preventDefault();
    setMenuError(null);

    const trimmedName = namaDesain.trim().slice(0, CATALOG_LIMITS.namaDesainMax);
    const trimmedDesc = deskripsiSingkat.trim().slice(0, CATALOG_LIMITS.deskripsiSingkatMax);
    const models = daftarTipeHpText
      .split(',')
      .map((s) => s.trim().slice(0, CATALOG_LIMITS.tipeHpItemMax))
      .filter((s) => s.length > 0)
      .slice(0, CATALOG_LIMITS.daftarTipeHpMaxCount);
    const numericPrice = Number(harga);

    if (!trimmedName || !trimmedDesc || models.length === 0) {
      setMenuError('Nama menu, daftar tipe HP, dan deskripsi singkat wajib diisi.');
      return;
    }

    if (
      !Number.isFinite(numericPrice) ||
      numericPrice < CATALOG_LIMITS.hargaMin ||
      numericPrice > CATALOG_LIMITS.hargaMax
    ) {
      setMenuError('Harga harus antara Rp1.000 sampai Rp10.000.000.');
      return;
    }

    const docId =
      editingId ??
      (trimmedName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') ||
        `case-${Date.now()}`);
    const cleanId = docId.slice(0, 128);
    const path = `catalogCases/${cleanId}`;
    const trimmedImg = imageUrl.trim().slice(0, CATALOG_LIMITS.imageUrlMax);
    const trimmedAlt = imageAlt.trim().slice(0, CATALOG_LIMITS.imageAltMax);

    setSavingMenu(true);
    try {
      if (editingId) {
        await updateDoc(doc(db, 'catalogCases', cleanId), {
          namaDesain: trimmedName,
          kategori,
          daftarTipeHp: models,
          bahan,
          harga: numericPrice,
          status,
          deskripsiSingkat: trimmedDesc,
          ...(trimmedImg ? { imageUrl: trimmedImg } : {}),
          ...(trimmedAlt ? { imageAlt: trimmedAlt } : {}),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'catalogCases', cleanId), {
          namaDesain: trimmedName,
          kategori,
          daftarTipeHp: models,
          bahan,
          harga: numericPrice,
          status,
          deskripsiSingkat: trimmedDesc,
          ...(trimmedImg ? { imageUrl: trimmedImg } : {}),
          ...(trimmedAlt ? { imageAlt: trimmedAlt } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setMenuSuccess(
        editingId
          ? 'Perubahan menu berhasil disimpan dan otomatis ter-update di katalog utama.'
          : 'Menu baru berhasil ditambahkan ke Firestore.'
      );
      resetMenuForm();
    } catch (error) {
      try {
        handleFirestoreError(
          error,
          editingId ? OperationType.UPDATE : OperationType.CREATE,
          path
        );
      } catch (err) {
        setAsyncError(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      setSavingMenu(false);
    }
  };

  const startInlineEdit = (item: Product) => {
    setInlineEditId(item.id);
    setInlineName(item.namaDesain);
    setInlineCategory(item.kategori);
    setInlinePrice(String(item.harga));
    setInlineError(null);
    setMenuSuccess(null);
  };

  const handleSaveInlineEdit = async (itemId: string) => {
    setInlineError(null);
    const trimmedName = inlineName.trim().slice(0, CATALOG_LIMITS.namaDesainMax);
    const numericPrice = Number(inlinePrice);

    if (!trimmedName) {
      setInlineError('Nama menu tidak boleh kosong.');
      return;
    }

    if (
      !Number.isFinite(numericPrice) ||
      numericPrice < CATALOG_LIMITS.hargaMin ||
      numericPrice > CATALOG_LIMITS.hargaMax
    ) {
      setInlineError('Harga harus antara Rp1.000 sampai Rp10.000.000.');
      return;
    }

    setInlineSaving(true);
    const path = `catalogCases/${itemId}`;
    try {
      await updateDoc(doc(db, 'catalogCases', itemId), {
        namaDesain: trimmedName,
        kategori: inlineCategory,
        harga: numericPrice,
        updatedAt: serverTimestamp(),
      });
      setInlineEditId(null);
      setMenuSuccess('Harga dan info menu berhasil diubah & otomatis ter-update di katalog utama.');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } catch (err) {
        setAsyncError(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      setInlineSaving(false);
    }
  };

  const handleSeedInitialCatalog = async () => {
    setSeedingMenu(true);
    const path = 'catalogCases';
    try {
      const batch = writeBatch(db);
      INITIAL_CATALOG_SEED.forEach((item) => {
        batch.set(doc(db, path, item.id), {
          namaDesain: item.namaDesain,
          kategori: item.kategori,
          daftarTipeHp: item.daftarTipeHp,
          bahan: item.bahan,
          harga: item.harga,
          status: item.status,
          deskripsiSingkat: item.deskripsiSingkat,
          imageUrl: item.imageUrl,
          imageAlt: item.imageAlt,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, path);
      } catch (err) {
        setAsyncError(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      setSeedingMenu(false);
    }
  };

  const handleDeleteMenu = async (caseId: string) => {
    setDeletingMenuId(caseId);
    const path = `catalogCases/${caseId}`;
    try {
      await deleteDoc(doc(db, 'catalogCases', caseId));
      setConfirmDeleteMenuId(null);
      if (editingId === caseId) {
        resetMenuForm();
      }
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, path);
      } catch (err) {
        setAsyncError(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      setDeletingMenuId(null);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    setDeletingReviewId(reviewId);
    const path = `reviews/${reviewId}`;
    try {
      await deleteDoc(doc(db, 'reviews', reviewId));
      setConfirmDeleteReviewId(null);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, path);
      } catch (err) {
        setAsyncError(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      setDeletingReviewId(null);
    }
  };

  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((sum, item) => sum + item.bintang, 0) / reviews.length).toFixed(1)
      : '—';

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <header className="w-full border-b border-light-outline-variant bg-light-surface-card">
        <div className="max-w-5xl mx-auto px-page-margin md:px-gutter-xl py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="font-display text-title-lg text-light-on-surface whitespace-nowrap shrink-0 hover:text-light-primary transition-colors"
            >
              CASH ING KU
            </a>
            <span className="font-body text-body-sm text-light-on-surface-muted">/ Admin</span>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-md bg-light-surface border border-light-outline-variant text-light-on-surface font-label text-label-sm hover:bg-light-secondary-container whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-body-md text-light-primary" aria-hidden="true">
                arrow_back
              </span>
              <span>Kembali ke Katalog</span>
            </a>

            {authReady && user && (
              <button
                type="button"
                onClick={() => void signOutAccount()}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-md bg-light-surface border border-light-outline-variant text-light-on-surface font-label text-label-sm hover:bg-light-secondary-container whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-body-md text-light-primary" aria-hidden="true">
                  logout
                </span>
                <span>Keluar</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-page-margin md:px-gutter-xl py-section flex flex-col gap-section">
        {!authReady ? (
          <div className="bg-light-surface-card border border-light-outline-variant rounded-lg p-gutter-xl text-center">
            <p className="font-body text-body-md text-light-on-surface-muted">Memeriksa sesi akun admin...</p>
          </div>
        ) : !user ? (
          <div className="max-w-lg mx-auto w-full bg-light-surface-card border border-light-outline-variant rounded-xl p-gutter-xl flex flex-col gap-gutter-md text-center">
            <span className="material-symbols-outlined text-[36px] text-light-primary mx-auto" aria-hidden="true">
              admin_panel_settings
            </span>
            <h1 className="font-headline text-headline-md text-light-on-surface">Halaman Admin</h1>
            <p className="font-body text-body-md text-light-on-surface-muted">
              Masuk dengan akun Google Admin yang diizinkan untuk mengelola daftar menu dan ulasan pembeli.
            </p>
            {authError && (
              <div className="rounded-md bg-light-status-preorder text-light-on-status-preorder p-gutter-md text-left flex flex-col gap-gutter-xs">
                <p className="font-body text-body-sm">{authError}</p>
                <a
                  href="/admin"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-gutter-xs font-label text-label-sm underline"
                >
                  <span>Buka /admin di Tab Baru</span>
                  <span className="material-symbols-outlined text-body-sm" aria-hidden="true">
                    open_in_new
                  </span>
                </a>
              </div>
            )}
            <button
              type="button"
              disabled={authLoading}
              onClick={async () => {
                setAuthError(null);
                setAuthLoading(true);
                try {
                  await signInWithGoogle();
                } catch (error) {
                  setAuthError(formatAuthError(error));
                } finally {
                  setAuthLoading(false);
                }
              }}
              className="w-full inline-flex items-center justify-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-lg py-gutter-md rounded-md font-label text-label-lg hover:opacity-90 disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                login
              </span>
              <span>{authLoading ? 'Membuka Google...' : 'Masuk dengan Google'}</span>
            </button>
          </div>
        ) : !authorized ? (
          <div className="max-w-lg mx-auto w-full bg-light-surface-card border border-light-outline-variant rounded-xl p-gutter-xl flex flex-col gap-gutter-md">
            <div className="flex items-start gap-gutter-md">
              <span className="material-symbols-outlined text-[28px] text-light-on-status-preorder shrink-0" aria-hidden="true">
                lock
              </span>
              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-md text-light-on-surface">Akses Ditolak</h1>
                <p className="font-body text-body-md text-light-on-surface-muted">
                  Halaman /admin hanya dapat dibuka oleh akun admin yang terdaftar.
                </p>
              </div>
            </div>

            <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-xs">
              <p className="font-body text-body-sm text-light-on-surface-muted">
                Akun aktif: <span className="text-light-on-surface font-semibold">{user.email ?? '-'}</span>
              </p>
              <p className="font-body text-body-sm text-light-on-surface-muted break-all">
                UID: <span className="text-light-on-surface font-semibold">{user.uid}</span>
              </p>
            </div>

            <div className="flex flex-wrap gap-gutter-sm">
              <button
                type="button"
                onClick={() => void signOutAccount()}
                className="flex-1 inline-flex items-center justify-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-md py-gutter-sm rounded-md font-label text-label-lg hover:opacity-90"
              >
                <span>Ganti Akun</span>
              </button>
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateHome();
                }}
                className="flex-1 inline-flex items-center justify-center bg-light-surface border border-light-outline-variant text-light-on-surface px-gutter-md py-gutter-sm rounded-md font-label text-label-lg hover:bg-light-secondary-container"
              >
                Kembali ke Katalog
              </a>
            </div>
          </div>
        ) : (
          <>
            {/* Admin Top Summary */}
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-lg text-light-on-surface">
                  Panel Admin CASH ING KU
                </h1>
                <p className="font-body text-body-sm text-light-on-surface-muted">
                  Kelola katalog menu casing di Firestore serta moderasi seluruh ulasan pembeli.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm bg-light-surface-card border border-light-outline-variant rounded-md px-gutter-md py-gutter-sm">
                <span className="font-body text-body-sm text-light-on-surface-muted break-all">
                  UID Admin: <span className="font-semibold text-light-on-surface">{user.uid}</span>
                </span>
                <button
                  type="button"
                  onClick={handleCopyUid}
                  className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-sm bg-light-surface border border-light-outline-variant font-label text-label-sm text-light-on-surface hover:bg-light-secondary-container shrink-0"
                >
                  <span className="material-symbols-outlined text-body-sm text-light-primary" aria-hidden="true">
                    {copiedUid ? 'check' : 'content_copy'}
                  </span>
                  <span>{copiedUid ? 'Disalin' : 'Salin UID'}</span>
                </button>
              </div>
            </div>

            {/* Section 1: Kelola Daftar Menu / Katalog */}
            <section aria-labelledby="admin-menu-heading" className="flex flex-col gap-gutter-lg">
              <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <h2 id="admin-menu-heading" className="font-headline text-headline-md text-light-on-surface">
                    Daftar Menu Katalog ({catalogItems.length})
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-muted">
                    Ubah nama, kategori, harga, atau tambah menu baru langsung ke database Firestore.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-gutter-sm">
                  {catalogItems.length === 0 && (
                    <button
                      type="button"
                      disabled={seedingMenu}
                      onClick={() => void handleSeedInitialCatalog()}
                      className="inline-flex items-center gap-gutter-xs bg-light-secondary-container text-light-on-secondary-container px-gutter-md py-gutter-sm rounded-md font-label text-label-lg hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        cloud_upload
                      </span>
                      <span>{seedingMenu ? 'Memindahkan...' : 'Pindahkan 6 Menu Awal ke Firestore'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={openAddMenu}
                    className="inline-flex items-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm rounded-md font-label text-label-lg hover:opacity-90 whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      add
                    </span>
                    <span>Tambah Menu</span>
                  </button>
                </div>
              </div>

              {/* Form Tambah / Ubah Menu */}
              {showAddForm && (
                <form
                  onSubmit={handleSubmitMenu}
                  className="bg-light-surface-card border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md"
                >
                  <div className="flex items-center justify-between gap-gutter-md">
                    <h3 className="font-title text-title-lg text-light-on-surface">
                      {editingId ? 'Ubah Menu Katalog' : 'Tambah Menu Baru'}
                    </h3>
                    <button
                      type="button"
                      onClick={resetMenuForm}
                      className="font-label text-label-sm text-light-on-surface-muted hover:text-light-on-surface"
                    >
                      Tutup
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="menu-nama" className="font-label text-label-sm text-light-on-surface">
                        Nama Menu / Desain
                      </label>
                      <input
                        id="menu-nama"
                        type="text"
                        maxLength={CATALOG_LIMITS.namaDesainMax}
                        value={namaDesain}
                        onChange={(e) => setNamaDesain(e.target.value)}
                        placeholder="Contoh: Midnight Wave MagSafe"
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-sm"
                      />
                    </div>

                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="menu-kategori" className="font-label text-label-sm text-light-on-surface">
                        Kategori
                      </label>
                      <select
                        id="menu-kategori"
                        value={kategori}
                        onChange={(e) => setKategori(e.target.value as ProductCategory)}
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-sm"
                      >
                        {PRODUCT_CATEGORIES.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="menu-harga" className="font-label text-label-sm text-light-on-surface">
                        Harga (Rupiah)
                      </label>
                      <input
                        id="menu-harga"
                        type="number"
                        min={CATALOG_LIMITS.hargaMin}
                        max={CATALOG_LIMITS.hargaMax}
                        value={harga}
                        onChange={(e) => setHarga(e.target.value)}
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-sm tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="menu-bahan" className="font-label text-label-sm text-light-on-surface">
                        Bahan
                      </label>
                      <select
                        id="menu-bahan"
                        value={bahan}
                        onChange={(e) => setBahan(e.target.value as CaseMaterial)}
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-sm"
                      >
                        {CASE_MATERIALS.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="menu-status" className="font-label text-label-sm text-light-on-surface">
                        Status
                      </label>
                      <select
                        id="menu-status"
                        value={status}
                        onChange={(e) => setStatus(e.target.value as StockStatus)}
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-sm"
                      >
                        {STOCK_STATUSES.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="menu-tipe" className="font-label text-label-sm text-light-on-surface">
                        Daftar Tipe HP (pisahkan koma)
                      </label>
                      <input
                        id="menu-tipe"
                        type="text"
                        value={daftarTipeHpText}
                        onChange={(e) => setDaftarTipeHpText(e.target.value)}
                        placeholder="iPhone 13, iPhone 14, iPhone 15"
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-sm"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="menu-deskripsi" className="font-label text-label-sm text-light-on-surface">
                      Deskripsi Singkat
                    </label>
                    <textarea
                      id="menu-deskripsi"
                      rows={2}
                      maxLength={CATALOG_LIMITS.deskripsiSingkatMax}
                      value={deskripsiSingkat}
                      onChange={(e) => setDeskripsiSingkat(e.target.value)}
                      placeholder="Deskripsi singkat bahan dan keunggulan casing"
                      className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="menu-img" className="font-label text-label-sm text-light-on-surface">
                        URL Gambar (Opsional)
                      </label>
                      <input
                        id="menu-img"
                        type="url"
                        maxLength={CATALOG_LIMITS.imageUrlMax}
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-sm"
                      />
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <label htmlFor="menu-alt" className="font-label text-label-sm text-light-on-surface">
                        Alt Gambar (Opsional)
                      </label>
                      <input
                        id="menu-alt"
                        type="text"
                        maxLength={CATALOG_LIMITS.imageAltMax}
                        value={imageAlt}
                        onChange={(e) => setImageAlt(e.target.value)}
                        placeholder="Deskripsi gambar"
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-sm"
                      />
                    </div>
                  </div>

                  {menuError && (
                    <p className="font-body text-body-sm text-light-on-status-preorder bg-light-status-preorder px-gutter-md py-gutter-sm rounded-md">
                      {menuError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <button
                      type="submit"
                      disabled={savingMenu}
                      className="inline-flex items-center justify-center bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm rounded-md font-label text-label-lg hover:opacity-90 disabled:opacity-60"
                    >
                      <span>{savingMenu ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Menu Baru'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={resetMenuForm}
                      className="inline-flex items-center justify-center bg-light-surface border border-light-outline-variant text-light-on-surface px-gutter-md py-gutter-sm rounded-md font-label text-label-lg hover:bg-light-secondary-container"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              )}

              {menuSuccess && (
                <p className="font-body text-body-sm text-light-on-status-ready bg-light-status-ready px-gutter-md py-gutter-sm rounded-md">
                  {menuSuccess}
                </p>
              )}

              {/* Daftar Menu */}
              {catalogLoading ? (
                <div className="bg-light-surface-card border border-light-outline-variant rounded-lg p-gutter-xl text-center">
                  <p className="font-body text-body-md text-light-on-surface-muted">Memuat daftar menu...</p>
                </div>
              ) : catalogItems.length === 0 ? (
                <div className="bg-light-surface-card border border-light-outline-variant rounded-lg p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                  <span className="material-symbols-outlined text-[32px] text-light-on-surface-muted" aria-hidden="true">
                    inventory_2
                  </span>
                  <p className="font-title text-title-md text-light-on-surface">
                    Belum ada menu di Firestore
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-muted max-w-md">
                    Klik tombol di bawah untuk memindahkan 6 katalog awal ke Firestore agar bisa langsung diubah harganya dan otomatis muncul di katalog utama.
                  </p>
                  <button
                    type="button"
                    disabled={seedingMenu}
                    onClick={() => void handleSeedInitialCatalog()}
                    className="mt-gutter-xs inline-flex items-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-lg py-gutter-sm rounded-md font-label text-label-lg hover:opacity-90 disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      cloud_upload
                    </span>
                    <span>{seedingMenu ? 'Memindahkan...' : 'Pindahkan 6 Menu Awal ke Firestore'}</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-sm">
                  {catalogItems.map((item) => {
                    const isInlineEditing = inlineEditId === item.id;
                    return (
                      <article
                        key={item.id}
                        className="bg-light-surface-card border border-light-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
                          <div className="flex items-start gap-gutter-md min-w-0">
                            <div className="w-16 h-16 rounded-md overflow-hidden bg-light-surface shrink-0">
                              <ProductImage
                                src={item.imageUrl}
                                alt={item.imageAlt || item.namaDesain}
                                title={item.namaDesain}
                              />
                            </div>
                            <div className="flex flex-col gap-gutter-xs min-w-0">
                              <div className="flex flex-wrap items-center gap-gutter-sm">
                                <h3 className="font-title text-title-md text-light-on-surface-card">
                                  {item.namaDesain}
                                </h3>
                                <span className="font-body text-body-sm text-light-on-surface-muted">
                                  · {item.kategori} · {item.bahan} · {item.status}
                                </span>
                              </div>
                              <p className="font-title text-title-md text-light-primary tabular-nums">
                                {formatRupiah(item.harga)}
                              </p>
                              <p className="font-body text-body-sm text-light-on-surface-muted">
                                {item.daftarTipeHp.join(', ')}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                isInlineEditing ? setInlineEditId(null) : startInlineEdit(item)
                              }
                              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-md bg-light-surface border border-light-outline-variant text-light-on-surface hover:bg-light-secondary-container font-label text-label-sm whitespace-nowrap"
                            >
                              <span className="material-symbols-outlined text-body-md text-light-primary" aria-hidden="true">
                                edit
                              </span>
                              <span>{isInlineEditing ? 'Tutup Edit' : 'Ubah Harga / Info'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                startEditMenu(item);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-md bg-light-surface border border-light-outline-variant text-light-on-surface-muted hover:text-light-on-surface hover:bg-light-secondary-container font-label text-label-sm whitespace-nowrap"
                            >
                              <span>Edit Lengkap</span>
                            </button>

                            {confirmDeleteMenuId === item.id ? (
                              <>
                                <button
                                  type="button"
                                  disabled={deletingMenuId === item.id}
                                  onClick={() => void handleDeleteMenu(item.id)}
                                  className="px-gutter-md py-gutter-xs rounded-md bg-light-primary text-light-on-primary font-label text-label-sm hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
                                >
                                  {deletingMenuId === item.id ? 'Menghapus...' : 'Konfirmasi Hapus'}
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingMenuId === item.id}
                                  onClick={() => setConfirmDeleteMenuId(null)}
                                  className="px-gutter-md py-gutter-xs rounded-md bg-light-surface border border-light-outline-variant text-light-on-surface font-label text-label-sm hover:bg-light-secondary-container whitespace-nowrap"
                                >
                                  Batal
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteMenuId(item.id)}
                                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-md bg-light-surface border border-light-outline-variant text-light-on-status-preorder hover:bg-light-status-preorder font-label text-label-sm whitespace-nowrap"
                              >
                                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                                  delete
                                </span>
                                <span>Hapus</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {isInlineEditing && (
                          <div className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-sm">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                              <div className="flex flex-col gap-gutter-xs">
                                <label
                                  htmlFor={`inline-name-${item.id}`}
                                  className="font-label text-label-sm text-light-on-surface"
                                >
                                  Nama Menu
                                </label>
                                <input
                                  id={`inline-name-${item.id}`}
                                  type="text"
                                  maxLength={CATALOG_LIMITS.namaDesainMax}
                                  value={inlineName}
                                  onChange={(e) => setInlineName(e.target.value)}
                                  className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-xs font-body text-body-sm"
                                />
                              </div>

                              <div className="flex flex-col gap-gutter-xs">
                                <label
                                  htmlFor={`inline-cat-${item.id}`}
                                  className="font-label text-label-sm text-light-on-surface"
                                >
                                  Kategori
                                </label>
                                <select
                                  id={`inline-cat-${item.id}`}
                                  value={inlineCategory}
                                  onChange={(e) => setInlineCategory(e.target.value as ProductCategory)}
                                  className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-xs font-body text-body-sm"
                                >
                                  {PRODUCT_CATEGORIES.map((cat) => (
                                    <option key={cat} value={cat}>
                                      {cat}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="flex flex-col gap-gutter-xs">
                                <label
                                  htmlFor={`inline-price-${item.id}`}
                                  className="font-label text-label-sm text-light-on-surface"
                                >
                                  Harga (Rupiah)
                                </label>
                                <input
                                  id={`inline-price-${item.id}`}
                                  type="number"
                                  min={CATALOG_LIMITS.hargaMin}
                                  max={CATALOG_LIMITS.hargaMax}
                                  value={inlinePrice}
                                  onChange={(e) => setInlinePrice(e.target.value)}
                                  className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-xs font-body text-body-sm tabular-nums"
                                />
                              </div>
                            </div>

                            {inlineError && (
                              <p className="font-body text-body-sm text-light-on-status-preorder bg-light-status-preorder px-gutter-md py-gutter-xs rounded-md">
                                {inlineError}
                              </p>
                            )}

                            <div className="flex items-center gap-gutter-xs">
                              <button
                                type="button"
                                disabled={inlineSaving}
                                onClick={() => void handleSaveInlineEdit(item.id)}
                                className="inline-flex items-center justify-center bg-light-primary text-light-on-primary px-gutter-lg py-gutter-xs rounded-md font-label text-label-sm hover:opacity-90 disabled:opacity-60"
                              >
                                {inlineSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
                              </button>
                              <button
                                type="button"
                                disabled={inlineSaving}
                                onClick={() => setInlineEditId(null)}
                                className="inline-flex items-center justify-center bg-light-surface border border-light-outline-variant text-light-on-surface px-gutter-md py-gutter-xs rounded-md font-label text-label-sm hover:bg-light-secondary-container"
                              >
                                Batal
                              </button>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Section 2: Moderasi Semua Ulasan */}
            <section
              aria-labelledby="admin-reviews-heading"
              className="flex flex-col gap-gutter-lg pt-gutter-md border-t border-light-outline-variant"
            >
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <h2 id="admin-reviews-heading" className="font-headline text-headline-md text-light-on-surface">
                    Moderasi Semua Ulasan
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-muted">
                    Menampilkan seluruh ulasan pembeli dari Firestore. Penghapusan dijaga oleh firestore.rules.
                  </p>
                </div>

                <div className="flex items-center gap-gutter-sm font-body text-body-sm text-light-on-surface-muted tabular-nums shrink-0">
                  <span>{reviews.length} ulasan</span>
                  <span aria-hidden="true">·</span>
                  <span>Rata-rata {averageRating} / 5</span>
                </div>
              </div>

              {reviewsLoading ? (
                <div className="bg-light-surface-card border border-light-outline-variant rounded-lg p-gutter-xl text-center">
                  <p className="font-body text-body-md text-light-on-surface-muted">Memuat semua ulasan...</p>
                </div>
              ) : reviews.length === 0 ? (
                <div className="bg-light-surface-card border border-light-outline-variant rounded-lg p-gutter-xl text-center flex flex-col items-center gap-gutter-xs">
                  <span className="material-symbols-outlined text-[32px] text-light-on-surface-muted" aria-hidden="true">
                    rate_review
                  </span>
                  <p className="font-title text-title-md text-light-on-surface">Belum ada ulasan di database</p>
                  <p className="font-body text-body-sm text-light-on-surface-muted">
                    Ulasan yang dikirim pembeli di halaman katalog akan muncul di sini.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-md">
                  {reviews.map((review) => (
                    <article
                      key={review.id}
                      className="bg-light-surface-card border border-light-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-sm"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-gutter-md">
                        <div className="flex flex-col gap-gutter-xs min-w-0">
                          <div className="flex flex-wrap items-center gap-gutter-sm">
                            <h3 className="font-title text-title-md text-light-on-surface-card">
                              {review.namaPanggilan}
                            </h3>
                            {review.tipeHpDibeli && (
                              <span className="font-body text-body-sm text-light-on-surface-muted">
                                · {review.tipeHpDibeli}
                              </span>
                            )}
                            <span className="font-label text-label-sm text-light-primary tabular-nums">
                              · {'★'.repeat(review.bintang)}
                              {'☆'.repeat(5 - review.bintang)} ({review.bintang}/5)
                            </span>
                          </div>
                          <p className="font-body text-body-md text-light-on-surface">{review.komentar}</p>
                          <div className="flex flex-wrap items-center gap-gutter-sm text-light-on-surface-muted font-body text-body-sm pt-gutter-xs">
                            <span>
                              {review.waktuKirim
                                ? new Intl.DateTimeFormat('id-ID', {
                                    dateStyle: 'medium',
                                    timeStyle: 'short',
                                  }).format(review.waktuKirim)
                                : 'Baru saja'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="break-all">UID Penulis: {review.authorUid}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-gutter-xs shrink-0">
                          {confirmDeleteReviewId === review.id ? (
                            <>
                              <button
                                type="button"
                                disabled={deletingReviewId === review.id}
                                onClick={() => void handleDeleteReview(review.id)}
                                className="px-gutter-md py-gutter-xs rounded-md bg-light-primary text-light-on-primary font-label text-label-sm hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
                              >
                                {deletingReviewId === review.id ? 'Menghapus...' : 'Konfirmasi Hapus'}
                              </button>
                              <button
                                type="button"
                                disabled={deletingReviewId === review.id}
                                onClick={() => setConfirmDeleteReviewId(null)}
                                className="px-gutter-md py-gutter-xs rounded-md bg-light-surface border border-light-outline-variant text-light-on-surface font-label text-label-sm hover:bg-light-secondary-container whitespace-nowrap"
                              >
                                Batal
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteReviewId(review.id)}
                              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-md bg-light-surface border border-light-outline-variant text-light-on-status-preorder hover:bg-light-status-preorder font-label text-label-sm transition-colors whitespace-nowrap"
                            >
                              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                                delete
                              </span>
                              <span>Hapus</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
