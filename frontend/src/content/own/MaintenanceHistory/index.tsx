import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  Card,
  Checkbox,
  Chip,
  CircularProgress,
  ClickAwayListener,
  Divider,
  FormControl,
  FormControlLabel,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Popper,
  Select,
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import SearchTwoToneIcon from '@mui/icons-material/SearchTwoTone';
import ViewColumnIcon from '@mui/icons-material/ViewColumn';
import { useTranslation } from 'react-i18next';
import { createColumnHelper } from '@tanstack/react-table';
import { subDays, subHours, subMonths, format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from '../../../store';
import { TitleContext } from '../../../contexts/TitleContext';
import { CustomSnackBarContext } from '../../../contexts/CustomSnackBarContext';
import { getLocationsMini } from '../../../slices/location';
import { getAssetsMini } from '../../../slices/asset';
import {
  getMaintenanceHistory,
  MaintenanceHistoryRecord
} from '../../../slices/maintenanceHistory';
import api, { getErrorMessage } from '../../../utils/api';
import { PartMiniDTO } from '../../../models/owns/part';
import CustomDatagrid2, {
  CustomDatagridColumn2
} from '../components/CustomDatagrid2';
import { VisibilityState } from '@tanstack/react-table';

type PeriodUnit = 'hours' | 'days' | 'months';

const COLUMN_VISIBILITY_KEY = 'historique_columns_visibility';

const columnHelper = createColumnHelper<MaintenanceHistoryRecord>();

const formatTime = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '—';
  try {
    return format(new Date(dateStr), 'HH:mm');
  } catch {
    return '—';
  }
};

const formatDateOnly = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '—';
  try {
    return format(new Date(dateStr), 'dd/MM/yyyy');
  } catch {
    return '—';
  }
};

const calcDowntime = (
  startedAt: string | null | undefined,
  completedOn: string | null | undefined
): string => {
  if (!startedAt || !completedOn) return '—';
  try {
    const diff =
      (new Date(completedOn).getTime() - new Date(startedAt).getTime()) /
      3600000;
    return diff >= 0 ? diff.toFixed(2) : '—';
  } catch {
    return '—';
  }
};

const getDowntime = (row: MaintenanceHistoryRecord): string => {
  if (row.downtime != null && row.downtime > 0) {
    return (row.downtime / 3600).toFixed(2);
  }
  return calcDowntime(row.startedAt, row.completedOn);
};

const getTypeColor = (
  type: string | undefined
): 'error' | 'success' | 'warning' => {
  if (!type) return 'warning';
  if (type === 'corrective' || type === 'CORRECTIVE') return 'error';
  return 'success';
};

const getTypeLabel = (
  record: MaintenanceHistoryRecord,
  t: (k: string) => string
): string => {
  if (record.maintenanceType === 'CORRECTIVE') return t('corrective_type');
  if (record.maintenanceType === 'PREVENTIVE_SYSTEMATIC')
    return t('preventive_systematic');
  if (record.maintenanceType === 'PREVENTIVE_CONDITIONAL')
    return t('preventive_conditional');
  if (record.type === 'preventive') return t('preventive');
  return t('corrective_type');
};

function loadColumnVisibility(): VisibilityState {
  try {
    const stored = localStorage.getItem(COLUMN_VISIBILITY_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}
  return {};
}

function saveColumnVisibility(state: VisibilityState) {
  try {
    localStorage.setItem(COLUMN_VISIBILITY_KEY, JSON.stringify(state));
  } catch {}
}

export default function MaintenanceHistory() {
  const { t }: { t: any } = useTranslation();
  const { setTitle } = useContext(TitleContext);
  const { showSnackBar } = useContext(CustomSnackBarContext);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { locationsMini } = useSelector((state) => state.locations);
  const { assetsMini } = useSelector((state) => state.assets);
  const { records, loadingGet, searched } = useSelector(
    (state) => state.maintenanceHistory
  );

  // Filters state
  const [locationId, setLocationId] = useState<number | ''>('');
  const [assetId, setAssetId] = useState<number | ''>('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [period, setPeriod] = useState<number | ''>('');
  const [unit, setUnit] = useState<PeriodUnit>('days');
  const [maintenanceType, setMaintenanceType] = useState<string>('');
  const [partId, setPartId] = useState<number | ''>('');
  const [cause, setCause] = useState<string>('');

  const [parts, setParts] = useState<PartMiniDTO[]>([]);
  const [causes, setCauses] = useState<string[]>([]);
  const [loadingParts, setLoadingParts] = useState(false);

  // Column visibility
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(
    loadColumnVisibility
  );
  const [columnsMenuOpen, setColumnsMenuOpen] = useState(false);
  const columnsButtonRef = useRef<HTMLButtonElement>(null);

  const handleColumnVisibilityChange = (updater: any) => {
    const next =
      typeof updater === 'function' ? updater(columnVisibility) : updater;
    setColumnVisibility(next);
    saveColumnVisibility(next);
  };

  // Load all locations and all parts on mount
  useEffect(() => {
    setTitle(t('maintenance_history'));
    dispatch(getLocationsMini());
    loadAllParts();
  }, []);

  const loadAllParts = () => {
    setLoadingParts(true);
    api
      .get<PartMiniDTO[]>('parts/mini')
      .then((p) => {
        console.log('[MaintenanceHistory] All parts loaded:', p.length);
        setParts(p);
      })
      .catch((err) => {
        console.error('[MaintenanceHistory] Failed to load parts/mini:', err);
        showSnackBar(getErrorMessage(err, t('unexpected_error')), 'error');
      })
      .finally(() => setLoadingParts(false));
  };

  // When location changes: reset asset, reload assets
  useEffect(() => {
    setAssetId('');
    setPartId('');
    setCause('');
    setCauses([]);
    if (locationId !== '') {
      console.log('[MaintenanceHistory] Loading assets for locationId:', locationId);
      dispatch(getAssetsMini(locationId as number));
    } else {
      dispatch(getAssetsMini());
    }
  }, [locationId]);

  // When asset changes: reload filtered parts + causes (or all parts if no asset)
  useEffect(() => {
    setPartId('');
    setCause('');
    setCauses([]);

    if (assetId !== '') {
      console.log('[MaintenanceHistory] Loading parts & causes for assetId:', assetId);

      setLoadingParts(true);
      api
        .get<PartMiniDTO[]>(`parts?asset_id=${assetId}`)
        .then((p) => {
          console.log('[MaintenanceHistory] Parts for asset loaded:', p.length);
          // If no parts found by work-order join, fall back to all parts
          if (p.length === 0) {
            return api.get<PartMiniDTO[]>('parts/mini').then((all) => {
              console.log('[MaintenanceHistory] Falling back to all parts:', all.length);
              setParts(all);
            });
          }
          setParts(p);
        })
        .catch((err) => {
          console.error('[MaintenanceHistory] Failed to load parts for asset:', err);
          showSnackBar(getErrorMessage(err, t('unexpected_error')), 'error');
        })
        .finally(() => setLoadingParts(false));

      api
        .get<string[]>(`work-orders/causes?asset_id=${assetId}`)
        .then((c) => {
          console.log('[MaintenanceHistory] Causes loaded:', c.length);
          setCauses(c);
        })
        .catch((err) => {
          console.error('[MaintenanceHistory] Failed to load causes:', err);
        });
    } else {
      // No asset selected — reload all parts
      loadAllParts();
    }
  }, [assetId]);

  // Search always fires regardless of filter state
  const handleSearch = () => {
    const filters: Record<string, any> = {};
    if (locationId !== '') filters.location_id = locationId;
    if (assetId !== '') filters.asset_id = assetId;
    if (maintenanceType) filters.type = maintenanceType;
    if (partId !== '') filters.part_id = partId;
    if (cause) filters.cause = cause;

    // Dates take priority over period
    if (dateFrom || dateTo) {
      if (dateFrom) filters.date_from = new Date(dateFrom).toISOString();
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        filters.date_to = end.toISOString();
      }
    } else if (period !== '') {
      const now = new Date();
      let from: Date;
      if (unit === 'hours') from = subHours(now, period as number);
      else if (unit === 'days') from = subDays(now, period as number);
      else from = subMonths(now, period as number);
      filters.date_from = from.toISOString();
      filters.date_to = now.toISOString();
    }

    console.log('[MaintenanceHistory] Searching with filters:', filters);
    dispatch(getMaintenanceHistory(filters));
  };

  const ALL_COLUMNS: { id: string; label: string }[] = useMemo(() => [
    { id: 'woNumber', label: t('wo_number') },
    { id: 'stopDate', label: t('stop_date') },
    { id: 'equipmentCode', label: t('equipment_code') },
    { id: 'location', label: t('location') },
    { id: 'stopTime', label: t('stop_time') },
    { id: 'resumeTime', label: t('resume_time') },
    { id: 'downtimeH', label: t('downtime_h') },
    { id: 'type', label: t('maintenance_type') },
    { id: 'description', label: t('failure_description') },
    { id: 'cause', label: t('identified_cause') },
    { id: 'actionsTaken', label: t('actions_taken_col') },
    { id: 'replacedParts', label: t('replaced_parts') },
    { id: 'qty', label: t('qty') },
    { id: 'technician', label: t('responsible_technician') },
    { id: 'feedback', label: t('feedback') }
  ], [t]);

  const columns: CustomDatagridColumn2<MaintenanceHistoryRecord>[] = useMemo(() => [
    columnHelper.accessor((row) => row.customId ?? String(row.id), {
      id: 'woNumber',
      header: t('wo_number'),
      cell: (info) => info.getValue() ?? '—',
      size: 100
    }),
    columnHelper.accessor('startedAt', {
      id: 'stopDate',
      header: t('stop_date'),
      cell: (info) => formatDateOnly(info.getValue()),
      size: 110
    }),
    columnHelper.accessor((row) => row.asset?.customId ?? row.asset?.name, {
      id: 'equipmentCode',
      header: t('equipment_code'),
      cell: (info) => info.getValue() ?? '—',
      size: 160
    }),
    columnHelper.accessor((row) => row.location?.name, {
      id: 'location',
      header: t('location'),
      cell: (info) => info.getValue() ?? '—',
      size: 140
    }),
    columnHelper.accessor('startedAt', {
      id: 'stopTime',
      header: t('stop_time'),
      cell: (info) => formatTime(info.getValue()),
      size: 90
    }),
    columnHelper.accessor('completedOn', {
      id: 'resumeTime',
      header: t('resume_time'),
      cell: (info) => formatTime(info.getValue()),
      size: 90
    }),
    columnHelper.accessor(
      (row) => getDowntime(row),
      {
        id: 'downtimeH',
        header: t('downtime_h'),
        cell: (info) => info.getValue(),
        size: 110
      }
    ),
    columnHelper.accessor('type', {
      id: 'type',
      header: t('maintenance_type'),
      cell: (info) => {
        const row = info.row.original;
        const label = getTypeLabel(row, t);
        const color = getTypeColor(row.maintenanceType ?? row.type);
        return (
          <Chip
            label={label}
            color={color}
            size="small"
            sx={{ fontWeight: 500 }}
          />
        );
      },
      size: 180
    }),
    columnHelper.accessor('description', {
      id: 'description',
      header: t('failure_description'),
      cell: (info) => (
        <Tooltip title={info.getValue() ?? ''} placement="top">
          <Box
            sx={{
              maxWidth: 200,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {info.getValue() ?? '—'}
          </Box>
        </Tooltip>
      ),
      size: 200
    }),
    columnHelper.accessor('cause', {
      id: 'cause',
      header: t('identified_cause'),
      cell: (info) => info.getValue() ?? '—',
      size: 140
    }),
    columnHelper.accessor('actionsTaken', {
      id: 'actionsTaken',
      header: t('actions_taken_col'),
      cell: (info) => (
        <Tooltip title={info.getValue() ?? ''} placement="top">
          <Box
            sx={{
              maxWidth: 200,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {info.getValue() ?? '—'}
          </Box>
        </Tooltip>
      ),
      size: 200
    }),
    columnHelper.accessor(
      (row) =>
        row.parts?.length
          ? row.parts.map((p) => p.part?.name ?? '').join(', ')
          : '—',
      {
        id: 'replacedParts',
        header: t('replaced_parts'),
        cell: (info) => (
          <Tooltip title={info.getValue()} placement="top">
            <Box
              sx={{
                maxWidth: 180,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {info.getValue()}
            </Box>
          </Tooltip>
        ),
        size: 180
      }
    ),
    columnHelper.accessor(
      (row) =>
        row.parts?.length ? row.parts.map((p) => p.quantity).join(', ') : '—',
      {
        id: 'qty',
        header: t('qty'),
        cell: (info) => info.getValue(),
        size: 70
      }
    ),
    columnHelper.accessor(
      (row) =>
        row.primaryUser
          ? `${row.primaryUser.firstName} ${row.primaryUser.lastName}`
          : '—',
      {
        id: 'technician',
        header: t('responsible_technician'),
        cell: (info) => info.getValue(),
        size: 160
      }
    ),
    columnHelper.accessor('feedback', {
      id: 'feedback',
      header: t('feedback'),
      cell: (info) => (
        <Tooltip title={info.getValue() ?? ''} placement="top">
          <Box
            sx={{
              maxWidth: 180,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {info.getValue() ?? '—'}
          </Box>
        </Tooltip>
      ),
      size: 160
    })
  ], [t]);

  return (
    <Box p={3}>
      {/* Filter card */}
      <Card sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={2} alignItems="flex-end">

          {/* Row 1: Zone + Équipement */}
          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth>
              <InputLabel>{t('location')}</InputLabel>
              <Select
                value={locationId}
                onChange={(e) => setLocationId(e.target.value as number | '')}
                label={t('location')}
              >
                <MenuItem value="">{t('all')}</MenuItem>
                {locationsMini.map((loc) => (
                  <MenuItem key={loc.id} value={loc.id}>
                    {loc.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth>
              <InputLabel>{t('asset')}</InputLabel>
              <Select
                value={assetId}
                onChange={(e) => setAssetId(e.target.value as number | '')}
                label={t('asset')}
              >
                <MenuItem value="">{t('all_equipment')}</MenuItem>
                {assetsMini.map((a) => (
                  <MenuItem key={a.id} value={a.id}>
                    {a.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={4} />

          {/* Row 2: Date début + Date fin */}
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              fullWidth
              type="date"
              label={t('date_from_label')}
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <TextField
              fullWidth
              type="date"
              label={t('date_to_label')}
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid item xs={12} sm={6} md={4} />

          {/* Row 3: Période + Unité */}
          <Grid item xs={12} sm={6} md={4}>
            <Grid container spacing={1}>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  type="number"
                  label={t('period')}
                  value={period}
                  onChange={(e) =>
                    setPeriod(
                      e.target.value === '' ? '' : Number(e.target.value)
                    )
                  }
                  inputProps={{ min: 1 }}
                  disabled={!!(dateFrom || dateTo)}
                />
              </Grid>
              <Grid item xs={6}>
                <FormControl fullWidth disabled={!!(dateFrom || dateTo)}>
                  <InputLabel>{t('unit')}</InputLabel>
                  <Select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as PeriodUnit)}
                    label={t('unit')}
                  >
                    <MenuItem value="hours">{t('hours')}</MenuItem>
                    <MenuItem value="days">{t('days')}</MenuItem>
                    <MenuItem value="months">{t('months')}</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </Grid>

          <Grid item xs={12} sm={6} md={8} />

          {/* Row 4: Type + Pièces + Cause */}
          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth>
              <InputLabel>{t('maintenance_type')}</InputLabel>
              <Select
                value={maintenanceType}
                onChange={(e) => setMaintenanceType(e.target.value)}
                label={t('maintenance_type')}
              >
                <MenuItem value="">{t('all_types')}</MenuItem>
                <MenuItem value="corrective">{t('corrective_type')}</MenuItem>
                <MenuItem value="preventive">{t('preventive')}</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          {/* Parts: always enabled — loads all parts or filtered by asset */}
          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth>
              <InputLabel>{t('part')}</InputLabel>
              <Select
                value={partId}
                onChange={(e) => setPartId(e.target.value as number | '')}
                label={t('part')}
                endAdornment={
                  loadingParts ? (
                    <CircularProgress size={16} sx={{ mr: 2 }} />
                  ) : null
                }
              >
                <MenuItem value="">{t('all_parts')}</MenuItem>
                {parts.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Cause: shown, only has options once an asset is chosen */}
          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth disabled={causes.length === 0}>
              <InputLabel>{t('cause')}</InputLabel>
              <Select
                value={cause}
                onChange={(e) => setCause(e.target.value)}
                label={t('cause')}
              >
                <MenuItem value="">{t('all_causes')}</MenuItem>
                {causes.map((c) => (
                  <MenuItem key={c} value={c}>
                    {c}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Bouton Rechercher */}
          <Grid item xs={12} sm={6} md={4}>
            <Button
              fullWidth
              variant="contained"
              size="large"
              startIcon={
                loadingGet ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  <SearchTwoToneIcon />
                )
              }
              onClick={handleSearch}
              disabled={loadingGet}
            >
              {t('search')}
            </Button>
          </Grid>
        </Grid>
      </Card>

      {/* Results */}
      {searched && (
        <Card>
          <Box
            px={3}
            pt={2}
            pb={1}
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            flexWrap="wrap"
            gap={1}
          >
            <Typography variant="subtitle1">
              {t('results_found', { count: records.length })}
            </Typography>

            {/* Column visibility toggle */}
            <Box position="relative">
              <Button
                ref={columnsButtonRef}
                variant="outlined"
                size="small"
                startIcon={<ViewColumnIcon />}
                onClick={() => setColumnsMenuOpen((prev) => !prev)}
              >
                {t('toggle_columns')}
              </Button>

              <Popper
                open={columnsMenuOpen}
                anchorEl={columnsButtonRef.current}
                placement="bottom-end"
                style={{ zIndex: 1300 }}
              >
                <ClickAwayListener
                  onClickAway={() => setColumnsMenuOpen(false)}
                >
                  <Paper
                    elevation={4}
                    sx={{
                      p: 1.5,
                      maxHeight: 400,
                      overflowY: 'auto',
                      minWidth: 230
                    }}
                  >
                    <Typography
                      variant="subtitle2"
                      sx={{ px: 1, pb: 1, fontWeight: 600 }}
                    >
                      {t('toggle_columns')}
                    </Typography>
                    <Divider sx={{ mb: 1 }} />
                    {ALL_COLUMNS.map(({ id, label }) => (
                      <FormControlLabel
                        key={id}
                        control={
                          <Checkbox
                            size="small"
                            checked={columnVisibility[id] !== false}
                            onChange={() =>
                              handleColumnVisibilityChange(
                                (prev: VisibilityState) => ({
                                  ...prev,
                                  [id]: prev[id] === false
                                })
                              )
                            }
                          />
                        }
                        label={
                          <Typography variant="body2">{label}</Typography>
                        }
                        sx={{ display: 'flex', ml: 0, py: 0.25 }}
                      />
                    ))}
                  </Paper>
                </ClickAwayListener>
              </Popper>
            </Box>
          </Box>

          {records.length > 0 ? (
            <CustomDatagrid2
              columns={columns}
              data={records}
              loading={loadingGet}
              onRowClick={(row) => navigate(`/app/work-orders/${row.id}`)}
              totalRows={records.length}
              columnVisibility={columnVisibility}
              onColumnVisibilityChange={handleColumnVisibilityChange}
              hidePagination={false}
            />
          ) : (
            !loadingGet && (
              <Box display="flex" justifyContent="center" py={8}>
                <Typography color="text.secondary" variant="subtitle1">
                  {t('no_results_history')}
                </Typography>
              </Box>
            )
          )}
        </Card>
      )}
    </Box>
  );
}
