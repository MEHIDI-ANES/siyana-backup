import React, { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import TableChartIcon from '@mui/icons-material/TableChart';
import { GridColDef } from '@mui/x-data-grid';
import { format } from 'date-fns';
import * as XLSX from 'xlsx';

import DataTable from './DataTable';
import { ChartPoint } from './LiveChart';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  deviceName: string;
  data: ChartPoint[];
}

const columns: GridColDef[] = [
  {
    field: 'timestamp',
    headerName: 'Timestamp',
    width: 175,
    type: 'number',
    valueFormatter: ({ value }) => {
      try { return format(value as number, 'yyyy-MM-dd HH:mm:ss'); } catch { return ''; }
    },
  },
  {
    field: 'temperature',
    headerName: 'Temperature (°C)',
    width: 155,
    type: 'number',
    valueFormatter: ({ value }) => `${(value as number).toFixed(1)} °C`,
  },
  {
    field: 'rpm',
    headerName: 'RPM',
    width: 100,
    type: 'number',
    valueFormatter: ({ value }) => `${(value as number).toFixed(0)}`,
  },
  {
    field: 'status',
    headerName: 'Status',
    width: 120,
  },
];

function slugName(name: string) {
  return name.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_-]/g, '');
}

function download(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export default function ExportModal({ open, onClose, deviceName, data }: ExportModalProps) {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo,   setDateTo]   = useState('');

  const filtered = useMemo(() => {
    let result = data.map((p, i) => ({ ...p, id: i }));
    if (dateFrom) {
      const from = new Date(dateFrom).getTime();
      result = result.filter((r) => r.timestamp >= from);
    }
    if (dateTo) {
      const to = new Date(`${dateTo}T23:59:59`).getTime();
      result = result.filter((r) => r.timestamp <= to);
    }
    return result;
  }, [data, dateFrom, dateTo]);

  const toExportRows = () =>
    filtered.filter((r) => !r.isMissing).map((r) => ({
      Timestamp:          format(r.timestamp, 'yyyy-MM-dd HH:mm:ss'),
      'Temperature (°C)': r.temperature != null ? parseFloat(r.temperature.toFixed(1)) : null,
      RPM:                r.rpm != null ? parseInt(r.rpm.toFixed(0), 10) : null,
      Status:             r.status ?? '',
    }));

  const exportCsv = () => {
    const header = 'Timestamp,Temperature (°C),RPM,Status';
    const rows   = filtered.filter((r) => !r.isMissing).map(
      (r) =>
        `"${format(r.timestamp, 'yyyy-MM-dd HH:mm:ss')}",${r.temperature?.toFixed(1) ?? ''},${r.rpm?.toFixed(0) ?? ''},"${r.status ?? ''}"`
    );
    download([header, ...rows].join('\n'), `${slugName(deviceName)}_${Date.now()}.csv`, 'text/csv');
  };

  const exportXlsx = () => {
    const ws = XLSX.utils.json_to_sheet(toExportRows());
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'IoT Data');
    XLSX.writeFile(wb, `${slugName(deviceName)}_${Date.now()}.xlsx`);
  };

  const exportJson = () => {
    download(
      JSON.stringify(toExportRows(), null, 2),
      `${slugName(deviceName)}_${Date.now()}.json`,
      'application/json'
    );
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <TableChartIcon color="primary" />
          <Box flex={1}>
            <Typography variant="h6" fontWeight={600} lineHeight={1.2}>
              Export Data
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {deviceName}
            </Typography>
          </Box>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Stack>
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ pt: 2 }}>
        {/* Filters + export buttons */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          alignItems={{ sm: 'center' }}
          flexWrap="wrap"
          mb={2}
        >
          <TextField
            label="From date"
            type="date"
            size="small"
            InputLabelProps={{ shrink: true }}
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            sx={{ width: 160 }}
          />
          <TextField
            label="To date"
            type="date"
            size="small"
            InputLabelProps={{ shrink: true }}
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            sx={{ width: 160 }}
          />

          <Box flex={1} />

          <Tooltip title="Export as CSV">
            <Button
              variant="outlined"
              size="small"
              startIcon={<FileDownloadIcon />}
              onClick={exportCsv}
              disabled={!filtered.length}
              sx={{ minWidth: 80 }}
            >
              CSV
            </Button>
          </Tooltip>

          <Tooltip title="Export as Excel workbook">
            <Button
              variant="outlined"
              size="small"
              color="success"
              startIcon={<FileDownloadIcon />}
              onClick={exportXlsx}
              disabled={!filtered.length}
              sx={{ minWidth: 90 }}
            >
              Excel
            </Button>
          </Tooltip>

          <Tooltip title="Export as JSON">
            <Button
              variant="outlined"
              size="small"
              color="info"
              startIcon={<FileDownloadIcon />}
              onClick={exportJson}
              disabled={!filtered.length}
              sx={{ minWidth: 80 }}
            >
              JSON
            </Button>
          </Tooltip>
        </Stack>

        <DataTable rows={filtered} columns={columns} height={420} pageSize={50} />
      </DialogContent>
    </Dialog>
  );
}
