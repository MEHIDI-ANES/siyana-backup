import {
  Box,
  Card,
  Chip,
  CircularProgress,
  Container,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector, useDispatch } from '../../../store';
import {
  getInterventionReports,
  getSingleInterventionReport
} from '../../../slices/interventionReport';
import useAuth from '../../../hooks/useAuth';
import { useParams, useNavigate } from 'react-router-dom';
import InterventionReportDetails from './Details';

export default function InterventionReports() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { interventionReportId } = useParams();
  const { user } = useAuth();

  const isAdmin =
    user?.role?.code === 'ADMIN' || user?.role?.code === 'LIMITED_ADMIN';

  const { interventionReports, loadingGet, singleReport } = useSelector(
    (state) => state.interventionReports
  );

  const [detailOpen, setDetailOpen] = useState(false);

  useEffect(() => {
    dispatch(getInterventionReports(isAdmin));
  }, [isAdmin]);

  useEffect(() => {
    if (interventionReportId) {
      const id = Number(interventionReportId);
      dispatch(getSingleInterventionReport(id));
      setDetailOpen(true);
    }
  }, [interventionReportId]);

  const handleRowClick = (id: number) => {
    navigate(`/app/intervention-reports/${id}`);
  };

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

  return (
    <Box sx={{ mt: 3 }}>
      <Container maxWidth="xl">
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          mb={3}
        >
          <Typography variant="h3">
            {isAdmin ? 'Rapports d\'Intervention' : 'Mes Rapports'}
          </Typography>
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
                    <TableCell>ID</TableCell>
                    {isAdmin && <TableCell>Technicien</TableCell>}
                    <TableCell>Ordre de travail</TableCell>
                    <TableCell>Équipement</TableCell>
                    {isAdmin && <TableCell>Localisation</TableCell>}
                    <TableCell>Date</TableCell>
                    {isAdmin && <TableCell>Heure de reprise</TableCell>}
                    {isAdmin && <TableCell>Durée</TableCell>}
                    <TableCell>Statut</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {interventionReports.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={isAdmin ? 9 : 5}
                        align="center"
                        sx={{ py: 4 }}
                      >
                        <Typography color="text.secondary">
                          Aucun rapport d&apos;intervention
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    interventionReports.map((report) => (
                      <TableRow
                        key={report.id}
                        hover
                        sx={{ cursor: 'pointer' }}
                        onClick={() => handleRowClick(report.id)}
                      >
                        <TableCell>
                          <Typography variant="body2" fontWeight="bold">
                            {report.customId}
                          </Typography>
                        </TableCell>
                        {isAdmin && (
                          <TableCell>
                            {report.technician
                              ? `${report.technician.firstName} ${report.technician.lastName}`
                              : '-'}
                          </TableCell>
                        )}
                        <TableCell>
                          {report.workOrder?.customId ||
                            `#${report.workOrder?.id}`}
                        </TableCell>
                        <TableCell>{report.asset?.name || '-'}</TableCell>
                        {isAdmin && (
                          <TableCell>{report.location?.name || '-'}</TableCell>
                        )}
                        <TableCell>{formatDate(report.createdAt)}</TableCell>
                        {isAdmin && (
                          <TableCell>
                            {formatTime(report.heureDeReprise)}
                          </TableCell>
                        )}
                        {isAdmin && (
                          <TableCell>
                            {formatDuration(report.dureeIntervention)}
                          </TableCell>
                        )}
                        <TableCell>
                          <Chip
                            label={
                              report.status === 'SUBMITTED'
                                ? 'Soumis'
                                : 'Brouillon'
                            }
                            color={
                              report.status === 'SUBMITTED'
                                ? 'success'
                                : 'warning'
                            }
                            size="small"
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Card>
      </Container>

      {singleReport && (
        <InterventionReportDetails
          report={singleReport}
          open={detailOpen}
          onClose={() => {
            setDetailOpen(false);
            navigate('/app/intervention-reports');
          }}
          isAdmin={isAdmin}
        />
      )}
    </Box>
  );
}
