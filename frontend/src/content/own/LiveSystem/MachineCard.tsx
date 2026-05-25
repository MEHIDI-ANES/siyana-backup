import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Snackbar,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { keyframes, styled } from '@mui/material/styles';
import PlayArrowIcon    from '@mui/icons-material/PlayArrow';
import StopIcon         from '@mui/icons-material/Stop';
import AccessTimeIcon   from '@mui/icons-material/AccessTime';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import OpenInNewIcon    from '@mui/icons-material/OpenInNew';
import CloseIcon        from '@mui/icons-material/Close';
import { GridColDef }   from '@mui/x-data-grid';
import { format }       from 'date-fns';

import TemperatureGauge from './TemperatureGauge';
import RpmGauge         from './RpmGauge';
import LiveChart, { ChartPoint } from './LiveChart';
import ExportModal      from './ExportModal';
import DataTable        from './DataTable';
import api              from '../../../utils/api';

const HISTORY_LIMIT = 200;

const pulse = keyframes`
  0%, 100% { box-shadow: 0 0 0 0 rgba(244,67,54,0.6); }
  50%       { box-shadow: 0 0 0 10px rgba(244,67,54,0); }
`;

interface CardStyleProps { isAlarm: boolean; isOffline: boolean; }
const StyledCard = styled(Card)<CardStyleProps>(({ isAlarm, isOffline }) => ({
  position: 'relative',
  transition: 'box-shadow 0.3s, border 0.3s',
  ...(isAlarm && {
    animation: `${pulse} 1.4s infinite`,
    border: '2px solid #f44336',
  }),
  ...(!isAlarm && isOffline && {
    border: '2px dashed #bdbdbd',
    backgroundColor: '#fafafa',
  }),
}));

interface Device {
  id: number;
  deviceId: string;
  name: string;
  machineName: string;
  lastTemperature: number;
  lastRpm: number;
  status: 'RUNNING' | 'STOPPED' | 'ALARM' | 'OFFLINE';
  lastUpdate: string | null;
}

interface Props {
  device: Device;
  onAlarm: (deviceName: string) => void;
}

const statusConfig = {
  RUNNING: { label: 'RUNNING', color: 'success' as const },
  STOPPED: { label: 'STOPPED', color: 'error'   as const },
  ALARM:   { label: 'ALARM',   color: 'error'   as const },
  OFFLINE: { label: 'OFFLINE', color: 'default' as const },
};

const tableColumns: GridColDef[] = [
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
  { field: 'status', headerName: 'Status', width: 120 },
];

function getLastSeenLabel(lastUpdate: string | null): string {
  if (!lastUpdate) return 'Last seen: never';
  const diffMs = Date.now() - new Date(lastUpdate).getTime();
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return `Last seen: ${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  return `Last seen: ${minutes} min ago`;
}

export default function MachineCard({ device, onAlarm }: Props) {
  const [history,          setHistory]          = useState<ChartPoint[]>([]);
  const [commanding,       setCommanding]       = useState(false);
  const [optimisticStatus, setOptimisticStatus] = useState<'RUNNING' | 'STOPPED' | null>(null);
  const [exportOpen,       setExportOpen]       = useState(false);
  const [expanded,         setExpanded]         = useState(false);
  const [onlineToast,      setOnlineToast]      = useState(false);
  const prevStatus = useRef<string>(device.status);

  useEffect(() => {
    if (device.status === 'ALARM' && prevStatus.current !== 'ALARM') {
      onAlarm(device.machineName || device.name);
    }
    if (prevStatus.current === 'OFFLINE' && device.status !== 'OFFLINE') {
      setOnlineToast(true);
    }
    prevStatus.current = device.status;
  }, [device.status, device.machineName, device.name, onAlarm]);

  useEffect(() => {
    if (optimisticStatus && device.status === optimisticStatus) {
      setOptimisticStatus(null);
    }
  }, [device.status, optimisticStatus]);

  useEffect(() => {
    if (device.lastUpdate == null) return;
    setHistory((prev) => {
      const ts = new Date(device.lastUpdate!).getTime();
      if (!isFinite(ts)) return prev;
      const time = new Date(device.lastUpdate!).toLocaleTimeString([], {
        hour: '2-digit', minute: '2-digit', second: '2-digit',
      });
      const point: ChartPoint = {
        time,
        timestamp:   ts,
        temperature: device.lastTemperature ?? 0,
        rpm:         device.lastRpm ?? 0,
        status:      device.status,
      };
      return [...prev, point].slice(-HISTORY_LIMIT);
    });
  }, [device.lastUpdate, device.lastTemperature, device.lastRpm, device.status]);

  const tableRows = useMemo(
    () => history.map((p, i) => ({ ...p, id: i })),
    [history]
  );

  const sendCommand = async (command: 'START' | 'STOP') => {
    setCommanding(true);
    setOptimisticStatus(command === 'START' ? 'RUNNING' : 'STOPPED');
    try {
      await api.post(`iot/devices/${device.id}/command`, { command });
    } catch {
      setOptimisticStatus(null);
    } finally {
      setCommanding(false);
    }
  };

  const effectiveStatus = optimisticStatus ?? device.status;
  const cfg         = statusConfig[effectiveStatus] ?? statusConfig.OFFLINE;
  const lastUpdated = device.lastUpdate ? new Date(device.lastUpdate).toLocaleTimeString() : '—';
  const isOffline   = effectiveStatus === 'OFFLINE';
  const isStopped   = effectiveStatus === 'STOPPED';
  const isRunning   = effectiveStatus === 'RUNNING';
  const deviceLabel = device.machineName || device.name;
  const timeLabel   = isOffline ? getLastSeenLabel(device.lastUpdate) : `Updated: ${lastUpdated}`;

  const commandButtons = (
    <>
      <Tooltip title={isOffline ? 'Device is offline' : isRunning ? 'Machine is already running' : 'Send START command'}>
        <span>
          <Button
            size="small"
            variant={isStopped ? 'contained' : 'outlined'}
            color="success"
            startIcon={commanding ? <CircularProgress size={12} /> : <PlayArrowIcon />}
            onClick={() => sendCommand('START')}
            disabled={commanding || isRunning || isOffline}
          >
            Start
          </Button>
        </span>
      </Tooltip>

      <Tooltip title={isOffline ? 'Device is offline' : isStopped ? 'Machine is already stopped' : 'Send STOP command'}>
        <span>
          <Button
            size="small"
            variant={isRunning ? 'contained' : 'outlined'}
            color="error"
            startIcon={commanding ? <CircularProgress size={12} /> : <StopIcon />}
            onClick={() => sendCommand('STOP')}
            disabled={commanding || isStopped || isOffline}
          >
            Stop
          </Button>
        </span>
      </Tooltip>
    </>
  );

  const iconBtnSx = {
    border: '1px solid',
    borderColor: 'divider',
    borderRadius: 1,
    '&:hover': { backgroundColor: 'action.hover' },
  };

  const gaugeArea = isOffline ? (
    <Stack direction="row" spacing={2} justifyContent="center" alignItems="center" mb={2} sx={{ minHeight: 112 }}>
      <Box textAlign="center" flex={1}>
        <Typography variant="h3" color="text.disabled" fontWeight={300} lineHeight={1.1}>—</Typography>
        <Typography variant="caption" color="text.disabled">Temperature</Typography>
      </Box>
      <Box textAlign="center" flex={1}>
        <Typography variant="h3" color="text.disabled" fontWeight={300} lineHeight={1.1}>—</Typography>
        <Typography variant="caption" color="text.disabled">RPM</Typography>
      </Box>
    </Stack>
  ) : (
    <Box
      sx={{
        opacity:       isStopped ? 0.45 : 1,
        filter:        isStopped ? 'grayscale(0.75)' : 'none',
        transition:    'opacity 0.5s ease, filter 0.5s ease',
        pointerEvents: isStopped ? 'none' : 'auto',
      }}
    >
      <Stack direction="row" spacing={2} justifyContent="center" alignItems="center" mb={2}>
        <TemperatureGauge value={device.lastTemperature ?? 0} />
        <Box flex={1}>
          <RpmGauge value={device.lastRpm ?? 0} />
        </Box>
      </Stack>
    </Box>
  );

  return (
    <>
      <StyledCard isAlarm={device.status === 'ALARM'} isOffline={isOffline} elevation={device.status === 'ALARM' ? 4 : 1}>
        <CardHeader
          title={
            <Stack direction="row" alignItems="center" spacing={1}>
              <Typography variant="h6" fontWeight={600} noWrap>
                {deviceLabel}
              </Typography>
              <Chip label={cfg.label} color={cfg.color} size="small" />
            </Stack>
          }
          subheader={
            <Typography variant="caption" color="text.secondary">
              ID: {device.deviceId}
            </Typography>
          }
          action={
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1, mr: 1 }}>
              {commandButtons}

              <Tooltip title={`Export data (${history.length} records)`}>
                <span>
                  <IconButton
                    size="small"
                    onClick={() => setExportOpen(true)}
                    disabled={!history.length}
                    sx={iconBtnSx}
                  >
                    <FileDownloadIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>

              <Tooltip title="Expand — dedicated monitoring view">
                <IconButton
                  size="small"
                  onClick={() => setExpanded(true)}
                  sx={iconBtnSx}
                  aria-label="Expand view"
                >
                  <OpenInNewIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
          }
        />

        <CardContent>
          {gaugeArea}

          {isStopped && (
            <Typography
              variant="caption"
              color="error"
              display="block"
              textAlign="center"
              sx={{ mb: 1, fontWeight: 600, letterSpacing: 1 }}
            >
              VALUES FROZEN — MOTOR STOPPED
            </Typography>
          )}

          {isOffline && (
            <Typography
              variant="caption"
              color="text.disabled"
              display="block"
              textAlign="center"
              sx={{ mb: 1, fontWeight: 600, letterSpacing: 1 }}
            >
              DEVICE OFFLINE — NO DATA
            </Typography>
          )}

          <Divider sx={{ mb: 1.5 }} />

          <LiveChart data={history} />

          <Stack direction="row" alignItems="center" spacing={0.5} mt={1}>
            <AccessTimeIcon sx={{ fontSize: 13, color: 'text.secondary' }} />
            <Typography variant="caption" color={isOffline ? 'text.disabled' : 'text.secondary'}>
              {timeLabel}
            </Typography>
            <Box flex={1} />
            <Typography variant="caption" color="text.secondary">
              {history.length} pts
            </Typography>
          </Stack>
        </CardContent>
      </StyledCard>

      {/* Fullscreen dialog */}
      <Dialog
        open={expanded}
        onClose={() => setExpanded(false)}
        maxWidth="xl"
        fullWidth
        PaperProps={{ sx: { height: '92vh', maxHeight: '92vh' } }}
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Typography variant="h6" fontWeight={600}>
              {deviceLabel}
            </Typography>
            <Chip label={cfg.label} color={cfg.color} size="small" />
            <Box flex={1} />

            <Stack direction="row" spacing={1}>
              {commandButtons}

              <Tooltip title={`Export full history (${history.length} records)`}>
                <span>
                  <IconButton
                    size="small"
                    onClick={() => setExportOpen(true)}
                    disabled={!history.length}
                    sx={iconBtnSx}
                  >
                    <FileDownloadIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>

              <Tooltip title="Close (Esc)">
                <IconButton
                  size="small"
                  onClick={() => setExpanded(false)}
                  sx={iconBtnSx}
                  aria-label="Close expanded view"
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
          </Stack>

          <Stack direction="row" alignItems="center" spacing={0.5} mt={0.5}>
            <AccessTimeIcon sx={{ fontSize: 12, color: 'text.secondary' }} />
            <Typography variant="caption" color="text.secondary">
              ID: {device.deviceId} · {timeLabel} · {history.length} data points
            </Typography>
          </Stack>
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ overflow: 'auto', pt: 2, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <LiveChart data={history} height={520} />

          <Divider />

          <Box>
            <Typography variant="subtitle2" fontWeight={600} mb={1.5}>
              Reading History
            </Typography>
            <DataTable rows={tableRows} columns={tableColumns} height={380} pageSize={25} />
          </Box>
        </DialogContent>
      </Dialog>

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        deviceName={deviceLabel}
        data={history}
      />

      <Snackbar
        open={onlineToast}
        autoHideDuration={4000}
        onClose={() => setOnlineToast(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert onClose={() => setOnlineToast(false)} severity="success" variant="filled" sx={{ width: '100%' }}>
          {deviceLabel} is back online
        </Alert>
      </Snackbar>
    </>
  );
}
