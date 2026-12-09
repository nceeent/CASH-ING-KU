import { useEffect, useState } from 'react';
import {
  Product,
  buildWhatsAppUrl,
  formatRupiah,
  formatSupportedTypesLabel,
} from '../data/catalog';
import { ProductImage } from './ProductImage';

interface OrderModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToBag: (product: Product, selectedModel: string, customNote: string, quantity: number) => void;
}

export function OrderModal({ product, onClose, onAddToBag }: OrderModalProps) {
  const [selectedModel, setSelectedModel] = useState('');
  const [customModelInput, setCustomModelInput] = useState('');
  const [customNote, setCustomNote] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedModel(product.daftarTipeHp[0] ?? '');
      setCustomModelInput('');
      setCustomNote('');
      setQuantity(1);
      setCopied(false);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const isOtherModel = selectedModel === '__other__';
  const effectiveModel = isOtherModel
    ? customModelInput.trim() || 'Tipe HP lainnya (akan dikonfirmasi)'
    : selectedModel;

  const totalPrice = product.harga * quantity;

  const orderMessageLines = [
    `Halo CASH ING KU, saya mau pesan:`,
    `- Desain: ${product.namaDesain} (${product.bahan} · ${product.status})`,
    `- Tipe HP: ${effectiveModel}`,
    `- Jumlah: ${quantity} pcs`,
    ...(customNote.trim() ? [`- Catatan/Request: ${customNote.trim()}`] : []),
    `- Estimasi Total: ${formatRupiah(totalPrice)}`,
  ];
  const orderMessage = orderMessageLines.join('\n');
  const whatsappUrl = buildWhatsAppUrl(orderMessage);

  const handleCopyForInstagram = async () => {
    try {
      await navigator.clipboard.writeText(orderMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const handleAddAndClose = () => {
    onAddToBag(product, effectiveModel, customNote.trim(), quantity);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-page-margin"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-card text-light-on-surface-card border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span
              className={`inline-flex self-start items-center px-gutter-md py-gutter-xs rounded-full font-label text-label-sm ${
                product.status === 'Ready Stock'
                  ? 'bg-light-status-ready text-light-on-status-ready'
                  : 'bg-light-status-preorder text-light-on-status-preorder'
              }`}
            >
              {product.status}
            </span>
            <h2 id="order-modal-title" className="font-headline text-headline-md text-light-on-surface">
              {product.namaDesain}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail pemesanan"
            className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface border border-light-outline-variant text-light-on-surface hover:bg-light-secondary-container transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary shrink-0"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-gutter-lg items-stretch">
          <div className="w-full sm:w-40 aspect-square rounded-md overflow-hidden bg-light-surface shrink-0">
            <ProductImage
              src={product.imageUrl}
              alt={product.imageAlt || product.namaDesain}
              title={product.namaDesain}
            />
          </div>
          <div className="flex flex-col justify-between gap-gutter-sm flex-1">
            <div className="flex flex-col gap-gutter-xs">
              <p className="font-body text-body-sm text-light-on-surface-muted">
                {product.kategori} · Bahan {product.bahan}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-muted">
                {formatSupportedTypesLabel(product.daftarTipeHp)}
              </p>
              <p className="font-body text-body-sm text-light-on-surface">{product.deskripsiSingkat}</p>
            </div>
            <p className="font-title text-title-lg text-light-primary tabular-nums">
              {formatRupiah(product.harga)}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="phone-model-select" className="font-label text-label-lg text-light-on-surface">
              Pilih Tipe HP
            </label>
            <select
              id="phone-model-select"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
            >
              {product.daftarTipeHp.map((model) => (
                <option key={model} value={model}>
                  {model}
                </option>
              ))}
              <option value="__other__">Tipe HP Lainnya (Tulis manual)</option>
            </select>
          </div>

          {isOtherModel && (
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="custom-model-input" className="font-label text-label-lg text-light-on-surface">
                Seri HP Lengkap
              </label>
              <input
                id="custom-model-input"
                type="text"
                value={customModelInput}
                onChange={(e) => setCustomModelInput(e.target.value)}
                placeholder="Contoh: iPhone 11 Pro Max / Samsung A54"
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-muted focus:border-light-primary focus:outline-none"
              />
            </div>
          )}

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="custom-note-input" className="font-label text-label-lg text-light-on-surface">
              {product.kategori === 'Custom Desain'
                ? 'Request Inisial / Nama / Foto'
                : 'Catatan Tambahan (Opsional)'}
            </label>
            <input
              id="custom-note-input"
              type="text"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder={
                product.kategori === 'Custom Desain'
                  ? 'Contoh: Inisial "A.R", font serif, atau kirim foto via chat'
                  : 'Contoh: Seri HP spesifik atau catatan warna'
              }
              className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-muted focus:border-light-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-gutter-md pt-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">Jumlah</span>
            <div className="inline-flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Kurangi jumlah"
                className="w-10 h-10 inline-flex items-center justify-center rounded-md border border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-secondary-container transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  remove
                </span>
              </button>
              <span className="w-8 text-center font-title text-title-md tabular-nums text-light-on-surface">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                aria-label="Tambah jumlah"
                className="w-10 h-10 inline-flex items-center justify-center rounded-md border border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-secondary-container transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  add
                </span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
          <div className="flex items-baseline justify-between">
            <span className="font-body text-body-md text-light-on-surface-muted">Estimasi Total</span>
            <span className="font-title text-title-lg text-light-on-surface tabular-nums">
              {formatRupiah(totalPrice)}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary px-gutter-lg py-gutter-md rounded-md font-label text-label-lg transition-colors duration-state-change ease-state-change hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                chat
              </span>
              <span>Lanjut Pesan via WhatsApp</span>
            </a>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <button
                type="button"
                onClick={handleAddAndClose}
                className="inline-flex items-center justify-center gap-gutter-xs bg-light-secondary-container text-light-on-secondary-container px-gutter-md py-gutter-sm rounded-md font-label text-label-lg transition-colors duration-state-change hover:opacity-90 whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  shopping_bag
                </span>
                <span>Simpan ke Daftar</span>
              </button>

              <button
                type="button"
                onClick={handleCopyForInstagram}
                className="inline-flex items-center justify-center gap-gutter-xs bg-light-surface border border-light-outline-variant text-light-on-surface px-gutter-md py-gutter-sm rounded-md font-label text-label-lg transition-colors duration-state-change hover:bg-light-secondary-container whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                  {copied ? 'check' : 'content_copy'}
                </span>
                <span>{copied ? 'Format Disalin' : 'Salin Format DM IG'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
