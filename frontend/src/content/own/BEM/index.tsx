import {
  Box,
  Button,
  Card,
  CircularProgress,
  Container,
  Dialog,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material';
import AddTwoToneIcon from '@mui/icons-material/AddTwoTone';
import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from '../../../store';
import { getBEMs, createBEM } from '../../../slices/bem';
import { getPartsMini } from '../../../slices/part';
import { CustomSnackBarContext } from '../../../contexts/CustomSnackBarContext';
import dayjs from 'dayjs';

function BEMPage() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { bems, loadingGet } = useSelector((state) => state.bems);
  const { partsMini } = useSelector((state) => state.parts);
  const { showSnackBar } = useContext(CustomSnackBarContext);
  const [createOpen, setCreateOpen] = useState(false);
  const [partId, setPartId] = useState<number | ''>('');
  const [quantityReceived, setQuantityReceived] = useState<string>('');
  const [supplier, setSupplier] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    dispatch(getBEMs());
    dispatch(getPartsMini());
  }, []);

  const handleCreate = async () => {
    if (!partId || !quantityReceived) {
      showSnackBar(t('required_fields'), 'error');
      return;
    }
    setSubmitting(true);
    try {
      await dispatch(createBEM({ partId: partId as number, quantityReceived: parseFloat(quantityReceived), supplier }));
      showSnackBar(t('bem_created_success'), 'success');
      setCreateOpen(false);
      setPartId('');
      setQuantityReceived('');
      setSupplier('');
    } catch {
      showSnackBar(t('error_occurred'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container maxWidth="xl">
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3, mt: 2 }}>
        <Typography variant="h3">{t('bem_title')}</Typography>
        <Button variant="contained" startIcon={<AddTwoToneIcon />} onClick={() => setCreateOpen(true)}>
          {t('create_bem')}
        </Button>
      </Stack>

      <Card>
        {loadingGet ? (
          <Box display="flex" justifyContent="center" p={4}>
            <CircularProgress />
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>{t('id')}</TableCell>
                  <TableCell>{t('date')}</TableCell>
                  <TableCell>{t('part_name')}</TableCell>
                  <TableCell>{t('code')}</TableCell>
                  <TableCell>{t('quantity_received')}</TableCell>
                  <TableCell>{t('supplier')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {bems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center">
                      <Typography color="textSecondary">{t('no_bem_found')}</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  bems.map((bem) => (
                    <TableRow key={bem.id} hover>
                      <TableCell><strong>{bem.customId}</strong></TableCell>
                      <TableCell>{dayjs(bem.date).format('DD/MM/YYYY')}</TableCell>
                      <TableCell>{bem.part?.name}</TableCell>
                      <TableCell>{bem.part?.barcode || '-'}</TableCell>
                      <TableCell>{bem.quantityReceived}</TableCell>
                      <TableCell>{bem.supplier || '-'}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Typography variant="h4">{t('create_bem')}</Typography>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <FormControl fullWidth required>
              <InputLabel>{t('part')}</InputLabel>
              <Select
                value={partId}
                onChange={(e) => setPartId(e.target.value as number)}
                label={t('part')}
              >
                {partsMini?.map((p) => (
                  <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label={t('quantity_received')}
              type="number"
              value={quantityReceived}
              onChange={(e) => setQuantityReceived(e.target.value)}
              required
              fullWidth
            />
            <TextField
              label={t('supplier')}
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              fullWidth
            />
            <Button
              variant="contained"
              onClick={handleCreate}
              disabled={submitting}
              startIcon={submitting ? <CircularProgress size="1rem" /> : null}
            >
              {t('save')}
            </Button>
          </Stack>
        </DialogContent>
      </Dialog>
    </Container>
  );
}

export default BEMPage;
