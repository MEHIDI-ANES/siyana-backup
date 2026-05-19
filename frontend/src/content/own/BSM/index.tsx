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
  Divider,
  Grid,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography
} from '@mui/material';
import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from '../../../store';
import { approveBSM, getBSMs, rejectBSM } from '../../../slices/bsm';
import BSM from '../../../models/owns/bsm';
import { CustomSnackBarContext } from '../../../contexts/CustomSnackBarContext';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import dayjs from 'dayjs';

function BSMPage() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { bsms, loadingGet } = useSelector((state) => state.bsms);
  const { showSnackBar } = useContext(CustomSnackBarContext);
  const [selectedBSM, setSelectedBSM] = useState<BSM | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    dispatch(getBSMs());
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APPROVED': return 'success';
      case 'REJECTED': return 'error';
      default: return 'warning';
    }
  };

  const handleApprove = async (id: number) => {
    setActionLoading(true);
    try {
      await dispatch(approveBSM(id));
      showSnackBar(t('bsm_approved_success'), 'success');
      setDetailOpen(false);
    } catch (err: any) {
      const msg = err?.message ? JSON.parse(err.message)?.message : t('error_occurred');
      showSnackBar(msg, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (id: number) => {
    setActionLoading(true);
    try {
      await dispatch(rejectBSM(id));
      showSnackBar(t('bsm_rejected_success'), 'success');
      setDetailOpen(false);
    } catch (err: any) {
      showSnackBar(t('error_occurred'), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <Container maxWidth="xl">
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3, mt: 2 }}>
        <Typography variant="h3">{t('bsm_title')}</Typography>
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
                  <TableCell>{t('work_order')}</TableCell>
                  <TableCell>{t('technician')}</TableCell>
                  <TableCell>{t('parts')}</TableCell>
                  <TableCell>{t('status')}</TableCell>
                  <TableCell>{t('actions')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {bsms.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center">
                      <Typography color="textSecondary">{t('no_bsm_found')}</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  bsms.map((bsm) => (
                    <TableRow key={bsm.id} hover>
                      <TableCell><strong>{bsm.customId}</strong></TableCell>
                      <TableCell>{dayjs(bsm.date).format('DD/MM/YYYY')}</TableCell>
                      <TableCell>{bsm.workOrder?.customId || `#${bsm.workOrder?.id}`}</TableCell>
                      <TableCell>
                        {bsm.technician ? `${bsm.technician.firstName} ${bsm.technician.lastName}` : '-'}
                      </TableCell>
                      <TableCell>{bsm.parts?.length || 0}</TableCell>
                      <TableCell>
                        <Chip
                          label={t(bsm.status.toLowerCase())}
                          color={getStatusColor(bsm.status) as any}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={1}>
                          <Tooltip title={t('details')}>
                            <IconButton
                              size="small"
                              onClick={() => { setSelectedBSM(bsm); setDetailOpen(true); }}
                            >
                              <InfoOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          {bsm.status === 'PENDING' && (
                            <>
                              <Tooltip title={t('approve')}>
                                <IconButton
                                  size="small"
                                  color="success"
                                  onClick={() => handleApprove(bsm.id)}
                                  disabled={actionLoading}
                                >
                                  <CheckCircleOutlineIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title={t('reject')}>
                                <IconButton
                                  size="small"
                                  color="error"
                                  onClick={() => handleReject(bsm.id)}
                                  disabled={actionLoading}
                                >
                                  <CancelOutlinedIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {selectedBSM && (
        <Dialog open={detailOpen} onClose={() => setDetailOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>
            <Typography variant="h4">BSM N° {selectedBSM.customId}</Typography>
          </DialogTitle>
          <DialogContent dividers>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Typography variant="caption" color="textSecondary">{t('date')}</Typography>
                <Typography>{dayjs(selectedBSM.date).format('DD/MM/YYYY')}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="textSecondary">{t('work_order')}</Typography>
                <Typography>{selectedBSM.workOrder?.customId || `#${selectedBSM.workOrder?.id}`}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="textSecondary">{t('technician')}</Typography>
                <Typography>
                  {selectedBSM.technician
                    ? `${selectedBSM.technician.firstName} ${selectedBSM.technician.lastName}`
                    : '-'}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="textSecondary">{t('status')}</Typography>
                <Box>
                  <Chip
                    label={t(selectedBSM.status.toLowerCase())}
                    color={getStatusColor(selectedBSM.status) as any}
                    size="small"
                  />
                </Box>
              </Grid>
            </Grid>

            <Divider sx={{ my: 2 }} />

            <Typography variant="h6" gutterBottom>{t('parts')}</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('part_name')}</TableCell>
                  <TableCell>{t('code')}</TableCell>
                  <TableCell>{t('quantity_needed')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {selectedBSM.parts?.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{p.part?.name}</TableCell>
                    <TableCell>{p.part?.barcode || '-'}</TableCell>
                    <TableCell>{p.quantityNeeded}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {selectedBSM.status === 'PENDING' && (
              <Stack direction="row" spacing={2} justifyContent="flex-end" sx={{ mt: 3 }}>
                <Button
                  variant="contained"
                  color="success"
                  onClick={() => handleApprove(selectedBSM.id)}
                  disabled={actionLoading}
                  startIcon={actionLoading ? <CircularProgress size="1rem" /> : null}
                >
                  {t('approve')}
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                  onClick={() => handleReject(selectedBSM.id)}
                  disabled={actionLoading}
                >
                  {t('reject')}
                </Button>
              </Stack>
            )}
          </DialogContent>
        </Dialog>
      )}
    </Container>
  );
}

export default BSMPage;
