import {
  Autocomplete,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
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
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from '../../../store';
import { approveBSM, createBSM, getBSMs, rejectBSM } from '../../../slices/bsm';
import BSM from '../../../models/owns/bsm';
import { CustomSnackBarContext } from '../../../contexts/CustomSnackBarContext';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import AddTwoToneIcon from '@mui/icons-material/AddTwoTone';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import dayjs from 'dayjs';
import { getUsersMini } from '../../../slices/user';
import { getPartsMini } from '../../../slices/part';
import useAuth from '../../../hooks/useAuth';
import api from '../../../utils/api';
import { PartMiniDTO } from '../../../models/owns/part';
import { UserMiniDTO } from '../../../models/user';

interface PartRow {
  partId: number | null;
  partName: string;
  barcode: string;
  available: number;
  quantityNeeded: number;
}

function BSMPage() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { bsms, loadingGet } = useSelector((state) => state.bsms);
  const { usersMini } = useSelector((state) => state.users);
  const { partsMini } = useSelector((state) => state.parts);
  const { showSnackBar } = useContext(CustomSnackBarContext);
  const { user } = useAuth();
  const [selectedBSM, setSelectedBSM] = useState<BSM | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [partDetails, setPartDetails] = useState<Record<number, { quantity: number; barcode: string }>>({});

  const [formTechnicianId, setFormTechnicianId] = useState<number | null>(null);
  const [partRows, setPartRows] = useState<PartRow[]>([
    { partId: null, partName: '', barcode: '', available: 0, quantityNeeded: 1 }
  ]);

  useEffect(() => {
    dispatch(getBSMs());
    dispatch(getUsersMini());
    dispatch(getPartsMini());
  }, []);

  const fetchPartDetail = async (partId: number) => {
    try {
      const part = await api.get<any>(`parts/${partId}`);
      setPartDetails((prev) => ({
        ...prev,
        [partId]: { quantity: part.quantity ?? 0, barcode: part.barcode ?? '' }
      }));
    } catch {}
  };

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

  const handleOpenCreate = () => {
    setFormTechnicianId(null);
    setPartRows([{ partId: null, partName: '', barcode: '', available: 0, quantityNeeded: 1 }]);
    setCreateOpen(true);
  };

  const handlePartSelect = async (index: number, part: PartMiniDTO | null) => {
    const rows = [...partRows];
    if (!part) {
      rows[index] = { ...rows[index], partId: null, partName: '', barcode: '', available: 0 };
    } else {
      rows[index] = { ...rows[index], partId: part.id, partName: part.name, barcode: '', available: 0 };
      setPartRows([...rows]);
      await fetchPartDetail(part.id);
    }
    setPartRows([...rows]);
  };

  useEffect(() => {
    setPartRows((prev) =>
      prev.map((r) =>
        r.partId && partDetails[r.partId]
          ? { ...r, barcode: partDetails[r.partId].barcode, available: partDetails[r.partId].quantity }
          : r
      )
    );
  }, [partDetails]);

  const handleCreate = async () => {
    if (!formTechnicianId) {
      showSnackBar('Veuillez sélectionner un technicien', 'error');
      return;
    }
    const validParts = partRows.filter((r) => r.partId && r.quantityNeeded > 0);
    if (validParts.length === 0) {
      showSnackBar('Veuillez ajouter au moins une pièce', 'error');
      return;
    }
    setCreating(true);
    try {
      await dispatch(
        createBSM({
          workOrderId: null,
          technicianId: formTechnicianId,
          parts: validParts.map((r) => ({ partId: r.partId!, quantityNeeded: r.quantityNeeded }))
        })
      );
      showSnackBar('BSM créé avec succès', 'success');
      setCreateOpen(false);
    } catch (err: any) {
      let msg = t('error_occurred');
      try { msg = JSON.parse(err?.message)?.message ?? msg; } catch {}
      showSnackBar(msg, 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Container maxWidth="xl">
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3, mt: 2 }}>
        <Typography variant="h3">{t('bsm_title') || 'Bons de Sortie Magasin'}</Typography>
        {user.role.code === 'WAREHOUSE_MANAGER' && (
          <Button
            variant="contained"
            startIcon={<AddTwoToneIcon />}
            onClick={handleOpenCreate}
          >
            + BSM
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
                      <Typography color="textSecondary">{t('no_bsm_found') || 'Aucun BSM trouvé'}</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  bsms.map((bsm) => (
                    <TableRow key={bsm.id} hover>
                      <TableCell><strong>{bsm.customId}</strong></TableCell>
                      <TableCell>{dayjs(bsm.date).format('DD/MM/YYYY')}</TableCell>
                      <TableCell>
                        {bsm.workOrder ? (bsm.workOrder.customId || `#${bsm.workOrder.id}`) : '-'}
                      </TableCell>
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

      {/* Detail Dialog */}
      {selectedBSM && (
        <Dialog open={detailOpen} onClose={() => setDetailOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>
            <Typography variant="h4">BON DE SORTIE MAGASIN — N° {selectedBSM.customId}</Typography>
          </DialogTitle>
          <DialogContent dividers>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Typography variant="caption" color="textSecondary">{t('date')}</Typography>
                <Typography>{dayjs(selectedBSM.date).format('DD/MM/YYYY')}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="textSecondary">{t('work_order')}</Typography>
                <Typography>
                  {selectedBSM.workOrder
                    ? (selectedBSM.workOrder.customId || `#${selectedBSM.workOrder.id}`)
                    : '-'}
                </Typography>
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

            <Typography variant="h6" gutterBottom>PIÈCES SORTIES</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Désignation</TableCell>
                  <TableCell>Code</TableCell>
                  <TableCell>Qté émise</TableCell>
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

      {/* Manual Create Dialog */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Typography variant="h4">Nouveau Bon de Sortie Magasin</Typography>
        </DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={12} sm={6}>
              <Autocomplete
                options={usersMini as UserMiniDTO[]}
                // @ts-ignore
                getOptionLabel={(u: UserMiniDTO) => `${u.firstName} ${u.lastName}`}
                // @ts-ignore
                onChange={(_, val: UserMiniDTO | null) => setFormTechnicianId(val?.id ?? null)}
                renderInput={(params) => (
                  <TextField {...params} label="Technicien *" size="small" fullWidth />
                )}
              />
            </Grid>
          </Grid>

          <Divider sx={{ my: 2 }} />
          <Typography variant="h6" gutterBottom>Pièces à émettre</Typography>

          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Pièce</TableCell>
                <TableCell>Code</TableCell>
                <TableCell>Stock dispo.</TableCell>
                <TableCell>Qté à émettre</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {partRows.map((row, index) => (
                <TableRow key={index}>
                  <TableCell sx={{ minWidth: 220 }}>
                    <Autocomplete
                      options={partsMini as PartMiniDTO[]}
                      // @ts-ignore
                      getOptionLabel={(p: PartMiniDTO) => p.name}
                      size="small"
                      // @ts-ignore
                      onChange={(_, val: PartMiniDTO | null) => handlePartSelect(index, val)}
                      renderInput={(params) => <TextField {...params} placeholder="Sélectionner pièce" />}
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="textSecondary">
                      {row.barcode || '-'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography
                      variant="body2"
                      color={row.partId && row.available < row.quantityNeeded ? 'error' : 'textPrimary'}
                    >
                      {row.partId ? (partDetails[row.partId]?.quantity ?? '…') : '-'}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ width: 120 }}>
                    <TextField
                      type="number"
                      size="small"
                      inputProps={{ min: 1 }}
                      value={row.quantityNeeded}
                      onChange={(e) => {
                        const rows = [...partRows];
                        rows[index] = { ...rows[index], quantityNeeded: Number(e.target.value) };
                        setPartRows(rows);
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <IconButton
                      size="small"
                      onClick={() => setPartRows(partRows.filter((_, i) => i !== index))}
                      disabled={partRows.length === 1}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Button
            size="small"
            sx={{ mt: 1 }}
            onClick={() =>
              setPartRows([...partRows, { partId: null, partName: '', barcode: '', available: 0, quantityNeeded: 1 }])
            }
          >
            + Ajouter pièce
          </Button>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)} disabled={creating}>
            Annuler
          </Button>
          <Button
            variant="contained"
            onClick={handleCreate}
            disabled={creating}
            startIcon={creating ? <CircularProgress size="1rem" /> : null}
          >
            Créer BSM
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

export default BSMPage;
