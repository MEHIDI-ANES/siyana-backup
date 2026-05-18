import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogContent,
  Divider,
  Grid,
  Stack,
  Typography
} from '@mui/material';
import PrintTwoToneIcon from '@mui/icons-material/PrintTwoTone';
import InterventionReport from '../../../../models/owns/interventionReport';

interface Props {
  report: InterventionReport;
  open: boolean;
  onClose: () => void;
  isAdmin: boolean;
}

export default function InterventionReportDetails({
  report,
  open,
  onClose,
  isAdmin
}: Props) {
  const formatDuration = (seconds: number): string => {
    if (!seconds) return '-';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h}h ${m}min`;
    return `${m}min`;
  };

  const formatDate = (dateStr: string): string => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('fr-FR');
  };

  const formatTime = (dateStr: string): string => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog fullWidth maxWidth="md" open={open} onClose={onClose}>
      <DialogContent sx={{ p: 4 }}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="flex-start"
          mb={3}
        >
          <Box>
            <Typography variant="h3" gutterBottom>
              RAPPORT D&apos;INTERVENTION
            </Typography>
            <Typography variant="h5" color="primary">
              ID: {report.customId}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Chip
              label={report.status === 'SUBMITTED' ? 'Soumis' : 'Brouillon'}
              color={report.status === 'SUBMITTED' ? 'success' : 'warning'}
            />
            {isAdmin && (
              <Button
                variant="outlined"
                startIcon={<PrintTwoToneIcon />}
                onClick={handlePrint}
                size="small"
              >
                Imprimer / PDF
              </Button>
            )}
          </Stack>
        </Stack>

        <Divider sx={{ mb: 3 }} />

        <Grid container spacing={2} mb={3}>
          <Grid item xs={12} sm={6}>
            <InfoRow
              label="Ordre de travail"
              value={
                report.workOrder?.customId || `#${report.workOrder?.id}` || '-'
              }
            />
          </Grid>
          {isAdmin && report.technician && (
            <Grid item xs={12} sm={6}>
              <InfoRow
                label="Technicien"
                value={`${report.technician.firstName} ${report.technician.lastName}`}
              />
            </Grid>
          )}
          {report.asset && (
            <Grid item xs={12} sm={6}>
              <InfoRow label="Équipement" value={report.asset.name} />
            </Grid>
          )}
          {report.location && (
            <Grid item xs={12} sm={6}>
              <InfoRow label="Localisation" value={report.location.name} />
            </Grid>
          )}
          <Grid item xs={12} sm={6}>
            <InfoRow label="Date" value={formatDate(report.createdAt)} />
          </Grid>
          {report.heureDeReprise && (
            <Grid item xs={12} sm={6}>
              <InfoRow
                label="Heure de reprise"
                value={formatTime(report.heureDeReprise)}
              />
            </Grid>
          )}
          {report.dureeIntervention > 0 && (
            <Grid item xs={12} sm={6}>
              <InfoRow
                label="Durée d'intervention"
                value={formatDuration(report.dureeIntervention)}
              />
            </Grid>
          )}
        </Grid>

        <Divider sx={{ mb: 3 }} />

        <Stack spacing={3}>
          <TextSection
            label="Description de la panne"
            value={report.descriptionPanne}
          />
          <TextSection
            label="Cause identifiée"
            value={report.causeIdentifiee}
          />
          <TextSection
            label="Action effectuée"
            value={report.actionEffectuee}
          />
          <TextSection label="Feedback" value={report.feedback} />
        </Stack>

        <Box mt={4} display="flex" justifyContent="flex-end">
          <Button variant="outlined" onClick={onClose}>
            Fermer
          </Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <Box>
      <Typography variant="subtitle2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body1">{value}</Typography>
    </Box>
  );
}

function TextSection({ label, value }: { label: string; value: string }) {
  return (
    <Box
      sx={{
        p: 2,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 1
      }}
    >
      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
        {label}
      </Typography>
      <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
        {value || '-'}
      </Typography>
    </Box>
  );
}
