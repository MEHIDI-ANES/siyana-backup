import { Helmet } from 'react-helmet-async';
import {
  Box,
  Button,
  CircularProgress,
  debounce,
  Dialog,
  DialogContent,
  DialogTitle,
  Drawer,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
  Typography
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { IField } from '../type';
import WorkOrder from '../../../models/owns/workOrder';
import * as React from 'react';
import {
  ChangeEvent,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';
import { TitleContext } from '../../../contexts/TitleContext';
import CustomDatagrid2, {
  CustomDatagridColumn2
} from '../components/CustomDatagrid2';
import { createColumnHelper, SortingState } from '@tanstack/react-table';
import Form from '../components/form';
import UserAvatars from '../components/UserAvatars';
import * as Yup from 'yup';
import { isNumeric } from '../../../utils/validators';
import WorkOrderDetails from './Details/WorkOrderDetails';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { formatSelect, formatSelectMultiple } from '../../../utils/formatters';
import {
  addWorkOrder,
  deleteWorkOrder,
  editWorkOrder,
  getSingleWorkOrder,
  getWorkOrders
} from '../../../slices/workOrder';
import { CustomSnackBarContext } from '../../../contexts/CustomSnackBarContext';
import { useDispatch, useSelector } from '../../../store';
import { patchTasksOfWorkOrder } from '../../../slices/task';
import { CompanySettingsContext } from '../../../contexts/CompanySettingsContext';
import useAuth from '../../../hooks/useAuth';
import { getWOBaseValues } from '../../../utils/woBase';
import { PermissionEntity } from '../../../models/owns/role';
import PermissionErrorMessage from '../components/PermissionErrorMessage';
import ConfirmDialog from '../components/ConfirmDialog';
import {
  fireGa4Event,
  getImageAndFiles,
  handleFileUpload,
  onSearchQueryChange
} from '../../../utils/overall';
import { getSingleLocation } from '../../../slices/location';
import { getSingleAsset } from '../../../slices/asset';
import { dayDiff } from '../../../utils/dates';
import {
  FilterField,
  SearchCriteria,
  SortDirection
} from '../../../models/owns/page';
import WorkOrderCalendar from './Calendar';
import MoreVertTwoToneIcon from '@mui/icons-material/MoreVertTwoTone';
import FilterAltTwoToneIcon from '@mui/icons-material/FilterAltTwoTone';
import MoreFilters from './Filters/MoreFilters';
import EnumFilter from './Filters/EnumFilter';
import SignalCellularAltTwoToneIcon from '@mui/icons-material/SignalCellularAltTwoTone';
import CircleTwoToneIcon from '@mui/icons-material/CircleTwoTone';
import _ from 'lodash';
import SearchInput from '../components/SearchInput';
import { PlanFeature } from '../../../models/owns/subscriptionPlan';
import { getPreventiveMaintenanceUrl } from 'src/utils/urlPaths';
import { getErrorMessage } from '../../../utils/api';
import api from '../../../utils/api';
import SplitButton from '../components/SplitButton';
import useTableState from '../../../hooks/useTableState';
import { assetStatuses } from '../../../models/owns/asset';
import { useExport } from '../../../hooks/useExport';
import AddTwoToneIcon from '@mui/icons-material/AddTwoTone';
import FormatListBulletedOutlinedIcon from '@mui/icons-material/FormatListBulletedOutlined';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import ViewWeekOutlinedIcon from '@mui/icons-material/ViewWeekOutlined';
import SortOutlinedIcon from '@mui/icons-material/SortOutlined';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';

const fieldMapping: Record<string, string> = {
  customId: 'customId',
  status: 'status',
  title: 'title',
  priority: 'priority',
  description: 'description',
  primaryUser: 'primaryUser.firstName',
  assignedTo: 'assignedTo',
  location: 'location.name',
  asset: 'asset.name',
  daysSinceCreated: 'createdAt',
  files: 'files',
  completedOn: 'completedOn',
  updatedAt: 'updatedAt',
  createdAt: 'createdAt',
  dueDate: 'dueDate'
};

/* ── Status badge ─────────────────────────────────────────────── */
const STATUS_CONFIG: Record<string, { label: string; bg: string; color: string }> = {
  IN_PROGRESS: { label: 'In Progress', bg: '#f5ead6', color: '#b9803d' },
  OPEN:        { label: 'Open',        bg: '#e3eaf3', color: '#5b7ca8' },
  ON_HOLD:     { label: 'On Hold',     bg: '#ededeb', color: '#3d3d3d' },
  COMPLETE:    { label: 'Completed',   bg: '#e8efe2', color: '#4a7a4a' }
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, bg: '#ededeb', color: '#3d3d3d' };
  return (
    <Box sx={{
      display: 'inline-flex', alignItems: 'center', gap: '6px',
      px: '9px', py: '3px', borderRadius: '999px',
      background: cfg.bg, color: cfg.color,
      fontSize: 11.5, fontWeight: 500, letterSpacing: '0.01em',
      whiteSpace: 'nowrap'
    }}>
      <Box sx={{
        width: 6, height: 6, borderRadius: '50%',
        background: cfg.color, flexShrink: 0
      }} />
      {cfg.label}
    </Box>
  );
}

/* ── Priority dot ─────────────────────────────────────────────── */
const PRIORITY_CONFIG: Record<string, { label: string; color: string }> = {
  HIGH:   { label: 'High',   color: '#c25450' },
  MEDIUM: { label: 'Medium', color: '#b9803d' },
  LOW:    { label: 'Low',    color: '#4a7a4a' },
  NONE:   { label: 'None',   color: '#9c9c9c' }
};

function PriorityDot({ priority }: { priority: string }) {
  if (!priority) return null;
  const cfg = PRIORITY_CONFIG[priority] ?? { label: priority, color: '#9c9c9c' };
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 12.5, color: '#3d3d3d' }}>
      <Box sx={{ width: 8, height: 8, borderRadius: '50%', background: cfg.color, flexShrink: 0 }} />
      {cfg.label}
    </Box>
  );
}

type WeekBar = { d: string; count: number; isToday: boolean };

function formatDuration(hours: number): string {
  if (hours === 0) return '—';
  if (hours >= 24) return `${(hours / 24).toFixed(1)}d`;
  if (hours >= 1) return `${hours.toFixed(1)}h`;
  return `${(hours * 60).toFixed(0)}m`;
}

/* ── Stat strip gauge ─────────────────────────────────────────── */
function WOGauge({ value }: { value: number }) {
  const ticks = 40;
  const active = Math.round((value / 100) * ticks);
  const cx = 65, cy = 70, rOuter = 60, rInner = 45;
  const lines: React.ReactNode[] = [];
  for (let i = 0; i < ticks; i++) {
    const a = Math.PI + (i / (ticks - 1)) * Math.PI;
    const x1 = cx + rInner * Math.cos(a);
    const y1 = cy + rInner * Math.sin(a);
    const x2 = cx + rOuter * Math.cos(a);
    const y2 = cy + rOuter * Math.sin(a);
    lines.push(
      <line key={i} x1={x1} y1={y1} x2={x2} y2={y2}
        stroke={i < active ? '#1f1f1f' : '#cfcfcf'}
        strokeWidth={i < active ? 2 : 1.2} strokeLinecap="round" />
    );
  }
  return (
    <Box sx={{ position: 'relative', width: 130, height: 90 }}>
      <svg viewBox="0 0 130 80" style={{ width: '100%', height: '80px' }}>{lines}</svg>
      <Box sx={{
        position: 'absolute', bottom: 14, left: 0, right: 0, textAlign: 'center',
        fontSize: 20, fontWeight: 600, letterSpacing: '-0.02em', color: '#1f1f1f'
      }}>
        {value}%
      </Box>
      <Box sx={{
        position: 'absolute', bottom: 0, left: 0, right: 0, textAlign: 'center',
        fontSize: 11, color: '#5a5a5a'
      }}>
        Asset uptime
      </Box>
    </Box>
  );
}

/* ── Stat strip ───────────────────────────────────────────────── */
function WOStatStrip({
  assetUptime,
  mtbf,
  mttr,
  weekBars
}: {
  assetUptime: number;
  mtbf: number;
  mttr: number;
  weekBars: WeekBar[];
}) {
  const maxCount = Math.max(1, ...weekBars.map((b) => b.count));
  const bars =
    weekBars.length > 0
      ? weekBars.map((b) => ({
          d: b.d,
          h: Math.max(8, (b.count / maxCount) * 100),
          on: b.count > 0
        }))
      : [
          { d: 'Mon', h: 38, on: false }, { d: 'Tue', h: 64, on: false },
          { d: 'Wed', h: 78, on: true  }, { d: 'Thu', h: 52, on: false },
          { d: 'Fri', h: 90, on: true  }, { d: 'Sat', h: 22, on: false },
          { d: 'Sun', h: 34, on: false }
        ];
  return (
    <Box sx={{
      background: '#f6f7ed',
      borderRadius: '16px',
      p: '22px 28px',
      display: 'grid',
      gridTemplateColumns: '1.4fr 1fr 1fr 1fr',
      gap: '36px',
      alignItems: 'center',
      mb: 2
    }}>
      {/* Bar chart */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <Typography sx={{ fontSize: 13, color: '#3d3d3d', fontWeight: 500 }}>
          Work orders completed this week
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '10px', height: 56 }}>
          {bars.map((b, i) => (
            <Box key={i} sx={{
              flex: 1, borderRadius: '2px',
              background: b.on ? '#1f1f1f' : '#cfcfcf',
              height: `${b.h}%`, minWidth: 8
            }} />
          ))}
        </Box>
        <Box sx={{ display: 'flex', gap: '10px' }}>
          {bars.map(b => (
            <Typography key={b.d} sx={{ flex: 1, textAlign: 'center', fontSize: 11, color: '#7a7a7a' }}>
              {b.d}
            </Typography>
          ))}
        </Box>
      </Box>

      {/* Gauge */}
      <WOGauge value={assetUptime} />

      {/* Stat: MTBF */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        <Typography sx={{ fontSize: 24, fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1 }}>
          {formatDuration(mtbf)}
        </Typography>
        <Typography sx={{ fontSize: 12, color: '#5a5a5a', lineHeight: 1.4, mt: 0.5 }}>
          Mean Time Between<br />Failures (MTBF)
        </Typography>
      </Box>

      {/* Stat: MTTR */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        <Typography sx={{ fontSize: 24, fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1 }}>
          {formatDuration(mttr)}
        </Typography>
        <Typography sx={{ fontSize: 12, color: '#5a5a5a', lineHeight: 1.4, mt: 0.5 }}>
          Mean Time To<br />Repair (MTTR)
        </Typography>
      </Box>
    </Box>
  );
}

function WorkOrders() {
  const { t }: { t: any } = useTranslation();
  const [currentTab, setCurrentTab] = useState<string>('list');
  const { workOrders, loadingGet, singleWorkOrder } = useSelector(
    (state) => state.workOrders
  );
  const { exportEntity, loadingExport } = useExport();
  const [searchParams, setSearchParams] = useSearchParams();
  const locationParam = searchParams.get('location');
  const viewParam = searchParams.get('view');
  const assetParam = searchParams.get('asset');
  const dispatch = useDispatch();
  const {
    hasViewPermission,
    hasViewOtherPermission,
    hasCreatePermission,
    hasFeature,
    user
  } = useAuth();
  const uiConfiguration = user.uiConfiguration;
  const { uploadFiles, getWOFieldsAndShapes } = useContext(
    CompanySettingsContext
  );
  const { getFormattedDate, getUserNameById } = useContext(
    CompanySettingsContext
  );

  const handleTabsChange = (_event: ChangeEvent<{}>, value: string): void => {
    setCurrentTab(value);
  };
  const [openAddModal, setOpenAddModal] = useState<boolean>(false);
  const [openUpdateModal, setOpenUpdateModal] = useState<boolean>(false);
  const [openDrawer, setOpenDrawer] = useState<boolean>(false);
  const [openFilterDrawer, setOpenFilterDrawer] = useState<boolean>(false);
  const { setTitle } = useContext(TitleContext);
  const { workOrderId } = useParams();
  const { showSnackBar } = useContext(CustomSnackBarContext);
  const [currentWorkOrder, setCurrentWorkOrder] = useState<WorkOrder>();
  const [openDelete, setOpenDelete] = useState<boolean>(false);
  const { tasksByWorkOrder } = useSelector((state) => state.tasks);
  const { locations } = useSelector((state) => state.locations);
  const { assetInfos } = useSelector((state) => state.assets);
  const [initialDueDate, setInitialDueDate] = useState<Date>(null);
  const locationParamObject = locations.find(
    (location) => location.id === Number(locationParam)
  );
  const assetParamObject = assetInfos[assetParam]?.asset;
  const tasks = tasksByWorkOrder[currentWorkOrder?.id] ?? [];
  const [openDrawerFromUrl, setOpenDrawerFromUrl] = useState<boolean>(false);
  const [openDrawerForSingleWO, setOpenDrawerForSingleWO] =
    useState<boolean>(false);

  const initialCriteria: SearchCriteria = {
    filterFields: [
      {
        field: 'priority',
        operation: 'in',
        values: ['NONE', 'LOW', 'MEDIUM', 'HIGH'],
        value: '',
        enumName: 'PRIORITY'
      },
      {
        field: 'status',
        operation: 'in',
        values: ['OPEN', 'IN_PROGRESS', 'ON_HOLD'],
        value: '',
        enumName: 'STATUS'
      },
      {
        field: 'archived',
        operation: 'eq',
        value: false
      }
    ],
    pageSize: 10,
    pageNum: 0,
    direction: 'DESC'
  };
  const [criteria, setCriteria] = useState<SearchCriteria>({
    ...initialCriteria,
    sortField: 'updatedAt',
    direction: 'DESC'
  });

  const {
    sorting,
    setSorting,
    pagination,
    setPagination,
    columnOrder,
    setColumnOrder,
    columnSizing,
    setColumnSizing,
    columnVisibility,
    setColumnVisibility,
    pinnedColumns,
    setPinnedColumns
  } = useTableState({
    prefix: 'workOrder',
    initialSorting: [{ id: 'updatedAt', desc: true }],
    initialPagination: {
      pageSize: initialCriteria.pageSize,
      pageIndex: initialCriteria.pageNum
    },
    initialColumnVisibility: {
      customId: false,
      description: false,
      primaryUser: false,
      location: false,
      locationAddress: false,
      asset: false,
      daysSinceCreated: false,
      files: false,
      requestedBy: false,
      completedOn: false,
      updatedAt: false,
      createdAt: false
    },
    setCriteria,
    fieldMapping
  });

  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const openMenu = Boolean(anchorEl);
  const navigate = useNavigate();
  const handleOpenMenu = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };
  const handleCloseMenu = () => {
    setAnchorEl(null);
  };
  const handleDelete = (id: number) => {
    dispatch(deleteWorkOrder(id)).then(onDeleteSuccess).catch(onDeleteFailure);
    setOpenDelete(false);
  };
  const handleOpenUpdate = (id: number) => {
    if (currentWorkOrder.id !== id) {
      setCurrentWorkOrder(
        workOrders.content.find((workOrder) => workOrder.id === id)
      );
    }
    setOpenUpdateModal(true);
  };
  const handleOpenDelete = (id: number) => {
    if (currentWorkOrder.id !== id) {
      setCurrentWorkOrder(
        workOrders.content.find((workOrder) => workOrder.id === id)
      );
    }
    setOpenDelete(true);
    setOpenDrawer(false);
  };
  const handleOpenDrawer = (workOrder: WorkOrder) => {
    setCurrentWorkOrder(workOrder);
    window.history.replaceState(
      null,
      'WorkOrder details',
      `/app/work-orders/${workOrder.id}`
    );
    setOpenDrawer(true);
  };

  const handleOpenDetails = (id: number) => {
    const foundWorkOrder = workOrders.content.find(
      (workOrder) => workOrder.id === id
    );
    if (foundWorkOrder) {
      handleOpenDrawer(foundWorkOrder);
    } else {
      setOpenDrawerFromUrl(false);
      setOpenDrawerForSingleWO(true);
      dispatch(getSingleWorkOrder(id));
    }
  };
  const handleCloseDetails = () => {
    window.history.replaceState(null, 'WorkOrder', `/app/work-orders`);
    setOpenDrawer(false);
    setOpenDrawerForSingleWO(false);
  };
  const handleCloseFilterDrawer = () => setOpenFilterDrawer(false);
  useEffect(() => {
    setTitle(t('work_orders'));
  }, []);

  const onFilterChange = (newFilters: FilterField[]) => {
    const newCriteria = { ...criteria };
    newCriteria.filterFields = newFilters;
    setCriteria(newCriteria);
  };
  useEffect(() => {
    if (workOrderId && isNumeric(workOrderId)) {
      setOpenDrawerForSingleWO(true);
      dispatch(getSingleWorkOrder(Number(workOrderId)));
    }
  }, [workOrderId]);

  useEffect(() => {
    if (singleWorkOrder || workOrders.content.length) {
      const currentInContent = workOrders.content.find(
        (workOrder) => workOrder.id === currentWorkOrder?.id
      );
      const updatedWorkOrder = openDrawerForSingleWO
        ? singleWorkOrder ?? currentInContent
        : currentInContent;
      if (updatedWorkOrder) {
        if (openDrawerFromUrl) {
          setCurrentWorkOrder(updatedWorkOrder);
        } else {
          handleOpenDrawer(updatedWorkOrder);
          setOpenDrawerFromUrl(true);
        }
      }
    }
  }, [singleWorkOrder, workOrders.content]);

  useEffect(() => {
    if (locationParam || assetParam) {
      if (locationParam && isNumeric(locationParam)) {
        dispatch(getSingleLocation(Number(locationParam)));
      }
      if (assetParam && isNumeric(assetParam)) {
        dispatch(getSingleAsset(Number(assetParam)));
      }
    }
    if (viewParam === 'calendar') {
      setCurrentTab('calendar');
    }
  }, []);

  useEffect(() => {
    const newParam = searchParams.get('new');
    if (newParam === 'true') {
      setOpenAddModal(true);
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('new');
      setSearchParams(newParams);
    }
  }, [searchParams]);

  useEffect(() => {
    let shouldOpen1 = locationParam && locationParamObject;
    let shouldOpen2 = assetParam && assetParamObject;
    if (shouldOpen1 || shouldOpen2) {
      setOpenAddModal(true);
    }
  }, [locationParamObject, assetParamObject]);

  const formatValues = (values) => {
    const newValues = { ...values };
    newValues.assetStatus = newValues.assetStatus?.value ?? null;
    newValues.maintenanceType = newValues.maintenanceType?.value ?? null;
    newValues.primaryUser = formatSelect(newValues.primaryUser);
    newValues.location = formatSelect(newValues.location);
    newValues.team = formatSelect(newValues.team);
    newValues.asset = formatSelect(newValues.asset);
    newValues.assignedTo = formatSelectMultiple(newValues.assignedTo);
    newValues.customers = formatSelectMultiple(newValues.customers);
    newValues.priority = newValues.priority ? newValues.priority.value : 'NONE';
    newValues.requiredSignature = Array.isArray(newValues.requiredSignature)
      ? newValues?.requiredSignature.includes('on')
      : newValues.requiredSignature;
    return newValues;
  };
  const onCreationSuccess = () => {
    setOpenAddModal(false);
    showSnackBar(t('wo_create_success'), 'success');
  };
  const onCreationFailure = (err) =>
    showSnackBar(getErrorMessage(err, t('wo_create_failure')), 'error');
  const onEditSuccess = () => {
    setOpenUpdateModal(false);
    showSnackBar(t('changes_saved_success'), 'success');
  };
  const onEditFailure = (err) => showSnackBar(t('wo_update_failure'), 'error');
  const onDeleteSuccess = () => {
    showSnackBar(t('wo_delete_success'), 'success');
  };
  const onDeleteFailure = (err) =>
    showSnackBar(t('wo_delete_failure'), 'error');

  const onQueryChange = (event) => {
    onSearchQueryChange<WorkOrder>(event, criteria, setCriteria, [
      'title',
      'description',
      'feedback',
      'customId'
    ]);
  };
  const debouncedQueryChange = useMemo(() => debounce(onQueryChange, 1300), []);
  useEffect(() => {
    dispatch(getWorkOrders(criteria));
  }, [criteria]);

  const columnHelper = createColumnHelper<WorkOrder>();

  const columns: CustomDatagridColumn2<WorkOrder>[] = [
    // WORK ORDER: title (bold) + WO-id below
    columnHelper.accessor('title', {
      id: 'title',
      header: () => t('work_order'),
      cell: (info) => (
        <Box>
          <Box sx={{ fontWeight: 500, color: '#1f1f1f', fontSize: 14, lineHeight: 1.4 }}>
            {info.getValue()}
          </Box>
          <Box sx={{
            fontSize: 12, color: '#7a7a7a', mt: 0.25,
            fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace'
          }}>
            {info.row.original.customId}
          </Box>
        </Box>
      ),
      size: 280
    }),
    // STATUS
    columnHelper.accessor('status', {
      id: 'status',
      header: () => t('status'),
      cell: (info) => <StatusBadge status={info.getValue()} />,
      size: 150
    }),
    // PRIORITY
    columnHelper.accessor('priority', {
      id: 'priority',
      header: () => t('priority'),
      cell: (info) => <PriorityDot priority={info.getValue()} />,
      size: 120
    }),
    // ASSET / LOCATION combined
    columnHelper.accessor((row) => row.asset?.name || row.location?.name || '', {
      id: 'assetLocation',
      header: () => 'Asset / Location',
      cell: (info) => {
        const asset = info.row.original.asset?.name;
        const location = info.row.original.location?.name;
        const parts = [asset, location].filter(Boolean);
        return (
          <Box sx={{ fontSize: 13.5, color: '#5a5a5a' }}>
            {parts.length ? parts.join(' · ') : '—'}
          </Box>
        );
      },
      size: 220
    }),
    // DUE
    columnHelper.accessor('dueDate', {
      id: 'dueDate',
      header: () => t('due'),
      cell: (info) => (
        <Box sx={{ fontSize: 13.5, color: '#3d3d3d' }}>
          {info.getValue() ? getFormattedDate(info.getValue()) : '—'}
        </Box>
      ),
      size: 110
    }),
    // ASSIGNEES: primaryUser + assignedTo combined
    columnHelper.accessor('assignedTo', {
      id: 'assignedTo',
      header: () => t('assignees'),
      cell: (info) => {
        const primary = info.row.original.primaryUser;
        const assigned = info.getValue() ?? [];
        const all = primary ? [primary, ...assigned] : assigned;
        return all.length ? <UserAvatars users={all} /> : null;
      },
      size: 150
    }),
    // Hidden columns (accessible via column visibility toggle)
    columnHelper.accessor('customId', {
      id: 'customId',
      header: () => t('id'),
      cell: (info) => info.getValue(),
      size: 80
    }),
    columnHelper.accessor('description', {
      id: 'description',
      header: () => t('description'),
      cell: (info) => info.getValue() || '',
      size: 300
    }),
    columnHelper.accessor('primaryUser', {
      id: 'primaryUser',
      header: () => t('worker'),
      cell: (info) =>
        info.getValue() ? <UserAvatars users={[info.getValue()]} /> : null,
      size: 170
    }),
    columnHelper.accessor((row) => row.location?.name, {
      id: 'location',
      header: () => t('location_name'),
      cell: (info) => info.getValue() || '',
      meta: { uiConfigKey: 'locations' },
      size: 150
    }),
    columnHelper.accessor((row) => row.location?.address, {
      id: 'locationAddress',
      header: () => t('location_address'),
      cell: (info) => info.getValue() || '',
      meta: { uiConfigKey: 'locations' },
      size: 150
    }),
    columnHelper.accessor((row) => row.asset?.name, {
      id: 'asset',
      header: () => t('asset_name'),
      cell: (info) => info.getValue() || '',
      size: 150
    }),
    columnHelper.accessor(
      (row) => dayDiff(new Date(), new Date(row.createdAt)),
      {
        id: 'daysSinceCreated',
        header: () => t('days_since_creation'),
        cell: (info) => info.getValue(),
        size: 150
      }
    ),
    columnHelper.accessor('files', {
      id: 'files',
      header: () => t('files'),
      cell: (info) => info.getValue()?.length ?? 0,
      size: 80
    }),
    columnHelper.accessor(
      (row) => getUserNameById(row.parentRequest?.createdBy),
      {
        id: 'requestedBy',
        header: () => t('requested_by'),
        cell: (info) => info.getValue() || '',
        size: 150
      }
    ),
    columnHelper.accessor('completedOn', {
      id: 'completedOn',
      header: () => t('completed_on'),
      cell: (info) => getFormattedDate(info.getValue()),
      size: 140
    }),
    columnHelper.accessor('updatedAt', {
      id: 'updatedAt',
      header: () => t('updated_at'),
      cell: (info) => getFormattedDate(info.getValue()),
      size: 140
    }),
    columnHelper.accessor('createdAt', {
      id: 'createdAt',
      header: () => t('created_at'),
      cell: (info) => getFormattedDate(info.getValue()),
      size: 140
    })
  ];

  const defaultFields: Array<IField> = [
    {
      name: 'title',
      type: 'text',
      label: t('title'),
      placeholder: t('wo.title_description'),
      required: true
    },
    {
      name: 'description',
      type: 'text',
      label: t('description'),
      placeholder: t('description'),
      multiple: true
    },
    {
      name: 'maintenanceType',
      type: 'select',
      label: t('maintenance_type'),
      placeholder: t('maintenance_type'),
      items: [
        { label: t('CORRECTIVE'), value: 'CORRECTIVE' },
        { label: t('PREVENTIVE_SYSTEMATIC'), value: 'PREVENTIVE_SYSTEMATIC' },
        { label: t('PREVENTIVE_CONDITIONAL'), value: 'PREVENTIVE_CONDITIONAL' }
      ]
    },
    {
      name: 'image',
      type: 'file',
      fileType: 'image',
      label: t('image')
    },
    {
      name: 'location',
      type: 'select',
      type2: 'location',
      label: t('location'),
      placeholder: t('select_location')
    },
    {
      name: 'asset',
      type: 'select',
      type2: 'asset',
      label: t('asset'),
      placeholder: t('select_asset'),
      relatedFields: [{ field: 'location' }]
    },
    {
      name: 'assetStatus',
      type: 'select',
      label: t('asset_status'),
      placeholder: t('select_asset_status'),
      items: assetStatuses.map((assetStatus) => ({
        label: t(assetStatus.status),
        value: assetStatus.status
      }))
    },
    {
      name: 'dueDate',
      type: 'date',
      label: t('due_date')
    },
    {
      name: 'estimatedStartDate',
      type: 'date',
      label: t('estimated_start_date')
    },
    {
      name: 'estimatedDuration',
      type: 'number',
      label: t('estimated_duration'),
      placeholder: t('hours')
    },
    {
      name: 'priority',
      type: 'select',
      label: t('priority'),
      type2: 'priority'
    },
    {
      name: 'primaryUser',
      type: 'select',
      label: t('primary_worker'),
      type2: 'user'
    },
    {
      name: 'assignedTo',
      type: 'select',
      label: t('additional_workers'),
      type2: 'user',
      multiple: true
    },
    {
      name: 'customers',
      type: 'select',
      label: t('customers'),
      type2: 'customer',
      multiple: true
    },
    {
      name: 'team',
      type: 'select',
      type2: 'team',
      label: t('team'),
      placeholder: t('select_team')
    },
    {
      name: 'tasks',
      type: 'select',
      type2: 'task',
      label: t('tasks'),
      placeholder: t('select_tasks')
    },
    {
      name: 'files',
      type: 'file',
      multiple: true,
      label: t('files'),
      fileType: 'file'
    },
    {
      name: 'requiredSignature',
      type: 'switch',
      label: t('requires_signature')
    }
  ];
  const defaultShape: { [key: string]: any } = {
    title: Yup.string().required(t('required_wo_title'))
  };
  const getFieldsAndShapes = (): [Array<IField>, { [key: string]: any }] => {
    return getWOFieldsAndShapes(defaultFields, defaultShape);
  };

  const [weekBars, setWeekBars] = useState<WeekBar[]>([]);
  const [assetUptime, setAssetUptime] = useState<number>(0);
  const [mtbf, setMtbf] = useState<number>(0);
  const [mttr, setMttr] = useState<number>(0);

  useEffect(() => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(now);
    monday.setDate(now.getDate() + mondayOffset);
    monday.setHours(0, 0, 0, 0);

    api
      .post<{ content: WorkOrder[] }>('work-orders/search', {
        filterFields: [
          { field: 'status', operation: 'in', values: ['COMPLETE'], value: '', enumName: 'STATUS' },
          { field: 'archived', operation: 'eq', value: false }
        ],
        pageSize: 500,
        pageNum: 0
      })
      .then((result) => {
        const completed = result.content || [];

        // Week bars
        const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const computed = dayNames.map((d, i) => {
          const dayDate = new Date(monday);
          dayDate.setDate(monday.getDate() + i);
          const count = completed.filter((wo) => {
            if (!wo.completedOn) return false;
            return new Date(wo.completedOn).toDateString() === dayDate.toDateString();
          }).length;
          return { d, count, isToday: dayDate.toDateString() === now.toDateString() };
        });
        setWeekBars(computed);

        // MTTR: mean(completedOn - createdAt) in hours
        const withBoth = completed.filter((wo) => wo.completedOn && wo.createdAt);
        let mttrVal = 0;
        if (withBoth.length > 0) {
          const totalMs = withBoth.reduce((sum, wo) =>
            sum + (new Date(wo.completedOn).getTime() - new Date(wo.createdAt).getTime()), 0);
          mttrVal = totalMs / withBoth.length / 3_600_000;
        }
        setMttr(Math.round(mttrVal * 10) / 10);

        // MTBF: mean time between consecutive completions
        const sorted = [...withBoth].sort(
          (a, b) => new Date(a.completedOn).getTime() - new Date(b.completedOn).getTime()
        );
        let mtbfVal = 0;
        if (sorted.length > 1) {
          let totalGap = 0;
          for (let i = 1; i < sorted.length; i++) {
            totalGap += new Date(sorted[i].completedOn).getTime() -
                        new Date(sorted[i - 1].completedOn).getTime();
          }
          mtbfVal = totalGap / (sorted.length - 1) / 3_600_000;
        }
        setMtbf(Math.round(mtbfVal * 10) / 10);

        // Asset uptime over last 90 days
        const refHours = 90 * 24;
        const totalRepairHours = withBoth.reduce((sum, wo) => {
          const ms = new Date(wo.completedOn).getTime() - new Date(wo.createdAt).getTime();
          return sum + ms / 3_600_000;
        }, 0);
        setAssetUptime(Math.max(0, Math.min(100, Math.round((1 - totalRepairHours / refHours) * 100))));
      })
      .catch(() => {});
  }, []);

  // Computed stats from current page data
  const today = new Date();
  const thisWeekEnd = new Date(today);
  thisWeekEnd.setDate(today.getDate() + 7);
  const overdueCount = workOrders.content.filter(
    (wo) => wo.dueDate && new Date(wo.dueDate) < today && wo.status !== 'COMPLETE'
  ).length;
  const dueThisWeekCount = workOrders.content.filter(
    (wo) => wo.dueDate && new Date(wo.dueDate) >= today && new Date(wo.dueDate) <= thisWeekEnd
  ).length;

  const activeFilterCount = criteria.filterFields.filter(
    (f) => !_.isEqual(
      initialCriteria.filterFields.find((i) => i.field === f.field),
      f
    )
  ).length;

  const renderWorkOrderAddModal = () => (
    <Dialog
      fullWidth
      maxWidth="md"
      open={openAddModal}
      onClose={() => setOpenAddModal(false)}
    >
      <DialogTitle sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>{t('add_wo')}</Typography>
        <Typography variant="subtitle2">{t('add_wo_description')}</Typography>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 3 }}>
        <Box>
          <Form
            fields={getFieldsAndShapes()[0]}
            validation={Yup.object().shape(getFieldsAndShapes()[1])}
            submitText={t('add')}
            values={{
              requiredSignature: false,
              dueDate: initialDueDate,
              asset: assetParamObject
                ? { label: assetParamObject.name, value: assetParamObject.id }
                : null,
              location: locationParamObject
                ? { label: locationParamObject.name, value: locationParamObject.id }
                : null
            }}
            onChange={({ field, e }) => {}}
            onSubmit={async (values) => {
              if (workOrders.totalElements === 0) fireGa4Event('first_wo_creation');
              let formattedValues = formatValues(values);
              try {
                const uploadedFiles = await uploadFiles(
                  formattedValues.files,
                  formattedValues.image
                );
                const imageAndFiles = getImageAndFiles(uploadedFiles);
                formattedValues = {
                  ...formattedValues,
                  image: imageAndFiles.image,
                  files: imageAndFiles.files
                };
                await dispatch(addWorkOrder(formattedValues));
                onCreationSuccess();
              } catch (err) {
                onCreationFailure(err);
                throw err;
              }
            }}
          />
        </Box>
      </DialogContent>
    </Dialog>
  );

  const renderWorkOrderUpdateModal = () => (
    <Dialog
      fullWidth
      maxWidth="md"
      open={openUpdateModal}
      onClose={() => setOpenUpdateModal(false)}
    >
      <DialogTitle sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>{t('Edit Work Order')}</Typography>
        <Typography variant="subtitle2">{t('Fill in the fields below to update the Work Order')}</Typography>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 3 }}>
        <Box>
          <Form
            fields={getFieldsAndShapes()[0]}
            validation={Yup.object().shape(getFieldsAndShapes()[1])}
            submitText={t('save')}
            values={{
              ...currentWorkOrder,
              tasks,
              ...getWOBaseValues(t, currentWorkOrder)
            }}
            onChange={({ field, e }) => {}}
            onSubmit={async (values) => {
              let formattedValues = formatValues(values);
              try {
                const imageAndFiles = await handleFileUpload(
                  { files: formattedValues.files, image: formattedValues.image },
                  uploadFiles
                );
                formattedValues = {
                  ...formattedValues,
                  image: imageAndFiles.image,
                  files: imageAndFiles.files
                };
                await dispatch(
                  patchTasksOfWorkOrder(
                    currentWorkOrder?.id,
                    formattedValues.tasks.map((task) => ({
                      ...task.taskBase,
                      options: task.taskBase.options.map((option) => option.label)
                    }))
                  )
                );
                await dispatch(editWorkOrder(currentWorkOrder?.id, formattedValues));
                await onEditSuccess();
              } catch (err) {
                onEditFailure(err);
                throw err;
              }
            }}
          />
        </Box>
      </DialogContent>
    </Dialog>
  );

  const renderMenu = () => (
    <Menu
      id="basic-menu"
      anchorEl={anchorEl}
      open={openMenu}
      onClose={handleCloseMenu}
      MenuListProps={{ 'aria-labelledby': 'basic-button' }}
    >
      {hasViewOtherPermission(PermissionEntity.WORK_ORDERS) && (
        <MenuItem
          disabled={loadingExport['work-orders']}
          onClick={async () => {
            try {
              await exportEntity('work-orders');
            } catch (error) {
              showSnackBar(t('Export failed'), 'error');
            }
            handleCloseMenu();
          }}
        >
          <Stack spacing={2} direction="row">
            {loadingExport['work-orders'] && <CircularProgress size="1rem" />}
            <Typography>{t('to_export')}</Typography>
          </Stack>
        </MenuItem>
      )}
    </Menu>
  );

  const viewTabs = [
    { key: 'list',     label: t('list_view'),     icon: FormatListBulletedOutlinedIcon,  disabled: false },
    { key: 'calendar', label: t('calendar_view'), icon: CalendarTodayOutlinedIcon,       disabled: !hasViewPermission(PermissionEntity.WORK_ORDERS) },
    { key: 'column',   label: t('column_view'),   icon: ViewWeekOutlinedIcon,             disabled: true }
  ];

  return (
    <>
      <Helmet>
        <title>{t('work_orders')}</title>
      </Helmet>

      <Box sx={{ px: 3, pb: 4 }}>
        {/* Page header */}
        <Box sx={{ py: 2, pb: 1.5, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}>
          <Box>
            <Typography sx={{
              fontSize: 26, fontWeight: 600, letterSpacing: '-0.015em',
              color: '#1f1f1f', lineHeight: 1.2
            }}>
              {t('work_orders')}
            </Typography>
            <Typography sx={{ fontSize: 13.5, color: '#7a7a7a', mt: 0.5 }}>
              {workOrders.totalElements} {t('open')}
              {dueThisWeekCount > 0 && ` · ${dueThisWeekCount} ${t('due_this_week') || 'due this week'}`}
              {overdueCount > 0 && ` · ${overdueCount} ${t('overdue') || 'overdue'}`}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 0.5 }}>
            <SearchInput onChange={debouncedQueryChange} />
            {hasCreatePermission(PermissionEntity.WORK_ORDERS) && (
              <SplitButton
                onMainClick={() => setOpenAddModal(true)}
                startIcon={<AddTwoToneIcon />}
                label={t('work_order')}
                menuItems={
                  hasViewPermission(PermissionEntity.SETTINGS) &&
                  hasFeature(PlanFeature.IMPORT_CSV)
                    ? [{ label: t('to_import'), onClick: () => navigate('/app/imports/work-orders') }]
                    : []
                }
              />
            )}
          </Box>
        </Box>

        {/* Stat strip */}
        <WOStatStrip
          assetUptime={assetUptime}
          mtbf={mtbf}
          mttr={mttr}
          weekBars={weekBars}
        />

        {/* Toolbar: view tabs (left) + filters (right) */}
        <Box sx={{
          display: 'flex', alignItems: 'center', gap: 1,
          mb: 1.5, flexWrap: 'wrap'
        }}>
          {/* View tab buttons */}
          <Box sx={{ display: 'flex', gap: '4px' }}>
            {viewTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = currentTab === tab.key;
              const btn = (
                <Box
                  key={tab.key}
                  component="button"
                  disabled={tab.disabled}
                  onClick={() => !tab.disabled && setCurrentTab(tab.key)}
                  sx={{
                    display: 'inline-flex', alignItems: 'center', gap: '7px',
                    px: '14px', py: '8px',
                    borderRadius: '8px',
                    border: '1px solid transparent',
                    cursor: tab.disabled ? 'default' : 'pointer',
                    fontSize: 13.5, fontWeight: 500,
                    transition: 'background 0.12s, color 0.12s',
                    background: isActive ? '#1f1f1f' : 'transparent',
                    color: isActive ? '#fff' : tab.disabled ? '#c0c0c0' : '#5a5a5a',
                    '&:hover': !tab.disabled && !isActive ? { color: '#1f1f1f' } : {}
                  }}
                >
                  <Icon sx={{ fontSize: 14 }} />
                  {tab.label}
                </Box>
              );
              return tab.disabled ? (
                <Tooltip key={tab.key} title={t('Coming Soon')} placement="top">
                  <span>{btn}</span>
                </Tooltip>
              ) : btn;
            })}
          </Box>

          <Box sx={{ flex: 1 }} />

          {/* Right side: filter chips */}
          {currentTab !== 'calendar' && (
            <>
              <Box
                component="button"
                onClick={() => setOpenFilterDrawer(true)}
                sx={{
                  display: 'inline-flex', alignItems: 'center', gap: '6px',
                  px: '10px', py: '6px', borderRadius: '8px',
                  background: '#fff', border: '1px solid #e6e6e6',
                  fontSize: 12.5, color: '#3d3d3d', fontWeight: 500,
                  cursor: 'pointer',
                  '&:hover': { borderColor: '#c0c0c0' }
                }}
              >
                <SortOutlinedIcon sx={{ fontSize: 13 }} />
                {t('sort_by') || 'Sort by'}
              </Box>
              <Box
                component="button"
                onClick={() => setOpenFilterDrawer(true)}
                sx={{
                  display: 'inline-flex', alignItems: 'center', gap: '6px',
                  px: '10px', py: '6px', borderRadius: '8px',
                  background: '#fff', border: '1px solid #e6e6e6',
                  fontSize: 12.5, color: '#3d3d3d', fontWeight: 500,
                  cursor: 'pointer',
                  '&:hover': { borderColor: '#c0c0c0' }
                }}
              >
                <FilterAltTwoToneIcon sx={{ fontSize: 13 }} />
                {t('filters') || 'Filters'}
                {!_.isEqual(criteria.filterFields, initialCriteria.filterFields) && (
                  <Box sx={{
                    px: '6px', ml: '2px', background: '#1f1f1f', color: '#fff',
                    borderRadius: '999px', fontSize: 10.5, fontWeight: 600, lineHeight: 1.6
                  }}>
                    {activeFilterCount || '•'}
                  </Box>
                )}
              </Box>
              <EnumFilter
                filterFields={criteria.filterFields}
                onChange={onFilterChange}
                completeOptions={['NONE', 'LOW', 'MEDIUM', 'HIGH']}
                fieldName="priority"
                icon={<SignalCellularAltTwoToneIcon />}
              />
              <EnumFilter
                filterFields={criteria.filterFields}
                onChange={onFilterChange}
                completeOptions={['OPEN', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETE']}
                fieldName="status"
                icon={<CircleTwoToneIcon />}
              />
            </>
          )}

          {/* Export menu */}
          <Box
            component="button"
            onClick={handleOpenMenu}
            sx={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              width: 36, height: 36, borderRadius: '8px',
              background: '#fff', border: '1px solid #e6e6e6',
              color: '#3d3d3d', cursor: 'pointer',
              '&:hover': { borderColor: '#c0c0c0' }
            }}
          >
            <MoreVertTwoToneIcon sx={{ fontSize: 18 }} />
          </Box>
        </Box>

        {/* Table card */}
        <Box sx={{
          background: '#fff',
          borderRadius: '12px',
          border: '1px solid #e6e6e6',
          overflow: 'hidden'
        }}>
          {user.role.code === 'WAREHOUSE_MANAGER' && (
            <Box sx={{ px: 2, py: 1, bgcolor: 'info.lighter', borderBottom: '1px solid #e6e6e6' }}>
              <Typography variant="body2" color="info.dark">
                {t('showing_wo_with_parts_only') || 'Showing: Work Orders with Parts Only'}
              </Typography>
            </Box>
          )}

          {currentTab === 'list' ? (
            <CustomDatagrid2
              columns={columns}
              data={workOrders.content}
              loading={loadingGet}
              pagination={pagination}
              onPaginationChange={setPagination}
              totalRows={workOrders.totalElements}
              pageSizeOptions={[10, 20, 50]}
              sorting={sorting}
              onSortingChange={setSorting}
              columnOrder={columnOrder}
              onColumnOrderChange={setColumnOrder}
              columnSizing={columnSizing}
              onColumnSizingChange={setColumnSizing}
              columnVisibility={columnVisibility}
              onColumnVisibilityChange={setColumnVisibility}
              onRowClick={(row) => handleOpenDetails(row.id)}
              noRowsMessage={t('noRows.wo.message')}
              noRowsAction={t('noRows.wo.action')}
              enableColumnReordering
              enableColumnResizing
              pinnedColumns={pinnedColumns}
              onPinnedColumnsChange={setPinnedColumns}
            />
          ) : (
            <WorkOrderCalendar
              handleAddWorkOrder={(date: Date) => {
                setInitialDueDate(date);
                setOpenAddModal(true);
              }}
              handleOpenDetails={(id, type) => {
                if (type === 'WORK_ORDER') handleOpenDetails(id);
                else navigate(getPreventiveMaintenanceUrl(id));
              }}
            />
          )}
        </Box>
      </Box>

      {renderWorkOrderAddModal()}
      {renderWorkOrderUpdateModal()}
      <Drawer
        anchor="right"
        open={openDrawer}
        onClose={handleCloseDetails}
        PaperProps={{ sx: { width: { xs: '90%', sm: '70%', md: '50%' } } }}
      >
        <WorkOrderDetails
          workOrder={currentWorkOrder}
          onEdit={handleOpenUpdate}
          tasks={tasks}
          onDelete={handleOpenDelete}
        />
      </Drawer>
      <Drawer
        anchor="left"
        open={openFilterDrawer}
        onClose={handleCloseFilterDrawer}
        PaperProps={{ sx: { width: '30%' } }}
      >
        <MoreFilters
          filterFields={criteria.filterFields}
          onFilterChange={onFilterChange}
          onClose={handleCloseFilterDrawer}
        />
      </Drawer>
      <ConfirmDialog
        open={openDelete}
        onCancel={() => {
          setOpenDelete(false);
          setOpenDrawer(true);
        }}
        onConfirm={() => handleDelete(currentWorkOrder?.id)}
        confirmText={t('to_delete')}
        question={t('confirm_delete_wo')}
      />
      {renderMenu()}
    </>
  );
}

export default WorkOrders;
