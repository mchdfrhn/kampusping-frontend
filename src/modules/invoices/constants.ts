import type { InvoiceSource, InvoiceStatus } from './types';

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  paid: 'Lunas',
  unpaid: 'Belum lunas',
};

export const INVOICE_STATUS_TONES: Record<InvoiceStatus, 'success' | 'warning'> = {
  paid: 'success',
  unpaid: 'warning',
};

export const INVOICE_STATUS_OPTIONS = (Object.keys(INVOICE_STATUS_LABELS) as InvoiceStatus[]).map(
  (value) => ({ value, label: INVOICE_STATUS_LABELS[value] }),
);

export const INVOICE_SOURCE_LABELS: Record<InvoiceSource, string> = {
  siakad: 'SIAKAD/Civitas',
  sipema: 'SIPEMA',
};

/** Longest semester accepted by the list filter (`invoices/router.py`). */
export const INVOICE_SEMESTER_MAX = 50;

export const MARK_UNPAID_TEXT = {
  title: 'Tandai belum lunas',
  confirm: 'Tandai belum lunas',
  effect: 'Mahasiswa akan kembali menerima pengingat WhatsApp untuk tagihan ini.',
};

export const MARK_PAID_TEXT = {
  title: 'Tandai lunas',
  confirm: 'Tandai lunas',
  effect: 'Pengingat WhatsApp untuk tagihan ini akan dihentikan.',
};

export type InvoiceView = 'active' | 'deleted';

export const INVOICE_VIEW_TABS: Array<{ value: InvoiceView; label: string }> = [
  { value: 'active', label: 'Aktif' },
  { value: 'deleted', label: 'Terhapus' },
];

export const DELETE_INVOICE_TEXT = {
  title: 'Hapus tagihan',
  confirm: 'Hapus tagihan',
  effect:
    'Tagihan akan disembunyikan dari daftar aktif, dikeluarkan dari rekap dasbor/laporan, dan pengingat WhatsApp yang masih antre akan dibatalkan. Tagihan masih dapat dipulihkan dari tab Terhapus.',
  notesLabel: 'Alasan penghapusan',
  notesPlaceholder: 'Contoh: Dihapus di Civitas, salah input, atau data trial (opsional)',
};

export const RESTORE_INVOICE_TEXT = {
  title: 'Pulihkan tagihan',
  confirm: 'Pulihkan tagihan',
  effect:
    'Tagihan akan dikembalikan ke daftar aktif dengan status terakhirnya dan dihitung kembali pada rekap dasbor/laporan.',
};
