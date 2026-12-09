import { useEffect, useState } from 'react';
import { OrderItem, buildWhatsAppUrl, formatRupiah } from '../data/catalog';
import { ProductImage } from './ProductImage';

interface OrderBagDrawerProps {
  isOpen: boolean;
  items: OrderItem[];
  onClose: () => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearBag: () => void;
}

export function OrderBagDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearBag,
}: OrderBagDrawerProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalAmount = items.reduce((sum, item) => sum + item.product.harga * item.quantity, 0);
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const messageLines = [
    'Halo CASH ING KU, saya mau pesan daftar casing berikut:',
    ...items.map((item, idx) => {
      const note = item.customNote ? ` [Catatan: ${item.customNote}]` : '';
      return `${idx + 1}. ${item.product.namaDesain} (${item.product.bahan}) — ${item.selectedModel} (${
        item.quantity
      } pcs @ ${formatRupiah(item.product.harga)})${note}`;
    }),
    `Total (${totalCount} pcs): ${formatRupiah(totalAmount)}`,
  ];

  const orderText = messageLines.join('\n');
  const whatsappUrl = buildWhatsAppUrl(orderText);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(orderText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bag-drawer-title"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-md h-full bg-light-surface-card text-light-on-surface-card border-l border-light-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-lg overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between gap-gutter-md pb-gutter-md border-b border-light-outline-variant">
            <div className="flex flex-col gap-gutter-xs">
              <h2 id="bag-drawer-title" className="font-headline text-headline-md text-light-on-surface">
                Daftar Pesanan
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-muted tabular-nums">
                {totalCount} casing siap dipesan
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup daftar pesanan"
              className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface border border-light-outline-variant text-light-on-surface hover:bg-light-secondary-container transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          {items.length === 0 ? (
            <div className="py-section flex flex-col items-center justify-center text-center gap-gutter-sm">
              <span className="material-symbols-outlined text-[36px] text-light-on-surface-muted" aria-hidden="true">
                shopping_bag
              </span>
              <p className="font-title text-title-md text-light-on-surface">Daftar pesanan masih kosong</p>
              <p className="font-body text-body-sm text-light-on-surface-muted">
                Pilih casing dari katalog untuk ditambahkan ke daftar pesanan kamu.
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-gutter-md">
              {items.map((item) => (
                <li
                  key={item.key}
                  className="flex gap-gutter-md pb-gutter-md border-b border-light-outline-variant last:border-b-0"
                >
                  <div className="w-20 h-20 rounded-md overflow-hidden bg-light-surface shrink-0">
                    <ProductImage
                      src={item.product.imageUrl}
                      alt={item.product.imageAlt || item.product.namaDesain}
                      title={item.product.namaDesain}
                    />
                  </div>
                  <div className="flex-1 flex flex-col justify-between gap-gutter-xs min-w-0">
                    <div className="flex items-start justify-between gap-gutter-xs">
                      <div className="min-w-0">
                        <h3 className="font-title text-title-md text-light-on-surface truncate">
                          {item.product.namaDesain}
                        </h3>
                        <p className="font-body text-body-sm text-light-on-surface-muted">{item.selectedModel}</p>
                        {item.customNote && (
                          <p className="font-body text-body-sm text-light-on-surface-muted">
                            Catatan: {item.customNote}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.key)}
                        aria-label={`Hapus ${item.product.namaDesain}`}
                        className="p-1 text-light-on-surface-muted hover:text-light-on-surface transition-colors"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
                      <span className="font-title text-title-md text-light-on-surface tabular-nums">
                        {formatRupiah(item.product.harga * item.quantity)}
                      </span>
                      <div className="inline-flex items-center gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.key, -1)}
                          aria-label="Kurangi jumlah"
                          className="w-8 h-8 inline-flex items-center justify-center rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-secondary-container"
                        >
                          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                            remove
                          </span>
                        </button>
                        <span className="w-6 text-center font-label text-label-lg tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.key, 1)}
                          aria-label="Tambah jumlah"
                          className="w-8 h-8 inline-flex items-center justify-center rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-secondary-container"
                        >
                          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                            add
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
            <div className="flex items-baseline justify-between">
              <span className="font-body text-body-md text-light-on-surface-muted">Total Estimasi</span>
              <span className="font-title text-title-lg text-light-on-surface tabular-nums">
                {formatRupiah(totalAmount)}
              </span>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary px-gutter-lg py-gutter-md rounded-md font-label text-label-lg transition-colors duration-state-change hover:opacity-90"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                chat
              </span>
              <span>Kirim Pesanan via WhatsApp</span>
            </a>

            <div className="flex items-center justify-between gap-gutter-sm">
              <button
                type="button"
                onClick={handleCopy}
                className="flex-1 inline-flex items-center justify-center gap-gutter-xs bg-light-surface border border-light-outline-variant text-light-on-surface px-gutter-md py-gutter-sm rounded-md font-label text-label-lg transition-colors duration-state-change hover:bg-light-secondary-container"
              >
                <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                  {copied ? 'check' : 'content_copy'}
                </span>
                <span>{copied ? 'Disalin' : 'Salin untuk DM IG'}</span>
              </button>
              <button
                type="button"
                onClick={onClearBag}
                className="inline-flex items-center justify-center px-gutter-md py-gutter-sm rounded-md border border-light-outline-variant text-light-on-surface-muted font-label text-label-lg hover:text-light-on-surface hover:bg-light-surface transition-colors"
              >
                Kosongkan
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
