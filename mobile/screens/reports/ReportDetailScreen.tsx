import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  View
} from 'react-native';
import { Divider, Text, useTheme } from 'react-native-paper';
import { useEffect, useState } from 'react';
import api from '../../utils/api';
import InterventionReport from '../../models/interventionReport';
import { RootStackScreenProps } from '../../types';

export default function ReportDetailScreen({
  route
}: RootStackScreenProps<'ReportDetail'>) {
  const theme = useTheme();
  const { id, report: reportProp } = route.params;
  const [report, setReport] = useState<InterventionReport | null>(reportProp ?? null);
  const [loading, setLoading] = useState(!reportProp);

  useEffect(() => {
    if (!reportProp) {
      api
        .get<InterventionReport>(`intervention-reports/${id}`)
        .then(setReport)
        .catch(() => setReport(null))
        .finally(() => setLoading(false));
    }
  }, [id, reportProp]);

  const statusColor = report?.status === 'SUBMITTED' ? '#16a34a' : '#6b7280';

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator color={theme.colors.primary} size="large" />
      </View>
    );
  }

  if (!report) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
        <Text>Rapport introuvable</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: theme.colors.primary }]}>
          {report.customId || `Rapport #${report.id}`}
        </Text>
        <View style={[styles.badge, { backgroundColor: statusColor }]}>
          <Text style={styles.badgeText}>
            {report.status === 'SUBMITTED' ? 'Soumis' : 'Brouillon'}
          </Text>
        </View>
      </View>

      <Divider style={styles.divider} />

      <Section label="Ordre de travail">
        {report.workOrder?.customId ?? `#${report.workOrder?.id ?? '—'}`}
      </Section>
      <Section label="Équipement">
        {report.asset?.name ?? '—'}
      </Section>
      <Section label="Localisation">
        {report.location?.name ?? report.workOrder?.location?.name ?? '—'}
      </Section>
      <Section label="Date">
        {report.createdAt
          ? new Date(report.createdAt).toLocaleDateString('fr-FR', {
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })
          : '—'}
      </Section>
      <Section label="Heure de reprise">
        {report.heureDeReprise
          ? new Date(report.heureDeReprise).toLocaleTimeString('fr-FR', {
              hour: '2-digit',
              minute: '2-digit'
            })
          : '—'}
      </Section>
      <Section label="Durée d'intervention">
        {report.dureeIntervention ? `${report.dureeIntervention} min` : '—'}
      </Section>

      <Divider style={styles.divider} />

      <MultilineSection label="Description de la panne">
        {report.descriptionPanne}
      </MultilineSection>
      <MultilineSection label="Cause identifiée">
        {report.causeIdentifiee}
      </MultilineSection>
      <MultilineSection label="Action effectuée">
        {report.actionEffectuee}
      </MultilineSection>
      <MultilineSection label="Feedback">
        {report.feedback}
      </MultilineSection>
    </ScrollView>
  );
}

function Section({ label, children }: { label: string; children: string }) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <Text style={[styles.label, { color: theme.colors.onSurfaceVariant }]}>
        {label}
      </Text>
      <Text style={[styles.value, { color: theme.colors.onSurface }]}>
        {children}
      </Text>
    </View>
  );
}

function MultilineSection({ label, children }: { label: string; children: string }) {
  const theme = useTheme();
  return (
    <View style={styles.block}>
      <Text style={[styles.blockLabel, { color: theme.colors.onSurfaceVariant }]}>
        {label}
      </Text>
      <View style={[styles.blockValue, { borderColor: theme.colors.outline }]}>
        <Text style={[styles.blockText, { color: theme.colors.onSurface }]}>
          {children || '—'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: 16, paddingBottom: 60 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4
  },
  title: { fontSize: 20, fontWeight: 'bold' },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12
  },
  badgeText: { color: 'white', fontSize: 12, fontWeight: '600' },
  divider: { marginVertical: 12 },
  row: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
    alignItems: 'flex-start'
  },
  label: { fontSize: 13, width: 140, flexShrink: 0 },
  value: { fontSize: 14, fontWeight: '600', flex: 1 },
  block: { marginBottom: 14 },
  blockLabel: { fontSize: 13, marginBottom: 6, fontWeight: '600' },
  blockValue: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10
  },
  blockText: { fontSize: 14, lineHeight: 20 }
});
