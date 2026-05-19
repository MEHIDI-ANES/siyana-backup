import {
  Box,
  Button,
  Card,
  Chip,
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
  Tooltip,
  Typography
} from '@mui/material';
import AddTwoToneIcon from '@mui/icons-material/AddTwoTone';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from '../../../store';
import {
  approveBonCommande,
  createBonCommande,
  getBonCommandes,
  rejectBonCommande
} from '../../../slices/bonCommande';
import { getPartsMini } from '../../../slices/part';
import { CustomSnackBarContext } from '../../../contexts/CustomSnackBarContext';
import useAuth from '../../../hooks/useAuth';
import { PermissionEntity } from '../../../models/owns/role';
import dayjs from 'dayjs';

function BonCommandePage() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { hasViewPermission, user } = useAuth();
  const { bonCommandes, loadingGet } = useSelector((state) => state.bonCommandes);
  const { partsMini } = useSelector((state) => state.parts);
  const { showSnackBar } = useContext(CustomSnackBarContext);
  const [createOpen, setCreateOpen] = useState(false);
  const [partId, setPartId] = useState<number | ''>('');
  const [quantityRequested, setQuantityRequested] = useState<string>('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const isAdmin = hasViewPermission(PermissionEntity.SETTINGS);
  const isWarehouseManager = user?.role?.code === 'WAREHOUSE_MANAGER';

  useEffect(() => {
    dispatch(getBonCommandes());
    if (isWarehouseManager) dispatch(getPartsMini());
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APPROVED': return 'success';
      case 'REJECTED': return 'error';
      default: return 'warning';
    }
  };

  const handleCreate = async () => {
    if (!partId || !quantityRequested) {
      showSnackBar(t('required_fields'), 'error');
      return;
    }
    setSubmitting(true);
    try {
      await dispatch(createBonCommande({
        partId: partId as number,
        quantityRequested: parseFloat(quantityRequested),
        reason
      }));
      showSnackBar(t('bon_commande_created_success'), 'success');
      setCreateOpen(false);
      setPartId('');
      setQuantityRequested('');
      setReason('');
    } catch {
      showSnackBar(t('error_occurred'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (id: number) => {
    setActionLoading(id);
    try {
      await dispatch(approveBonCommande(id));
      showSnackBar(t('bon_commande_approved'), 'success');
    } catch {
      showSnackBar(t('error_occurred'), 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id: number) => {
    setActionLoading(id);
    try {
      await dispatch(rejectBonCommande(id));
      showSnackBar(t('bon_commande_rejected'), 'success');
    } catch {
      showSnackBar(t('error_occurred'), 'error');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <Container maxWidth="xl">
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3, mt: 2 }}>
        <Typography variant="h3">{t('bon_commande_title')}</Typography>
        {isWarehouseManager && (
          <Button variant="contained" startIcon={<AddTwoToneIcon />} onClick={() => setCreateOpen(true)}>
            {t('create_bon_commande')}
          </Button>
        )}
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
                  <TableCell>{t('quantity_requested')}</TableCell>
                  <TableCell>{t('reason')}</TableCell>
                  <TableCell>{t('status')}</TableCell>
                  {isAdmin && <TableCell>{t('actions')}</TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {bonCommandes.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={isAdmin ? 8 : 7} align="center">
                      <Typography color="textSecondary">{t('no_bon_commande_found')}</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  bonCommandes.map((bc) => (
                    <TableRow key={bc.id} hover>
                      <TableCell><strong>{bc.customId}</strong></TableCell>
                      <TableCell>{dayjs(bc.date).format('DD/MM/YYYY')}</TableCell>
                      <TableCell>{bc.part?.name}</TableCell>
                      <TableCell>{bc.part?.barcode || '-'}</TableCell>
                      <TableCell>{bc.quantityRequested}</TableCell>
                      <TableCell>{bc.reason || '-'}</TableCell>
                      <TableCell>
                        <Chip
                          label={t(bc.status.toLowerCase())}
                          color={getStatusColor(bc.status) as any}
                          size="small"
                        />
                      </TableCell>
                      {isAdmin && (
                        <TableCell>
                          {bc.status === 'PENDING' && (
                            <Stack direction="row" spacing={1}>
                              <Tooltip title={t('approve')}>
                                <span>
                                  <Button
                                    size="small"
                                    variant="contained"
                                    color="success"
                                    onClick={() => handleApprove(bc.id)}
                                    disabled={actionLoading === bc.id}
                                    startIcon={actionLoading === bc.id ? <CircularProgress size="0.8rem" /> : <CheckCircleOutlineIcon />}
                                  >
                                    {t('approve')}
                                  </Button>
                                </span>
                              </Tooltip>
                              <Tooltip title={t('reject')}>
                                <span>
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    color="error"
                                    onClick={() => handleReject(bc.id)}
                                    disabled={actionLoading === bc.id}
                                    startIcon={<CancelOutlinedIcon />}
                                  >
                                    {t('reject')}
                                  </Button>
                                </span>
                              </Tooltip>
                            </Stack>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {isWarehouseManager && (
        <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>
            <Typography variant="h4">{t('create_bon_commande')}</Typography>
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
                label={t('quantity_requested')}
                type="number"
                value={quantityRequested}
                onChange={(e) => setQuantityRequested(e.target.value)}
                required
                fullWidth
              />
              <TextField
                label={t('reason')}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                fullWidth
                multiline
                rows={2}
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
      )}
    </Container>
  );
}

export default BonCommandePage;
