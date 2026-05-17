import { useContext, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography
} from '@mui/material';
import SearchTwoToneIcon from '@mui/icons-material/SearchTwoTone';
import { useTranslation } from 'react-i18next';
import { createColumnHelper } from '@tanstack/react-table';
import { subDays, subHours, subMonths } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from '../../../store';
import { TitleContext } from '../../../contexts/TitleContext';
import { CustomSnackBarContext } from '../../../contexts/CustomSnackBarContext';
import { CompanySettingsContext } from '../../../contexts/CompanySettingsContext';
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

type PeriodUnit = 'hours' | 'days' | 'months';

const columnHelper = createColumnHelper<MaintenanceHistoryRecord>();

export default function MaintenanceHistory() {
  const { t }: { t: any } = useTranslation();
  const { setTitle } = useContext(TitleContext);
  const { showSnackBar } = useContext(CustomSnackBarContext);
  const { getFormattedDate } = useContext(CompanySettingsContext);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { locationsMini } = useSelector((state) => state.locations);
  const { assetsMini } = useSelector((state) => state.assets);
  const { records, loadingGet, searched } = useSelector(
    (state) => state.maintenanceHistory
  );

  const [locationId, setLocationId] = useState<number | ''>('');
  const [assetId, setAssetId] = useState<number | ''>('');
  const [period, setPeriod] = useState<number | ''>('');
  const [unit, setUnit] = useState<PeriodUnit>('days');
  const [maintenanceType, setMaintenanceType] = useState<string>('');
  const [partId, setPartId] = useState<number | ''>('');
  const [cause, setCause] = useState<string>('');

  const [parts, setParts] = useState<PartMiniDTO[]>([]);
  const [causes, setCauses] = useState<string[]>([]);

  useEffect(() => {
    setTitle(t('maintenance_history'));
    dispatch(getLocationsMini());
  }, []);

  useEffect(() => {
    if (locationId !== '') {
      setAssetId('');
      setParts([]);
      setCauses([]);
      setPartId('');
      setCause('');
      dispatch(getAssetsMini(locationId as number));
    }
  }, [locationId]);

  useEffect(() => {
    if (assetId !== '') {
      setParts([]);
      setCauses([]);
      setPartId('');
      setCause('');
      api
        .get<PartMiniDTO[]>(`parts?asset_id=${assetId}`)
        .then((p) => setParts(p))
        .catch((err) =>
          showSnackBar(getErrorMessage(err, t('unexpected_error')), 'error')
        );
      api
        .get<string[]>(`work-orders/causes?asset_id=${assetId}`)
        .then((c) => setCauses(c))
        .catch(() => {});
    } else {
      setParts([]);
      setCauses([]);
    }
  }, [assetId]);

  const handleSearch = () => {
    const filters: Record<string, any> = {};
    if (locationId !== '') filters.location_id = locationId;
    if (assetId !== '') filters.asset_id = assetId;
    if (maintenanceType) filters.type = maintenanceType;
    if (partId !== '') filters.part_id = partId;
    if (cause) filters.cause = cause;
    if (period !== '') {
      const now = new Date();
      let dateFrom: Date;
      if (unit === 'hours') dateFrom = subHours(now, period as number);
      else if (unit === 'days') dateFrom = subDays(now, period as number);
      else dateFrom = subMonths(now, period as number);
      filters.date_from = dateFrom.toISOString();
      filters.date_to = now.toISOString();
    }
    dispatch(getMaintenanceHistory(filters));
  };

  const columns: CustomDatagridColumn2<MaintenanceHistoryRecord>[] = [
    columnHelper.accessor('startedAt', {
      header: t('start_date'),
      cell: (info) =>
        info.getValue() ? getFormattedDate(info.getValue()) : '-'
    }),
    columnHelper.accessor('completedOn', {
      header: t('completed_on'),
      cell: (info) =>
        info.getValue() ? getFormattedDate(info.getValue()) : '-'
    }),
    columnHelper.accessor((row) => row.location?.name, {
      id: 'location',
      header: t('location'),
      cell: (info) => info.getValue() ?? '-'
    }),
    columnHelper.accessor((row) => row.asset?.name, {
      id: 'asset',
      header: t('asset'),
      cell: (info) => info.getValue() ?? '-'
    }),
    columnHelper.accessor('type', {
      header: t('type'),
      cell: (info) => (
        <Chip
          label={t(info.getValue())}
          color={info.getValue() === 'corrective' ? 'error' : 'success'}
          size="small"
        />
      )
    }),
    columnHelper.accessor((row) => row.part?.name, {
      id: 'part',
      header: t('part'),
      cell: (info) => info.getValue() ?? '-'
    }),
    columnHelper.accessor('cause', {
      header: t('cause'),
      cell: (info) => info.getValue() ?? '-'
    })
  ];

  return (
    <Box p={3}>
      <Card sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={2} alignItems="flex-end">
          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth>
              <InputLabel>{t('location')}</InputLabel>
              <Select
                value={locationId}
                onChange={(e) => setLocationId(e.target.value as number | '')}
                label={t('location')}
              >
                {locationsMini.map((loc) => (
                  <MenuItem key={loc.id} value={loc.id}>
                    {loc.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth disabled={locationId === ''}>
              <InputLabel>
                {locationId === ''
                  ? t('select_location_first')
                  : t('asset')}
              </InputLabel>
              <Select
                value={assetId}
                onChange={(e) => setAssetId(e.target.value as number | '')}
                label={
                  locationId === '' ? t('select_location_first') : t('asset')
                }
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

          <Grid item xs={12} sm={6} md={4}>
            <Grid container spacing={1}>
              <Grid item xs={6}>
                <TextField
                  fullWidth
                  type="number"
                  label={t('period')}
                  value={period}
                  onChange={(e) =>
                    setPeriod(e.target.value === '' ? '' : Number(e.target.value))
                  }
                  inputProps={{ min: 1 }}
                />
              </Grid>
              <Grid item xs={6}>
                <FormControl fullWidth>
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

          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth>
              <InputLabel>{t('maintenance_type')}</InputLabel>
              <Select
                value={maintenanceType}
                onChange={(e) => setMaintenanceType(e.target.value)}
                label={t('maintenance_type')}
              >
                <MenuItem value="">{t('all')}</MenuItem>
                <MenuItem value="corrective">{t('corrective')}</MenuItem>
                <MenuItem value="preventive">{t('preventive')}</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth disabled={assetId === ''}>
              <InputLabel>
                {assetId === '' ? t('select_equipment_first') : t('part')}
              </InputLabel>
              <Select
                value={partId}
                onChange={(e) => setPartId(e.target.value as number | '')}
                label={assetId === '' ? t('select_equipment_first') : t('part')}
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

          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth disabled={assetId === ''}>
              <InputLabel>
                {assetId === '' ? t('select_equipment_first') : t('cause')}
              </InputLabel>
              <Select
                value={cause}
                onChange={(e) => setCause(e.target.value)}
                label={assetId === '' ? t('select_equipment_first') : t('cause')}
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

      {searched && (
        <Card>
          <Box px={3} pt={2} pb={1}>
            <Typography variant="subtitle1">
              {t('results_found', { count: records.length })}
            </Typography>
          </Box>
          {records.length > 0 ? (
            <CustomDatagrid2
              columns={columns}
              data={records}
              loading={loadingGet}
              onRowClick={(row) => navigate(`/app/work-orders/${row.id}`)}
            />
          ) : (
            !loadingGet && (
              <Box display="flex" justifyContent="center" py={6}>
                <Typography color="text.secondary">
                  {t('no_maintenance_history')}
                </Typography>
              </Box>
            )
          )}
        </Card>
      )}
    </Box>
  );
}
