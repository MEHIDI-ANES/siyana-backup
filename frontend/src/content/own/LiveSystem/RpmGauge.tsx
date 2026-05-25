import React from 'react';
import { Box, LinearProgress, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';

interface RpmGaugeProps {
  value: number;
  maxRpm?: number;
}

const StyledProgress = styled(LinearProgress)<{ barcolor: string }>(({ barcolor }) => ({
  height: 12,
  borderRadius: 6,
  backgroundColor: '#e0e0e0',
  '& .MuiLinearProgress-bar': {
    borderRadius: 6,
    backgroundColor: barcolor,
    transition: 'transform 0.8s ease',
  },
}));

const RpmGauge: React.FC<RpmGaugeProps> = ({ value, maxRpm = 3000 }) => {
  const pct = Math.min((value / maxRpm) * 100, 100);
  const color = value === 0 ? '#f44336' : value < maxRpm * 0.3 ? '#ff9800' : '#4caf50';

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" mb={0.5}>
        <Typography variant="caption" color="text.secondary">RPM</Typography>
        <Typography variant="caption" fontWeight="bold" color={color} sx={{ transition: 'color 0.4s ease' }}>
          {value.toFixed(0)} rpm
        </Typography>
      </Box>
      <StyledProgress variant="determinate" value={pct} barcolor={color} />
      <Box display="flex" justifyContent="space-between" mt={0.5}>
        <Typography variant="caption" color="text.secondary">0</Typography>
        <Typography variant="caption" color="text.secondary">{maxRpm}</Typography>
      </Box>
    </Box>
  );
};

export default RpmGauge;
