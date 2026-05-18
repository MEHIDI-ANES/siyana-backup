import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  TextField,
  Typography
} from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch } from '../../../../store';
import { createInterventionReport } from '../../../../slices/interventionReport';
import WorkOrder from '../../../../models/owns/workOrder';
import { useContext } from 'react';
import { CustomSnackBarContext } from '../../../../contexts/CustomSnackBarContext';
import { getErrorMessage } from '../../../../utils/api';

interface Props {
  open: boolean;
  workOrder: WorkOrder;
}

export default function InterventionReportModal({ open, workOrder }: Props) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { showSnackBar } = useContext(CustomSnackBarContext);

  const [descriptionPanne, setDescriptionPanne] = useState('');
  const [causeIdentifiee, setCauseIdentifiee] = useState('');
  const [actionEffectuee, setActionEffectuee] = useState('');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (submitted) return null;

  const isValid =
    descriptionPanne.trim() &&
    causeIdentifiee.trim() &&
    actionEffectuee.trim() &&
    feedback.trim();

  const handleSubmit = () => {
    if (!isValid) return;
    setSubmitting(true);
    dispatch(
      createInterventionReport({
        workOrderId: workOrder.id,
        descriptionPanne: descriptionPanne.trim(),
        causeIdentifiee: causeIdentifiee.trim(),
        actionEffectuee: actionEffectuee.trim(),
        feedback: feedback.trim()
      })
    )
      .then(() => {
        showSnackBar('Rapport d\'intervention soumis avec succès', 'success');
        setSubmitted(true);
      })
      .catch((err) => showSnackBar(getErrorMessage(err), 'error'))
      .finally(() => setSubmitting(false));
  };

  return (
    <Dialog
      fullWidth
      maxWidth="md"
      open={open && !submitted}
      onClose={() => {}}
      disableEscapeKeyDown
    >
      <DialogTitle sx={{ p: 3 }}>
        <Typography variant="h3" gutterBottom>
          Rapport d&apos;Intervention
        </Typography>
        <Typography variant="subtitle2" color="text.secondary">
          Veuillez compléter le rapport avant de fermer l&apos;ordre de travail
        </Typography>
      </DialogTitle>
      <DialogContent dividers sx={{ p: 3 }}>
        <Grid container spacing={2} mb={3}>
          <Grid item xs={12} sm={6}>
            <Typography variant="subtitle2" color="text.secondary">
              Ordre de travail
            </Typography>
            <Typography variant="body1" fontWeight="bold">
              {workOrder.customId || `#${workOrder.id}`}
            </Typography>
          </Grid>
          {workOrder.asset && (
            <Grid item xs={12} sm={6}>
              <Typography variant="subtitle2" color="text.secondary">
                Équipement
              </Typography>
              <Typography variant="body1">{workOrder.asset.name}</Typography>
            </Grid>
          )}
          {workOrder.location && (
            <Grid item xs={12} sm={6}>
              <Typography variant="subtitle2" color="text.secondary">
                Localisation
              </Typography>
              <Typography variant="body1">{workOrder.location.name}</Typography>
            </Grid>
          )}
        </Grid>

        <Divider sx={{ mb: 3 }} />

        <Grid container spacing={3}>
          <Grid item xs={12}>
            <TextField
              label="Description de la panne *"
              fullWidth
              multiline
              rows={3}
              value={descriptionPanne}
              onChange={(e) => setDescriptionPanne(e.target.value)}
              error={!descriptionPanne.trim() && submitting}
              helperText={
                !descriptionPanne.trim() && submitting ? 'Champ requis' : ''
              }
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              label="Cause identifiée *"
              fullWidth
              multiline
              rows={3}
              value={causeIdentifiee}
              onChange={(e) => setCauseIdentifiee(e.target.value)}
              error={!causeIdentifiee.trim() && submitting}
              helperText={
                !causeIdentifiee.trim() && submitting ? 'Champ requis' : ''
              }
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              label="Action effectuée *"
              fullWidth
              multiline
              rows={3}
              value={actionEffectuee}
              onChange={(e) => setActionEffectuee(e.target.value)}
              error={!actionEffectuee.trim() && submitting}
              helperText={
                !actionEffectuee.trim() && submitting ? 'Champ requis' : ''
              }
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              label="Feedback *"
              fullWidth
              multiline
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              error={!feedback.trim() && submitting}
              helperText={
                !feedback.trim() && submitting ? 'Champ requis' : ''
              }
            />
          </Grid>
        </Grid>

        <Box mt={3} display="flex" justifyContent="flex-end" gap={2}>
          <Button
            variant="contained"
            color="primary"
            size="large"
            onClick={handleSubmit}
            disabled={submitting}
            startIcon={submitting ? <CircularProgress size={16} /> : null}
          >
            {submitting ? 'Envoi en cours...' : 'Soumettre le rapport'}
          </Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
}
