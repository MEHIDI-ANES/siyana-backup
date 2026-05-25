import React from 'react';
import { Box, Typography } from '@mui/material';

interface TemperatureGaugeProps {
  value: number;
  size?: number;
}

const TemperatureGauge: React.FC<TemperatureGaugeProps> = ({ value, size = 120 }) => {
  const min = 0;
  const max = 60;
  const clamped = Math.min(Math.max(value, min), max);
  const pct = (clamped - min) / (max - min);

  const startAngle = -220;
  const endAngle = 40;
  const totalAngle = endAngle - startAngle;
  const angle = startAngle + pct * totalAngle;

  const r = 44;
  const cx = 60;
  const cy = 60;

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const arcX = (a: number) => cx + r * Math.cos(toRad(a));
  const arcY = (a: number) => cy + r * Math.sin(toRad(a));

  const largeArc = totalAngle > 180 ? 1 : 0;

  const bgPath = `M ${arcX(startAngle)} ${arcY(startAngle)}
    A ${r} ${r} 0 ${largeArc} 1 ${arcX(endAngle)} ${arcY(endAngle)}`;

  const fillAngle = startAngle + pct * totalAngle;
  const fillLarge = pct * totalAngle > 180 ? 1 : 0;
  const fillPath = pct > 0
    ? `M ${arcX(startAngle)} ${arcY(startAngle)}
       A ${r} ${r} 0 ${fillLarge} 1 ${arcX(fillAngle)} ${arcY(fillAngle)}`
    : '';

  const color = value > 35 ? '#f44336' : value > 28 ? '#ff9800' : '#4caf50';

  return (
    <Box display="flex" flexDirection="column" alignItems="center">
      <svg width={size} height={size} viewBox="0 0 120 120">
        {/* Background arc */}
        <path d={bgPath} fill="none" stroke="#e0e0e0" strokeWidth="10" strokeLinecap="round" />
        {/* Value arc — animates d and stroke color */}
        {fillPath && (
          <path
            d={fillPath}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            style={{ transition: 'd 0.5s ease, stroke 0.4s ease' }}
          />
        )}
        {/* Needle — rotates via CSS transform for smooth animation */}
        <g
          transform={`rotate(${angle}, ${cx}, ${cy})`}
          style={{ transition: 'transform 0.5s ease' }}
        >
          <line
            x1={cx}
            y1={cy}
            x2={cx + r - 10}
            y2={cy}
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
            style={{ transition: 'stroke 0.4s ease' }}
          />
        </g>
        <circle cx={cx} cy={cy} r="4" fill={color} style={{ transition: 'fill 0.4s ease' }} />
        {/* Value text */}
        <text x={cx} y={cy + 18} textAnchor="middle" fontSize="13" fontWeight="bold" fill={color}
          style={{ transition: 'fill 0.4s ease' }}>
          {value.toFixed(1)}°C
        </text>
      </svg>
      <Typography variant="caption" color="text.secondary">Temperature</Typography>
    </Box>
  );
};

export default TemperatureGauge;
