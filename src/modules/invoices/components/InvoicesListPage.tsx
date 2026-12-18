'use client';

import CheckCircleOutlineOutlinedIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import RestoreFromTrashOutlinedIcon from '@mui/icons-material/RestoreFromTrashOutlined';
import UndoOutlinedIcon from '@mui/icons-material/UndoOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import type { Dayjs } from 'dayjs';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { AppActionConfirmDialog } from '@/components/base/AppActionConfirmDialog';
import { AppConfirmDialog } from '@/components/base/AppConfirmDialog';
import { AppDataGrid } from '@/components/base/AppDataGrid';
import { AppDatePicker } from '@/components/base/AppDatePicker';
import { AppSearchField } from '@/components/base/AppSearchField';
import { AppStatusChip } from '@/components/base/AppStatusChip';
import { AppTabs } from '@/components/base/AppTabs';
import { gridActionButtonSx } from '@/components/base/styles/gridActionButtonStyles';
import { PageHeader } from '@/components/layout/PageHeader';
import { permissions } from '@/core/auth/permissions';
import { usePermission } from '@/core/auth/useAuth';
import { routes } from '@/core/config/route.config';
import { useServerGrid } from '@/core/hooks/useServerGrid';
import { getErrorMessage } from '@/core/http/api-error';
import { useNotify } from '@/core/notify/NotifyProvider';
import { DATE_API_FORMAT, formatDisplayDate, formatDisplayDateTime } from '@/core/utils/date.util';
import { formatRupiah } from '@/core/utils/format.util';
import { getActionColumnWidth } from '@/core/utils/grid-action-column.util';

import {
  DELETE_INVOICE_TEXT,
  INVOICE_SOURCE_LABELS,
  INVOICE_STATUS_LABELS,
  INVOICE_STATUS_OPTIONS,
  INVOICE_STATUS_TONES,
  INVOICE_VIEW_TABS,
  type InvoiceView,
  MARK_PAID_TEXT,
  MARK_UNPAID_TEXT,
  RESTORE_INVOICE_TEXT,
} from '../constants';
import { invoicesService } from '../services/invoices.service';
import type { InvoiceFilterOptions, InvoiceFilters, InvoiceRecord, InvoiceStatus } from '../types';

const DEFAULT_SORT = { field: 'due_date', order: 'desc' } as const;

/** A half-typed date is an invalid Dayjs; it must not reach the API. */
const toApiDate = (value: Dayjs | null): string | undefined =>
  value?.isValid() ? value.format(DATE_API_FORMAT) : undefined;

export const InvoicesListPage = () => {
  const notify = useNotify();
  const canUpdate = usePermission(permissions.invoicesUpdate);

  const [view, setView] = useState<InvoiceView>('active');
  const [status, setStatus] = useState<InvoiceStatus | ''>('');
  const [semester, setSemester] = useState('');
  const [dueFrom, setDueFrom] = useState<Dayjs | null>(null);
  const [dueTo, setDueTo] = useState<Dayjs | null>(null);
  const [target, setTarget] = useState<InvoiceRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InvoiceRecord | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<InvoiceRecord | null>(null);
  const [filterOptions, setFilterOptions] = useState<InvoiceFilterOptions>({ semesters: [] });

  const isDeletedView = view === 'deleted';

  const loadFilterOptions = useCallback(async (deletedView: boolean) => {
    try {
      const options = await invoicesService.filterOptions(deletedView);
      setFilterOptions(options);
    } catch {
      setFilterOptions({ semesters: [] });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    invoicesService
      .filterOptions(isDeletedView)
      .then((options) => {
        if (!cancelled) setFilterOptions(options);
      })
      .catch(() => {
        if (!cancelled) setFilterOptions({ semesters: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [isDeletedView]);

  const dueFromParam = toApiDate(dueFrom);
  const dueToParam = toApiDate(dueTo);
  const filters = useMemo<InvoiceFilters>(
    () => ({
      status: status || undefined,
      semester: semester || undefined,
      due_from: dueFromParam,
      due_to: dueToParam,
      deleted: isDeletedView ? true : undefined,
    }),
    [status, semester, dueFromParam, dueToParam, isDeletedView],
  );

  const grid = useServerGrid<InvoiceRecord, InvoiceFilters>({
    fetcher: invoicesService.list,
    defaultSort: DEFAULT_SORT,
    filters,
    onError: notify.error,
  });

  // The status the confirmed action sets: paid invoices go back to unpaid and vice versa.
  const nextStatus: InvoiceStatus = target?.status === 'paid' ? 'unpaid' : 'paid';
  const dialogText = nextStatus === 'unpaid' ? MARK_UNPAID_TEXT : MARK_PAID_TEXT;

  const handleViewChange = (_event: React.SyntheticEvent, nextView: InvoiceView) => {
    setView(nextView);
    setSemester('');
  };

  const handleConfirm = async () => {
    if (!target) return;
    try {
      await invoicesService.setStatus(target.id, nextStatus);
      notify.success('Status tagihan diperbarui.');
    } catch (error) {
      notify.error(getErrorMessage(error, 'Gagal memperbarui status tagihan.'));
    } finally {
      setTarget(null);
      // Also after a failure: a 404 or a concurrent change means the row on screen is stale.
      await grid.reload();
    }
  };

  const handleDeleteConfirm = async (reason?: string) => {
    if (!deleteTarget) return;
    try {
      await invoicesService.remove(deleteTarget.id, reason);
      notify.success('Tagihan berhasil dihapus.');
    } catch (error) {
      notify.error(getErrorMessage(error, 'Gagal menghapus tagihan.'));
    } finally {
      setDeleteTarget(null);
      await Promise.all([grid.reload(), loadFilterOptions(isDeletedView)]);
    }
  };

  const handleRestoreConfirm = async () => {
    if (!restoreTarget) return;
    try {
      await invoicesService.restore(restoreTarget.id);
      notify.success('Tagihan berhasil dipulihkan.');
    } catch (error) {
      notify.error(getErrorMessage(error, 'Gagal memulihkan tagihan.'));
    } finally {
      setRestoreTarget(null);
      await Promise.all([grid.reload(), loadFilterOptions(isDeletedView)]);
    }
  };

  const columns = useMemo<GridColDef<InvoiceRecord>[]>(() => {
    const base: GridColDef<InvoiceRecord>[] = [
      { field: 'invoice_code', headerName: 'Kode tagihan', minWidth: 140, flex: 0.9 },
      {
        field: 'nim',
        headerName: 'NIM',
        minWidth: 95,
        flex: 0.5,
        sortable: false,
        valueGetter: (_value, row) => row.student.nim,
      },
      {
        field: 'student_name',
        headerName: 'Nama',
        minWidth: 150,
        flex: 1.1,
        sortable: false,
        valueGetter: (_value, row) => row.student.name,
      },
      { field: 'semester', headerName: 'Semester', minWidth: 80, flex: 0.4, sortable: false },
      {
        field: 'amount',
        headerName: 'Nominal',
        type: 'number',
        minWidth: 120,
        flex: 0.65,
        valueFormatter: (value) => formatRupiah(Number(value)),
        renderCell: ({ row }) => {
          const formatted = formatRupiah(row.amount);
          if (!row.breakdown || row.breakdown.length === 0) {
            return formatted;
          }
          const tooltipContent = (
            <Box sx={{ minWidth: 220, py: 0.5 }}>
              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  fontWeight: 700,
                  letterSpacing: 0.4,
                  mb: 0.75,
                  opacity: 0.85,
                  textTransform: 'uppercase',
                }}
              >
                Rincian Komponen Biaya
              </Typography>
              <Stack spacing={0.5}>
                {row.breakdown.map((item) => (
                  <Stack
                    key={item.label}
                    direction="row"
                    spacing={2}
                    sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}
                  >
                    <Typography variant="caption" sx={{ opacity: 0.92 }}>
                      {item.label}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
                    >
                      {formatRupiah(item.amount)}
                    </Typography>
                  </Stack>
                ))}
                <Box
                  sx={{
                    borderTop: '1px solid rgba(255,255,255,0.22)',
                    mt: 0.5,
                    pt: 0.5,
                    display: 'flex',
                    justifyContent: 'space-between',
                  }}
                >
                  <Typography variant="caption" sx={{ fontWeight: 700 }}>
                    Total
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
                  >
                    {formatted}
                  </Typography>
                </Box>
              </Stack>
            </Box>
          );
          return (
            <Tooltip title={tooltipContent} arrow>
              <Typography
                component="span"
                variant="body2"
                sx={{
                  borderBottom: '1px dashed',
                  borderColor: 'primary.main',
                  cursor: 'help',
                  fontVariantNumeric: 'tabular-nums',
                  fontWeight: 500,
                }}
              >
                {formatted}
              </Typography>
            </Tooltip>
          );
        },
      },
      {
        field: 'due_date',
        headerName: 'Jatuh tempo',
        minWidth: 110,
        flex: 0.6,
        valueFormatter: (value) => formatDisplayDate(value ? String(value) : null),
      },
      {
        field: 'status',
        headerName: 'Status',
        minWidth: 105,
        flex: 0.5,
        renderCell: ({ row }) => (
          <AppStatusChip
            status={INVOICE_STATUS_TONES[row.status]}
            label={INVOICE_STATUS_LABELS[row.status]}
          />
        ),
      },
    ];

    const viewColumns: GridColDef<InvoiceRecord>[] = isDeletedView
      ? [
          ...base,
          {
            field: 'deleted_at',
            headerName: 'Dihapus pada',
            minWidth: 150,
            flex: 0.75,
            valueFormatter: (value) => formatDisplayDateTime(value ? String(value) : null),
          },
          {
            field: 'deleted_by',
            headerName: 'Dihapus oleh',
            minWidth: 150,
            flex: 0.75,
            sortable: false,
            valueFormatter: (value) => (value ? String(value) : '-'),
          },
          {
            field: 'delete_reason',
            headerName: 'Alasan hapus',
            minWidth: 180,
            flex: 1,
            sortable: false,
            renderCell: ({ row }) => {
              const reason = row.delete_reason || '-';
              return (
                <Tooltip title={reason}>
                  <Typography noWrap sx={{ width: '100%' }} variant="body2">
                    {reason}
                  </Typography>
                </Tooltip>
              );
            },
          },
        ]
      : [
          ...base,
          {
            field: 'paid_at',
            headerName: 'Dibayar pada',
            minWidth: 110,
            flex: 0.6,
            sortable: false,
            valueFormatter: (value) => formatDisplayDate(value ? String(value) : null),
          },
          {
            field: 'paid_via',
            headerName: 'Kanal bayar',
            minWidth: 95,
            flex: 0.5,
            sortable: false,
            valueFormatter: (value) =>
              value ? INVOICE_SOURCE_LABELS[value as keyof typeof INVOICE_SOURCE_LABELS] : '-',
          },
          {
            field: 'source',
            headerName: 'Sumber',
            minWidth: 85,
            flex: 0.4,
            sortable: false,
            valueFormatter: (value) =>
              INVOICE_SOURCE_LABELS[value as keyof typeof INVOICE_SOURCE_LABELS],
          },
        ];

    if (!canUpdate) return viewColumns;

    return [
      ...viewColumns,
      {
        field: '__actions__',
        headerName: 'Aksi',
        sortable: false,
        filterable: false,
        width: getActionColumnWidth(isDeletedView ? 1 : 2),
        renderCell: ({ row }) => {
          if (isDeletedView) {
            return (
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', height: '100%' }}>
                <Tooltip title={RESTORE_INVOICE_TEXT.title}>
                  <IconButton
                    aria-label={`Pulihkan ${row.invoice_code}`}
                    size="small"
                    sx={gridActionButtonSx.approve}
                    onClick={() => setRestoreTarget(row)}
                  >
                    <RestoreFromTrashOutlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>
            );
          }

          const paid = row.status === 'paid';
          const label = paid ? MARK_UNPAID_TEXT.title : MARK_PAID_TEXT.title;
          return (
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', height: '100%' }}>
              <Tooltip title={label}>
                <IconButton
                  aria-label={`${label} ${row.invoice_code}`}
                  size="small"
                  sx={paid ? gridActionButtonSx.reject : gridActionButtonSx.approve}
                  onClick={() => setTarget(row)}
                >
                  {paid ? (
                    <UndoOutlinedIcon fontSize="small" />
                  ) : (
                    <CheckCircleOutlineOutlinedIcon fontSize="small" />
                  )}
                </IconButton>
              </Tooltip>
              <Tooltip title={DELETE_INVOICE_TEXT.title}>
                <IconButton
                  aria-label={`Hapus ${row.invoice_code}`}
                  size="small"
                  sx={gridActionButtonSx.delete}
                  onClick={() => setDeleteTarget(row)}
                >
                  <DeleteOutlineOutlinedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
          );
        },
      },
    ];
  }, [canUpdate, isDeletedView]);

  return (
    <>
      <PageHeader
        title="Tagihan"
        description="Tagihan uang kuliah hasil impor. Status pembayaran mengikuti impor SIAKAD/SIPEMA; koreksi manual dicatat dalam jejak audit."
        breadcrumbs={[{ label: 'Dasbor', href: routes.dashboard }, { label: 'Tagihan' }]}
        actions={
          <Button
            color="inherit"
            variant="outlined"
            startIcon={<RefreshOutlinedIcon />}
            onClick={() => void grid.reload()}
            sx={{ borderColor: 'divider' }}
          >
            Muat ulang
          </Button>
        }
      />

      <Card
        sx={{
          display: 'flex',
          flex: 1,
          flexDirection: 'column',
          minHeight: 360,
          p: 2,
          overflow: 'hidden',
        }}
      >
        <Box sx={{ mb: 2 }}>
          <AppTabs items={INVOICE_VIEW_TABS} value={view} onChange={handleViewChange} />
        </Box>
        <Box sx={{ alignItems: 'center', display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
          <AppSearchField
            placeholder="Cari kode tagihan, NIM, atau nama"
            value={grid.search}
            onChange={grid.setSearch}
          />
          <TextField
            select
            label="Status"
            value={status}
            onChange={(event) => setStatus(event.target.value as InvoiceStatus | '')}
            sx={{ width: { xs: '100%', sm: 160 } }}
          >
            <MenuItem value="">Semua</MenuItem>
            {INVOICE_STATUS_OPTIONS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Semester"
            value={semester}
            onChange={(event) => setSemester(event.target.value)}
            sx={{ width: { xs: '100%', sm: 180 } }}
          >
            <MenuItem value="">Semua</MenuItem>
            {filterOptions.semesters.map((item) => (
              <MenuItem key={item} value={item}>
                {item}
              </MenuItem>
            ))}
          </TextField>
          <AppDatePicker label="Jatuh tempo dari" value={dueFrom} onChange={setDueFrom} />
          <AppDatePicker label="Jatuh tempo sampai" value={dueTo} onChange={setDueTo} />
        </Box>
        <Box sx={{ flex: 1, minHeight: 0, height: '100%' }}>
          <AppDataGrid
            columns={columns}
            fillWidth
            rowHeight={52}
            getRowId={(row: InvoiceRecord) => row.id}
            {...grid.gridProps}
          />
        </Box>
      </Card>

      <AppConfirmDialog
        open={Boolean(target)}
        title={dialogText.title}
        message={`${dialogText.title}: ${target?.invoice_code ?? ''} (${target?.student.name ?? ''}). ${dialogText.effect}`}
        confirmText={dialogText.confirm}
        confirmColor={nextStatus === 'paid' ? 'success' : 'primary'}
        onConfirm={handleConfirm}
        onClose={() => setTarget(null)}
      />

      <AppActionConfirmDialog
        open={Boolean(deleteTarget)}
        title={DELETE_INVOICE_TEXT.title}
        message={DELETE_INVOICE_TEXT.effect}
        summary={
          deleteTarget
            ? [
                { label: 'Kode tagihan', value: deleteTarget.invoice_code, emphasize: true },
                {
                  label: 'Mahasiswa',
                  value: `${deleteTarget.student.name} (${deleteTarget.student.nim})`,
                },
                { label: 'Nominal', value: formatRupiah(deleteTarget.amount) },
                { label: 'Status', value: INVOICE_STATUS_LABELS[deleteTarget.status] },
              ]
            : null
        }
        confirmText={DELETE_INVOICE_TEXT.confirm}
        confirmColor="error"
        notesLabel={DELETE_INVOICE_TEXT.notesLabel}
        notesPlaceholder={DELETE_INVOICE_TEXT.notesPlaceholder}
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteTarget(null)}
      />

      <AppConfirmDialog
        open={Boolean(restoreTarget)}
        title={RESTORE_INVOICE_TEXT.title}
        message={`${RESTORE_INVOICE_TEXT.title}: ${restoreTarget?.invoice_code ?? ''} (${restoreTarget?.student.name ?? ''}, status terakhir: ${restoreTarget ? INVOICE_STATUS_LABELS[restoreTarget.status] : ''}). ${RESTORE_INVOICE_TEXT.effect}`}
        confirmText={RESTORE_INVOICE_TEXT.confirm}
        confirmColor="success"
        onConfirm={handleRestoreConfirm}
        onClose={() => setRestoreTarget(null)}
      />
    </>
  );
};
