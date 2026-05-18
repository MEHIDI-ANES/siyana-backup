import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View
} from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { useCallback, useEffect, useState } from 'react';
import api from '../../utils/api';
import InterventionReport from '../../models/interventionReport';
import { RootStackScreenProps } from '../../types';

export default function MyReportsScreen({
  navigation
}: RootStackScreenProps<'MyReports'>) {
  const theme = useTheme();
  const [reports, setReports] = useState<InterventionReport[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<InterventionReport[]>('intervention-reports/my');
      setReports(data);
    } catch {
      setReports([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const statusColor = (status: string) =>
    status === 'SUBMITTED' ? '#16a34a' : '#6b7280';

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.primary} size="large" />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={fetchReports}
              colors={[theme.colors.primary]}
            />
          }
        >
          {reports.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: theme.colors.surface }]}>
              <Text variant="titleMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                Aucun rapport trouvé
              </Text>
            </View>
          ) : (
            reports.map((report) => (
              <TouchableOpacity
                key={report.id}
                onPress={() =>
                  navigation.push('ReportDetail', { id: report.id, report })
                }
              >
                <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
                  <View style={styles.cardHeader}>
                    <Text variant="titleSmall" style={[styles.id, { color: theme.colors.primary }]}>
                      {report.customId || `#${report.id}`}
                    </Text>
                    <View style={[styles.badge, { backgroundColor: statusColor(report.status) }]}>
                      <Text style={styles.badgeText}>
                        {report.status === 'SUBMITTED' ? 'Soumis' : 'Brouillon'}
                      </Text>
                    </View>
                  </View>
                  <Text variant="bodyMedium" style={{ color: theme.colors.onSurface }}>
                    OT: {report.workOrder?.customId ?? `#${report.workOrder?.id ?? '—'}`}
                  </Text>
                  {report.asset?.name && (
                    <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                      Équipement: {report.asset.name}
                    </Text>
                  )}
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    Date: {report.createdAt
                      ? new Date(report.createdAt).toLocaleDateString('fr-FR')
                      : '—'}
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { padding: 12, paddingBottom: 100 },
  emptyCard: {
    padding: 20,
    borderRadius: 10,
    alignItems: 'center'
  },
  card: {
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    gap: 4,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 }
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4
  },
  id: { fontWeight: 'bold' },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12
  },
  badgeText: {
    color: 'white',
    fontSize: 11,
    fontWeight: '600'
  }
});
