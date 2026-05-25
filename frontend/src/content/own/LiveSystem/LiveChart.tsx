import React, { useMemo, useState } from 'react';
import { Box, Chip, IconButton, Stack, Tooltip as MuiTooltip, Typography } from '@mui/material';
import AddIcon     from '@mui/icons-material/Add';
import RemoveIcon  from '@mui/icons-material/Remove';
import RefreshIcon from '@mui/icons-material/Refresh';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Brush,
  ReferenceLine,
} from 'recharts';
import { format } from 'date-fns';

export interface ChartPoint {
  time: string;
  timestamp: number;
  temperature: number | null;
  rpm: number | null;
  status?: string;
  isMissing?: boolean;
}

interface LiveChartProps {
  data: ChartPoint[];
  height?: number;
}

const ZOOM_LEVELS = [1, 1.5, 2, 3] as const;
type ZoomLevel = (typeof ZOOM_LEVELS)[number];

const TEMP_COLOR = '#FF6B00';
const RPM_COLOR  = '#00A9FF';
const GAP_THRESHOLD_MS = 3000;
const EXPECTED_INTERVAL_MS = 2000;

function processChartData(data: ChartPoint[]): ChartPoint[] {
  const result: ChartPoint[] = [];
  for (let i = 0; i < data.length; i++) {
    result.push(data[i]);
    if (i < data.length - 1) {
      const timeDiff = data[i + 1].timestamp - data[i].timestamp;
      if (timeDiff > GAP_THRESHOLD_MS) {
        const gapTs = data[i].timestamp + EXPECTED_INTERVAL_MS;
        result.push({
          time: format(gapTs, 'HH:mm:ss'),
          timestamp: gapTs,
          temperature: null,
          rpm: null,
          isMissing: true,
        });
      }
    }
  }
  return result;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload as ChartPoint;

  if (point?.isMissing) {
    return (
      <Box sx={{ bgcolor: '#fff', p: 1.5, border: '1px solid #e0e0e0', borderRadius: 1, boxShadow: 2 }}>
        <Typography variant="caption" fontWeight={700} display="block">
          ⚠ No data received
        </Typography>
        <Typography variant="caption" color="text.secondary" display="block">
          {format(new Date(label as number), 'HH:mm:ss')}
        </Typography>
      </Box>
    );
  }

  const tempEntry = payload.find((p: any) => p.dataKey === 'temperature');
  const rpmEntry  = payload.find((p: any) => p.dataKey === 'rpm');
  return (
    <Box sx={{ bgcolor: '#fff', p: 1.5, border: '1px solid #e0e0e0', borderRadius: 1, boxShadow: 2 }}>
      <Typography variant="caption" fontWeight={700} display="block" mb={0.5}>
        {format(new Date(label as number), 'HH:mm:ss')}
      </Typography>
      {tempEntry?.value != null && (
        <Typography variant="caption" sx={{ color: TEMP_COLOR }} display="block">
          🌡 {(tempEntry.value as number).toFixed(1)} °C
        </Typography>
      )}
      {rpmEntry?.value != null && (
        <Typography variant="caption" sx={{ color: RPM_COLOR }} display="block">
          🔄 {(rpmEntry.value as number).toFixed(0)} RPM
        </Typography>
      )}
    </Box>
  );
};

export default function LiveChart({ data, height = 360 }: LiveChartProps) {
  const [hidden,    setHidden]    = useState<{ temperature?: boolean; rpm?: boolean }>({});
  const [zoomLevel, setZoomLevel] = useState<ZoomLevel>(1);

  const toggleSeries = (e: any) => {
    const k = e.dataKey as 'temperature' | 'rpm';
    setHidden((p) => ({ ...p, [k]: !p[k] }));
  };

  const zoomIdx       = ZOOM_LEVELS.indexOf(zoomLevel);
  const handleZoomIn  = () => { if (zoomIdx < ZOOM_LEVELS.length - 1) setZoomLevel(ZOOM_LEVELS[zoomIdx + 1]); };
  const handleZoomOut = () => { if (zoomIdx > 0) setZoomLevel(ZOOM_LEVELS[zoomIdx - 1]); };
  const handleResetZoom = () => setZoomLevel(1);

  const processedData = useMemo(() => processChartData(data), [data]);

  const visibleData =
    zoomLevel === 1
      ? processedData
      : processedData.slice(-Math.max(1, Math.ceil(processedData.length / zoomLevel)));

  const gapTimestamps = useMemo(
    () => visibleData.filter((d) => d.isMissing).map((d) => d.timestamp),
    [visibleData]
  );

  if (!data.length) {
    return (
      <Box
        display="flex"
        alignItems="center"
        justifyContent="center"
        height={height}
        sx={{ border: '1px dashed #e0e0e0', borderRadius: 2 }}
      >
        <Typography variant="caption" color="text.secondary">
          Waiting for data…
        </Typography>
      </Box>
    );
  }

  const fmtTick = (ts: number) => { try { return format(ts, 'HH:mm:ss'); } catch { return ''; } };

  const renderLegend = (value: string) => (
    <span
      style={{
        cursor: 'pointer',
        opacity: hidden[value as 'temperature' | 'rpm'] ? 0.35 : 1,
        transition: 'opacity 0.2s',
        userSelect: 'none',
      }}
    >
      {value === 'temperature' ? 'Temperature (°C)' : 'RPM'}
    </span>
  );

  return (
    <Box>
      <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between" mb={1}>
        <Stack direction="row" spacing={0.5} alignItems="center">
          <MuiTooltip title="Zoom in — show fewer, more recent points">
            <span>
              <IconButton
                size="small"
                onClick={handleZoomIn}
                disabled={zoomIdx >= ZOOM_LEVELS.length - 1}
                aria-label="Zoom in"
                sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1 }}
              >
                <AddIcon fontSize="small" />
              </IconButton>
            </span>
          </MuiTooltip>

          <MuiTooltip title="Zoom out — show more points">
            <span>
              <IconButton
                size="small"
                onClick={handleZoomOut}
                disabled={zoomIdx <= 0}
                aria-label="Zoom out"
                sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1 }}
              >
                <RemoveIcon fontSize="small" />
              </IconButton>
            </span>
          </MuiTooltip>

          <MuiTooltip title="Reset to full history view">
            <span>
              <IconButton
                size="small"
                onClick={handleResetZoom}
                disabled={zoomLevel === 1}
                aria-label="Reset zoom"
                sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1 }}
              >
                <RefreshIcon fontSize="small" />
              </IconButton>
            </span>
          </MuiTooltip>

          {zoomLevel !== 1 && (
            <Chip
              label={`${zoomLevel}×`}
              size="small"
              color="primary"
              variant="outlined"
              sx={{ fontSize: 10, height: 20 }}
            />
          )}
        </Stack>

        <Stack direction="row" spacing={1} alignItems="center">
          {gapTimestamps.length > 0 && (
            <Stack direction="row" spacing={0.5} alignItems="center">
              <Box
                component="span"
                sx={{
                  display: 'inline-block',
                  width: 12,
                  height: 2,
                  bgcolor: '#bdbdbd',
                  borderTop: '2px dashed #bdbdbd',
                }}
              />
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10 }}>
                Missing data ({gapTimestamps.length})
              </Typography>
            </Stack>
          )}
          <Chip
            label="Drag brush to pan · Click legend to toggle"
            size="small"
            variant="outlined"
            sx={{ fontSize: 10, height: 18, color: 'text.secondary', borderColor: '#e0e0e0' }}
          />
        </Stack>
      </Stack>

      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={visibleData} margin={{ top: 8, right: 36, left: -8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />

          <XAxis
            dataKey="timestamp"
            scale="time"
            type="number"
            domain={['auto', 'auto']}
            tickFormatter={fmtTick}
            tick={{ fontSize: 10, fill: '#888' }}
            axisLine={{ stroke: '#e0e0e0' }}
            tickLine={false}
          />

          <YAxis
            yAxisId="temp"
            domain={[0, 60]}
            tick={{ fontSize: 10, fill: '#888' }}
            tickLine={false}
            axisLine={false}
            label={{
              value: '°C',
              angle: -90,
              position: 'insideLeft',
              offset: 14,
              style: { fontSize: 11, fill: TEMP_COLOR },
            }}
          />

          <YAxis
            yAxisId="rpm"
            orientation="right"
            domain={[0, 3000]}
            tick={{ fontSize: 10, fill: '#888' }}
            tickLine={false}
            axisLine={false}
            label={{
              value: 'RPM',
              angle: 90,
              position: 'insideRight',
              offset: 14,
              style: { fontSize: 11, fill: RPM_COLOR },
            }}
          />

          <Tooltip
            content={<CustomTooltip />}
            cursor={{ stroke: '#e0e0e0', strokeWidth: 1, strokeDasharray: '4 2' }}
          />

          <Legend
            iconSize={10}
            wrapperStyle={{ fontSize: 12, paddingTop: 6 }}
            onClick={toggleSeries}
            formatter={renderLegend}
          />

          {gapTimestamps.map((ts) => (
            <ReferenceLine
              key={`gap-${ts}`}
              yAxisId="temp"
              x={ts}
              stroke="#bdbdbd"
              strokeDasharray="4 2"
              strokeWidth={1.5}
            />
          ))}

          <Line
            yAxisId="temp"
            type="monotone"
            dataKey="temperature"
            stroke={TEMP_COLOR}
            dot={false}
            strokeWidth={2}
            isAnimationActive={false}
            connectNulls={false}
            hide={!!hidden.temperature}
            activeDot={{ r: 5, fill: TEMP_COLOR, stroke: '#fff', strokeWidth: 2 }}
          />

          <Line
            yAxisId="rpm"
            type="monotone"
            dataKey="rpm"
            stroke={RPM_COLOR}
            dot={false}
            strokeWidth={2}
            isAnimationActive={false}
            connectNulls={false}
            hide={!!hidden.rpm}
            activeDot={{ r: 5, fill: RPM_COLOR, stroke: '#fff', strokeWidth: 2 }}
          />

          <Brush
            dataKey="timestamp"
            height={28}
            stroke="#ddd"
            fill="#fafafa"
            tickFormatter={fmtTick}
            travellerWidth={6}
          />
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );
}
