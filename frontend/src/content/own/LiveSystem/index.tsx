import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import {
  Alert,
  Box,
  CircularProgress,
  Grid,
  Snackbar,
  Typography,
} from '@mui/material';
import { keyframes, styled } from '@mui/material/styles';
import RouterTwoToneIcon from '@mui/icons-material/RouterTwoTone';
import MachineCard from './MachineCard';
import api from '../../../utils/api';

const POLL_INTERVAL_MS = 1000;

const breathe = keyframes`
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.5; transform: scale(0.85); }
`;

const PulseDot = styled('span')<{ online: boolean }>(({ online }) => ({
  display: 'inline-block',
  width: 10,
  height: 10,
  borderRadius: '50%',
  backgroundColor: online ? '#4caf50' : '#f44336',
  animation: `${breathe} 2s ease-in-out infinite`,
  marginLeft: 8,
  verticalAlign: 'middle',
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

const LiveSystem: React.FC = () => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [alarmToast, setAlarmToast] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchDevices = useCallback(async () => {
    try {
      const data = await api.get<Device[]>('iot/devices');
      setDevices(data);
      setError(null);
    } catch {
      setError('Failed to load IoT devices. Check your connection.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDevices();
    intervalRef.current = setInterval(fetchDevices, POLL_INTERVAL_MS);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchDevices]);

  const handleAlarm = useCallback((deviceName: string) => {
    setAlarmToast(`ALARM detected on ${deviceName}!`);
  }, []);

  const onlineCount = devices.filter(
    (d) => d.status === 'RUNNING' || d.status === 'STOPPED' || d.status === 'ALARM'
  ).length;

  return (
    <>
      <Helmet>
        <title>Live System — Siyana</title>
      </Helmet>

      <Box p={3}>
        {/* Header */}
        <Box display="flex" alignItems="center" mb={3}>
          <RouterTwoToneIcon color="primary" sx={{ mr: 1, fontSize: 28 }} />
          <Typography variant="h4" fontWeight={700}>
            Live System
          </Typography>
          <PulseDot online={onlineCount > 0} />
          {!loading && (
            <Typography variant="body2" color="text.secondary" ml={1.5}>
              {onlineCount}/{devices.length} device{devices.length !== 1 ? 's' : ''} online
            </Typography>
          )}
        </Box>

        {/* Loading */}
        {loading && (
          <Box display="flex" justifyContent="center" py={6}>
            <CircularProgress />
          </Box>
        )}

        {/* Error */}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* Empty state */}
        {!loading && !error && devices.length === 0 && (
          <Box textAlign="center" py={8}>
            <RouterTwoToneIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">
              No IoT devices registered yet
            </Typography>
            <Typography variant="body2" color="text.secondary" mt={1}>
              Register a device via POST /iot/devices and start your receiver.
            </Typography>
          </Box>
        )}

        {/* Device grid */}
        {!loading && devices.length > 0 && (
          <Grid container spacing={3}>
            {devices.map((device) => (
              <Grid item xs={12} md={6} key={device.id}>
                <MachineCard device={device} onAlarm={handleAlarm} />
              </Grid>
            ))}
          </Grid>
        )}
      </Box>

      {/* Alarm toast */}
      <Snackbar
        open={!!alarmToast}
        autoHideDuration={6000}
        onClose={() => setAlarmToast(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert onClose={() => setAlarmToast(null)} severity="error" variant="filled" sx={{ width: '100%' }}>
          {alarmToast}
        </Alert>
      </Snackbar>
    </>
  );
};

export default LiveSystem;
