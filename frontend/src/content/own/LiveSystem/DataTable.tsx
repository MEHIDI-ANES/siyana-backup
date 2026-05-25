import React, { useMemo, useState } from 'react';
import { Box, InputAdornment, TextField, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { DataGrid, GridColDef } from '@mui/x-data-grid';

interface DataTableProps {
  rows: Record<string, any>[];
  columns: GridColDef[];
  height?: number;
  pageSize?: number;
}

export default function DataTable({ rows, columns, height = 400, pageSize = 50 }: DataTableProps) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter((row) =>
      Object.values(row).some((v) => String(v).toLowerCase().includes(q))
    );
  }, [rows, search]);

  return (
    <Box>
      <Box display="flex" alignItems="center" justifyContent="space-between" mb={1.5}>
        <TextField
          size="small"
          placeholder="Search records…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ width: 280 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
              </InputAdornment>
            ),
          }}
        />
        <Typography variant="caption" color="text.secondary">
          {filtered.length.toLocaleString()} record{filtered.length !== 1 ? 's' : ''}
        </Typography>
      </Box>

      <Box sx={{ height }}>
        <DataGrid
          rows={filtered}
          columns={columns}
          pageSize={pageSize}
          rowsPerPageOptions={[25, 50, 100]}
          density="compact"
          disableSelectionOnClick
          getRowClassName={(params) =>
            params.indexRelativeToCurrentPage % 2 === 0 ? 'row-even' : 'row-odd'
          }
          sx={{
            border: '1px solid #e8e8e8',
            borderRadius: 2,
            fontSize: 13,
            '& .MuiDataGrid-columnHeaders': {
              backgroundColor: '#f5f5f5',
              borderBottom: '2px solid #e0e0e0',
            },
            '& .MuiDataGrid-columnHeaderTitle': {
              fontWeight: 600,
              fontSize: 12,
              color: '#444',
            },
            '& .MuiDataGrid-cell': {
              fontFamily: '"Roboto Mono", "Courier New", monospace',
              fontSize: 12,
              borderBottom: '1px solid #f5f5f5',
            },
            '& .row-even': { backgroundColor: '#fff' },
            '& .row-odd':  { backgroundColor: '#fafafa' },
            '& .MuiDataGrid-row:hover': { backgroundColor: '#fff3e0 !important' },
            '& .MuiDataGrid-footerContainer': {
              borderTop: '1px solid #e8e8e8',
              backgroundColor: '#fafafa',
            },
          }}
        />
      </Box>
    </Box>
  );
}
