export type ProductCategory = 'iPhone' | 'Samsung' | 'Android Lain' | 'Custom Desain';
export type FilterCategory = 'Semua' | ProductCategory;
export type CaseMaterial = 'Softcase' | 'Hardcase' | 'MagSafe';
export type StockStatus = 'Ready Stock' | 'Pre-Order';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'iPhone',
  'Samsung',
  'Android Lain',
  'Custom Desain',
];

export const FILTER_CATEGORIES: FilterCategory[] = ['Semua', ...PRODUCT_CATEGORIES];

export const CASE_MATERIALS: CaseMaterial[] = ['Softcase', 'Hardcase', 'MagSafe'];

export const STOCK_STATUSES: StockStatus[] = ['Ready Stock', 'Pre-Order'];

export const REVIEW_LIMITS = {
  namaPanggilanMax: 50,
  tipeHpDibeliMax: 60,
  komentarMax: 500,
  authorUidPattern: /^[a-zA-Z0-9_-]+$/,
} as const;

export const CATALOG_LIMITS = {
  namaDesainMax: 80,
  daftarTipeHpMaxCount: 30,
  tipeHpItemMax: 60,
  deskripsiSingkatMax: 300,
  imageUrlMax: 500,
  imageAltMax: 160,
  hargaMin: 1000,
  hargaMax: 10000000,
} as const;

export interface Product {
  id: string;
  namaDesain: string;
  kategori: ProductCategory;
  daftarTipeHp: string[];
  bahan: CaseMaterial;
  harga: number;
  status: StockStatus;
  deskripsiSingkat: string;
  imageUrl: string;
  imageAlt: string;
}

export interface ReviewItem {
  id: string;
  namaPanggilan: string;
  tipeHpDibeli: string;
  bintang: number;
  komentar: string;
  waktuKirim: Date | null;
  authorUid: string;
}

export interface OrderItem {
  key: string;
  product: Product;
  selectedModel: string;
  customNote: string;
  quantity: number;
}

export const WHATSAPP_NUMBER = '6281234567890';

// Data katalog awal untuk dimigrasikan oleh Admin ke Firestore (koleksi catalogCases)
export const INITIAL_CATALOG_SEED: Product[] = [
  {
    id: 'midnight-wave-magsafe',
    namaDesain: 'Midnight Wave MagSafe',
    kategori: 'iPhone',
    daftarTipeHp: ['iPhone 13', 'iPhone 14', 'iPhone 15', 'iPhone 16 Pro Max'],
    bahan: 'MagSafe',
    harga: 119000,
    status: 'Ready Stock',
    deskripsiSingkat:
      'MagSafe Hybrid Hardcase — belakang akrilik bening anti-menguning & bumper tahan benturan.',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrCk8Ako-ssOkaAsEMk09Y573Ks1ahDzc1rkhOezXNOk5IhYvVzNBz3eyQVLmILe5danI81ekKA0HYB7F_VoOr_ZDD4GqYMtsE9uq1Mmf28H9V3Zc6YLFrlMt_la8GRUJqVWwB_mJqcMTzt-TPYXIFINMxz2o2-aENh8wTNXCn_FJWrEpwCyWcSLW_tokIrKChUz7l_l-Nvvx80LgwtT0GEU0u2aJ5ixoDvCK_Upx4JJJKMBvXR_dnVeEzhbUPq1LJ4',
    imageAlt: 'Casing HP Midnight Wave MagSafe dengan ring magnetik biru navy',
  },
  {
    id: 'ivory-grid-minimal',
    namaDesain: 'Ivory Grid Minimal',
    kategori: 'iPhone',
    daftarTipeHp: ['iPhone 12', 'iPhone 13', 'iPhone 14', 'iPhone 15 Series'],
    bahan: 'Softcase',
    harga: 89000,
    status: 'Ready Stock',
    deskripsiSingkat:
      'Softcase Silicone Matte — lentur, halus digenggam, dengan pelindung kamera timbul.',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrDqfIDqoDG2aSpN9wH9Tb94ipxezoZfFsSEJ_4L_DKGgd3Qp9OOyXta8wZ-wU7B7srDL12apQPHKG0_zMWvGHwlrbqjT0kH7Tcb0fdT-ECN1ZVjuvTIASoR7qs5g6atgANDhYVZwKai9vizu1XgYrYUlW8vl2YJe8MmJOxr12WBiQtL5LTPhrXNUx4iTD4mHryEHqtbY0Xr7TaEDi3C_zwCkj6Pb89tJaa6UfU1JdHZNWq6TOFsVXLWR68O0yM',
    imageAlt: 'Casing HP Ivory Grid Minimal motif kotak minimalis',
  },
  {
    id: 'cobalt-aura-shield',
    namaDesain: 'Cobalt Aura Shield',
    kategori: 'Samsung',
    daftarTipeHp: ['Samsung S23', 'Samsung S24 Ultra', 'Samsung A55 5G'],
    bahan: 'Hardcase',
    harga: 99000,
    status: 'Ready Stock',
    deskripsiSingkat:
      'Hardcase Polycarbonate — kokoh tahan benturan dengan finishing matte anti-sidik jari.',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrATp2E9k0lk_vSK-25aonM33w8KOhrAuNaDleabEX2jMy2lsLB0WxS7s0XPAxuj7jlWh6d_SZ7kTJdTN97ESR_JEmKjUNVenxwBU0RAJVkT3cKV-_B5R9hXC4bsP1MPInc1ox69Sgv7sl1rFvlu8to7RVfDd7Lp1Kbp5I9cE4967qCm3CqtJUIu7sGVOooxtL1J1wwdG-iMTEgVkQxee9GA8jWiv7Jb7D5uxbyNPF5dLL2Yy_qX_Yp0Jtze',
    imageAlt: 'Casing HP Cobalt Aura Shield warna biru navy matte untuk Samsung',
  },
  {
    id: 'botanical-mist-clear',
    namaDesain: 'Botanical Mist Clear',
    kategori: 'Android Lain',
    daftarTipeHp: ['Xiaomi 14', 'Oppo Reno 12', 'Vivo V30'],
    bahan: 'Softcase',
    harga: 85000,
    status: 'Ready Stock',
    deskripsiSingkat:
      'Softcase Anti-Crack TPU — bening kristal anti-menguning dengan sudut peredam benturan.',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrAS6q04h0pyla28KeiLtWaUf-kvas8I4S7Yk78_NfPbTS7LLgxrwIn-nLjCFtFPnmRsril0z0YkeAuykYl1nyZJeL4qyzhUaKiiUxmVqDZ9Mx7j5QdMKrI2clu2CPo49QpfDpabP-sNwvh5QlEYD3y3-3SQIwJSHI_o7M_gmp4UQhnXAU1HXMOl7-9p7IBgWcNI38ROOvi622k2lzcTP8LgNO0t-ZNQUU_06YOVfvzz3AqTZDpj_lAUEVRU8YjsTQ',
    imageAlt: 'Casing HP Botanical Mist Clear bening dengan ilustrasi daun minimalis',
  },
  {
    id: 'custom-initial-foto',
    namaDesain: 'Custom Initial & Foto',
    kategori: 'Custom Desain',
    daftarTipeHp: ['iPhone', 'Samsung', 'Xiaomi', 'Oppo', 'Vivo'],
    bahan: 'Softcase',
    harga: 109000,
    status: 'Pre-Order',
    deskripsiSingkat:
      'Custom Softcase / Hardcase — cetak UV tajam anti-luntur, bebas request nama atau foto.',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrDnHg5C_BRusLGevFdiyjb_HcsSakAYREqY2ruXmtrk_05o8mxptBbxgsStjkrSaxq0njGND5Kc7ETQefWKiWyh-qRiEIvt_5LH_yjfuRA8dc55nhDunJMMsBZN7RtBLuNLLRZdZmHAXPacc4n6Z--QKzyEGbRBTZxvK3ezCjVNgr_ysiKEJHHqL5JDUpVQfmKXoHxevrPNN3FJklrX2ZzXkdkeJVEFNMpVoHHECuxxxP-n01Fc8qZ60F-ZVdUJ',
    imageAlt: 'Casing HP Custom Initial dan Foto dengan cetak monogram modern',
  },
  {
    id: 'terracotta-arc-slim',
    namaDesain: 'Terracotta Arc Slim',
    kategori: 'Samsung',
    daftarTipeHp: ['Samsung Z Flip 5', 'Samsung S24', 'Samsung A35 5G'],
    bahan: 'MagSafe',
    harga: 115000,
    status: 'Pre-Order',
    deskripsiSingkat:
      'MagSafe Hybrid Case — tipis, ringan, dengan pelindung lensa presisi dan tepi tahan banting.',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrDGEozrY5J7Mgsbkr3O-lgcoVzQ44XZ5FaEELAvYKxtwVVcLfJDE77JorftHXgyffEZgBQDOsi_HVXEilQdsAHdc-h8ELM-uwyKnYoOL_RT59vDx_wVbZ9GCD_FKl2Jt6z5D_sMf9JzytP6NmhBgi3NOF7HOy9_QV5MAQQx9s2shbfFDHyhRFG7L9NhZj73yhdRO5gjmXq4eJpdHHgAarr7zmgC8IjeMiZQMb5cVnUhbF8DvwK24TnQWQ7lmy74',
    imageAlt: 'Casing HP Terracotta Arc Slim dengan desain lengkung modern',
  },
];

export function formatRupiah(amount: number): string {
  return `Rp${amount.toLocaleString('id-ID')}`;
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function formatSupportedTypesLabel(daftarTipeHp: string[]): string {
  return `Tipe: ${daftarTipeHp.join(', ')}`;
}
