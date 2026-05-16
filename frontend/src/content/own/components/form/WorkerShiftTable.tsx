import {
  Autocomplete,
  Box,
  Button,
  IconButton,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from '../../../../store';
import { useEffect } from 'react';
import { getUsersMini } from '../../../../slices/user';

export interface WorkerShiftEntry {
  requester: string;
  shift: '8h:16h' | '16h:00h' | '00h:8h';
}

const SHIFTS: WorkerShiftEntry['shift'][] = ['8h:16h', '16h:00h', '00h:8h'];

interface Props {
  value: WorkerShiftEntry[];
  onChange: (entries: WorkerShiftEntry[]) => void;
  label?: string;
}

export default function WorkerShiftTable({ value = [], onChange, label }: Props) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { allUsersMini } = useSelector((state) => state.users);

  useEffect(() => {
    if (!allUsersMini.length) {
      dispatch(getUsersMini(true));
    }
  }, []);

  const workerOptions = allUsersMini.map(
    (u) => `${u.firstName} ${u.lastName}`
  );

  const addRow = () => {
    onChange([...value, { requester: '', shift: '8h:16h' }]);
  };

  const removeRow = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  const updateRow = (index: number, field: keyof WorkerShiftEntry, val: string) => {
    onChange(value.map((entry, i) => (i === index ? { ...entry, [field]: val } : entry)));
  };

  return (
    <Box>
      {label && (
        <Typography variant="h3" sx={{ pb: 1 }}>
          {label}
        </Typography>
      )}
      <Table size="small" sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
        <TableHead>
          <TableRow sx={{ backgroundColor: 'grey.100' }}>
            <TableCell sx={{ fontWeight: 'bold' }}>{t('requester')}</TableCell>
            <TableCell sx={{ fontWeight: 'bold' }}>{t('shift')}</TableCell>
            <TableCell sx={{ width: 48 }} />
          </TableRow>
        </TableHead>
        <TableBody>
          {value.map((entry, index) => (
            <TableRow key={index}>
              <TableCell>
                <Autocomplete
                  freeSolo
                  options={workerOptions}
                  value={entry.requester}
                  onInputChange={(_, newValue) => updateRow(index, 'requester', newValue)}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      size="small"
                      placeholder={t('worker_name')}
                    />
                  )}
                />
              </TableCell>
              <TableCell>
                <Select
                  size="small"
                  fullWidth
                  value={entry.shift}
                  onChange={(e) => updateRow(index, 'shift', e.target.value)}
                >
                  {SHIFTS.map((shift) => (
                    <MenuItem key={shift} value={shift}>
                      {shift}
                    </MenuItem>
                  ))}
                </Select>
              </TableCell>
              <TableCell>
                <IconButton size="small" onClick={() => removeRow(index)} color="error">
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </TableCell>
            </TableRow>
          ))}
          {value.length === 0 && (
            <TableRow>
              <TableCell colSpan={3} align="center" sx={{ color: 'text.secondary', py: 2 }}>
                {t('no_workers_assigned')}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      <Button startIcon={<AddIcon />} onClick={addRow} size="small" sx={{ mt: 1 }}>
        {t('add_worker')}
      </Button>
    </Box>
  );
}
