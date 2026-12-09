import { FormEvent, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import {
  OperationType,
  db,
  formatAuthError,
  handleFirestoreError,
  signInWithGoogle,
  signOutAccount,
} from '../firebase';
import { REVIEW_LIMITS, ReviewItem } from '../data/catalog';

interface ReviewsSectionProps {
  user: User | null;
  authReady: boolean;
}

export function ReviewsSection({ user, authReady }: ReviewsSectionProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [namaPanggilan, setNamaPanggilan] = useState('');
  const [tipeHpDibeli, setTipeHpDibeli] = useState('');
  const [bintang, setBintang] = useState(5);
  const [komentar, setKomentar] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    const path = 'reviews';
    const q = query(collection(db, path), orderBy('waktuKirim', 'desc'), limit(10));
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
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (err) {
          setAsyncError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    );

    return unsubscribe;
  }, []);

  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((sum, item) => sum + item.bintang, 0) / reviews.length).toFixed(1)
      : null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!user) {
      setFormError('Silakan login Google terlebih dahulu sebelum mengirim ulasan.');
      return;
    }

    const trimmedName = namaPanggilan.trim().slice(0, REVIEW_LIMITS.namaPanggilanMax);
    const trimmedPhone = tipeHpDibeli.trim().slice(0, REVIEW_LIMITS.tipeHpDibeliMax);
    const trimmedComment = komentar.trim().slice(0, REVIEW_LIMITS.komentarMax);

    if (!trimmedName || !trimmedComment) {
      setFormError('Nama panggilan dan komentar wajib diisi.');
      return;
    }

    if (!Number.isInteger(bintang) || bintang < 1 || bintang > 5) {
      setFormError('Pilih rating bintang antara 1 sampai 5.');
      return;
    }

    setSubmitting(true);
    const path = 'reviews';
    try {
      await addDoc(collection(db, path), {
        namaPanggilan: trimmedName,
        ...(trimmedPhone ? { tipeHpDibeli: trimmedPhone } : {}),
        bintang,
        komentar: trimmedComment,
        waktuKirim: serverTimestamp(),
        authorUid: user.uid,
      });
      setNamaPanggilan('');
      setTipeHpDibeli('');
      setBintang(5);
      setKomentar('');
      setFormSuccess('Ulasan kamu berhasil dikirim.');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, path);
      } catch (err) {
        setAsyncError(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    setDeletingId(reviewId);
    const path = `reviews/${reviewId}`;
    try {
      await deleteDoc(doc(db, 'reviews', reviewId));
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, path);
      } catch (err) {
        setAsyncError(err instanceof Error ? err : new Error(String(err)));
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section
      aria-labelledby="ulasan-heading"
      className="flex flex-col gap-gutter-lg pt-gutter-md border-t border-light-outline-variant"
    >
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <h2 id="ulasan-heading" className="font-headline text-headline-md text-light-on-surface">
            Ulasan Pembeli
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-muted">
            10 ulasan terbaru dapat dibaca semua pengunjung. Masuk dengan Google untuk menulis atau menghapus ulasan milikmu.
          </p>
        </div>

        <div className="flex items-center gap-gutter-sm text-light-on-surface-muted font-body text-body-sm tabular-nums shrink-0">
          {averageRating ? (
            <>
              <span className="font-title text-title-md text-light-on-surface">{averageRating} / 5</span>
              <span aria-hidden="true">·</span>
              <span>{reviews.length} ulasan terbaru</span>
            </>
          ) : (
            <span>Belum ada ulasan</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Form Ulasan */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-light-surface-card border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md"
        >
          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-title text-title-lg text-light-on-surface-card">Tulis Ulasan</h3>
            <p className="font-body text-body-sm text-light-on-surface-muted">
              Supaya ulasan tidak dibanjiri spam dan setiap ulasan punya pemilik yang jelas (tanpa nomor HP, email, atau alamat).
            </p>
          </div>

          {!authReady ? (
            <p className="font-body text-body-sm text-light-on-surface-muted">Memeriksa sesi akun...</p>
          ) : !user ? (
            <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
              <p className="font-body text-body-sm text-light-on-surface-muted">
                Kamu belum login. Silakan masuk dengan akun Google untuk mengirim ulasan.
              </p>
              {authError && (
                <p className="font-body text-body-sm text-light-on-status-preorder bg-light-status-preorder px-gutter-md py-gutter-sm rounded-md">
                  {authError}
                </p>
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
                className="w-full inline-flex items-center justify-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-md py-gutter-sm rounded-md font-label text-label-lg transition-colors duration-state-change hover:opacity-90 disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  login
                </span>
                <span>{authLoading ? 'Membuka Google...' : 'Masuk dengan Google'}</span>
              </button>
            </div>
          ) : (
            <div className="rounded-md bg-light-surface border border-light-outline-variant p-gutter-md flex items-center justify-between gap-gutter-sm">
              <div className="min-w-0">
                <p className="font-label text-label-sm text-light-on-surface truncate">
                  {user.displayName || 'Akun Google'}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-muted truncate">
                  ID: {user.uid}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void signOutAccount()}
                className="px-gutter-md py-gutter-xs rounded-md bg-light-surface-card border border-light-outline-variant font-label text-label-sm text-light-on-surface hover:bg-light-secondary-container shrink-0"
              >
                Keluar
              </button>
            </div>
          )}

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="review-nickname" className="font-label text-label-lg text-light-on-surface">
              Nama Panggilan
            </label>
            <input
              id="review-nickname"
              type="text"
              maxLength={REVIEW_LIMITS.namaPanggilanMax}
              value={namaPanggilan}
              onChange={(e) => setNamaPanggilan(e.target.value)}
              placeholder="Contoh: Dita"
              className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-muted focus:border-light-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="review-phone" className="font-label text-label-lg text-light-on-surface">
              Tipe HP yang Dibeli (Opsional)
            </label>
            <input
              id="review-phone"
              type="text"
              maxLength={REVIEW_LIMITS.tipeHpDibeliMax}
              value={tipeHpDibeli}
              onChange={(e) => setTipeHpDibeli(e.target.value)}
              placeholder="Contoh: iPhone 15 Pro"
              className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-muted focus:border-light-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">Bintang (1–5)</span>
            <div className="flex items-center gap-gutter-xs" role="group" aria-label="Pilih rating bintang">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= bintang;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setBintang(star)}
                    aria-label={`${star} bintang`}
                    aria-pressed={bintang === star}
                    className={`w-10 h-10 inline-flex items-center justify-center rounded-md border transition-colors duration-state-change ${
                      active
                        ? 'bg-light-secondary-container border-light-primary text-light-primary'
                        : 'bg-light-surface border-light-outline-variant text-light-on-surface-muted'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      star
                    </span>
                  </button>
                );
              })}
              <span className="ml-gutter-xs font-title text-title-md tabular-nums text-light-on-surface">
                {bintang}/5
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="review-comment" className="font-label text-label-lg text-light-on-surface">
              Komentar
            </label>
            <textarea
              id="review-comment"
              rows={3}
              maxLength={REVIEW_LIMITS.komentarMax}
              value={komentar}
              onChange={(e) => setKomentar(e.target.value)}
              placeholder="Tulis ulasan kamu di sini..."
              className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-muted focus:border-light-primary focus:outline-none"
            />
          </div>

          {formError && (
            <p className="font-body text-body-sm text-light-on-status-preorder bg-light-status-preorder px-gutter-md py-gutter-sm rounded-md">
              {formError}
            </p>
          )}
          {formSuccess && (
            <p className="font-body text-body-sm text-light-on-status-ready bg-light-status-ready px-gutter-md py-gutter-sm rounded-md">
              {formSuccess}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !user}
            className="w-full inline-flex items-center justify-center gap-gutter-xs bg-light-primary text-light-on-primary px-gutter-lg py-gutter-md rounded-md font-label text-label-lg transition-colors duration-state-change hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              send
            </span>
            <span>{submitting ? 'Mengirim...' : 'Kirim Ulasan'}</span>
          </button>
        </form>

        {/* Daftar 10 Ulasan Terbaru */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          {loading ? (
            <div className="bg-light-surface-card border border-light-outline-variant rounded-lg p-gutter-xl text-center">
              <p className="font-body text-body-md text-light-on-surface-muted">Memuat ulasan...</p>
            </div>
          ) : reviews.length === 0 ? (
            <div className="bg-light-surface-card border border-light-outline-variant rounded-lg p-gutter-xl text-center flex flex-col items-center gap-gutter-xs">
              <span className="material-symbols-outlined text-[32px] text-light-on-surface-muted" aria-hidden="true">
                rate_review
              </span>
              <p className="font-title text-title-md text-light-on-surface">Belum ada ulasan pembeli</p>
              <p className="font-body text-body-sm text-light-on-surface-muted">
                Masuk dengan Google untuk menjadi yang pertama menulis ulasan.
              </p>
            </div>
          ) : (
            reviews.map((review) => (
              <article
                key={review.id}
                className="bg-light-surface-card border border-light-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-sm"
              >
                <div className="flex items-start justify-between gap-gutter-md">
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
                    </div>
                    <div className="flex items-center gap-gutter-xs text-light-primary tabular-nums">
                      <span className="font-label text-label-sm">
                        {'★'.repeat(review.bintang)}
                        {'☆'.repeat(5 - review.bintang)}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-muted">
                        {review.bintang}/5
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={deletingId === review.id}
                    onClick={() => void handleDeleteReview(review.id)}
                    aria-label={`Hapus ulasan ${review.namaPanggilan}`}
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-md bg-light-surface border border-light-outline-variant text-light-on-surface-muted hover:text-light-on-surface hover:bg-light-secondary-container font-label text-label-sm transition-colors shrink-0"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      delete
                    </span>
                    <span>{deletingId === review.id ? 'Menghapus...' : 'Hapus'}</span>
                  </button>
                </div>

                <p className="font-body text-body-md text-light-on-surface">{review.komentar}</p>

                <div className="flex flex-wrap items-center gap-gutter-sm text-light-on-surface-muted font-body text-body-sm pt-gutter-xs border-t border-light-outline-variant">
                  <span>
                    {review.waktuKirim
                      ? new Intl.DateTimeFormat('id-ID', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        }).format(review.waktuKirim)
                      : 'Baru saja'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>ID Akun: {review.authorUid.slice(0, 10)}...</span>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
