import { apiClient, toQueryString } from '@/core/http/api-client';
import type { ListQuery, Page } from '@/core/types/common.type';

import type { InvoiceFilterOptions, InvoiceFilters, InvoiceRecord, InvoiceStatus } from '../types';

export const invoicesService = {
  list: (query: ListQuery & InvoiceFilters) =>
    apiClient.get<Page<InvoiceRecord>>(`/invoices${toQueryString(query)}`),
  /** Distinct semesters available for filtering. */
  filterOptions: (deleted = false) =>
    apiClient.get<InvoiceFilterOptions>(
      `/invoices/filter-options${deleted ? '?deleted=true' : ''}`,
    ),
  /** Manual correction of a payment status; the server records it in the audit trail. */
  setStatus: (id: number, status: InvoiceStatus) =>
    apiClient.patch<InvoiceRecord>(`/invoices/${id}/status`, { status }),
  /** Soft-delete an invoice and cancel any pending WhatsApp reminders for it. */
  remove: (id: number, reason?: string) =>
    apiClient.delete(`/invoices/${id}${toQueryString({ reason: reason?.trim() || undefined })}`),
  /** Restore a soft-deleted invoice back to the active list. */
  restore: (id: number) => apiClient.post<InvoiceRecord>(`/invoices/${id}/restore`),
};
