import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput
} from 'react-native';
import { Text, View } from '../../components/Themed';
import { RootStackScreenProps } from '../../types';
import { useTranslation } from 'react-i18next';
import { useContext, useState } from 'react';
import { CustomSnackBarContext } from '../../contexts/CustomSnackBarContext';
import { useDispatch } from '../../store';
import { changeWorkOrderStatus } from '../../slices/workOrder';
import api from '../../utils/api';
import { Button, Divider, useTheme } from 'react-native-paper';

export default function InterventionReportScreen({
  navigation,
  route
}: RootStackScreenProps<'InterventionReport'>) {
  const { workOrderId, workOrder } = route.params;
  const { t } = useTranslation();
  const { showSnackBar } = useContext(CustomSnackBarContext);
  const dispatch = useDispatch();
  const theme = useTheme();

  const [descriptionPanne, setDescriptionPanne] = useState('');
  const [causeIdentifiee, setCauseIdentifiee] = useState('');
  const [actionEffectuee, setActionEffectuee] = useState('');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, boolean>>({});

  const validate = (): boolean => {
    const newErrors: Record<string, boolean> = {};
    if (!descriptionPanne.trim()) newErrors.descriptionPanne = true;
    if (!causeIdentifiee.trim()) newErrors.causeIdentifiee = true;
    if (!actionEffectuee.trim()) newErrors.actionEffectuee = true;
    if (!feedback.trim()) newErrors.feedback = true;
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      showSnackBar('Veuillez remplir tous les champs obligatoires', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('intervention-reports', {
        workOrderId,
        descriptionPanne: descriptionPanne.trim(),
        causeIdentifiee: causeIdentifiee.trim(),
        actionEffectuee: actionEffectuee.trim(),
        feedback: feedback.trim()
      });
      await dispatch(changeWorkOrderStatus(workOrderId, { status: 'COMPLETE' }));
      showSnackBar("Rapport d'intervention soumis avec succès", 'success');
      navigation.navigate('Root');
    } catch (err: any) {
      showSnackBar(
        err?.message ?? "Erreur lors de la soumission du rapport",
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = [
    styles.input,
    { borderColor: theme.colors.outline, color: theme.colors.onSurface }
  ];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={[styles.container, { backgroundColor: theme.colors.background }]}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <Text style={[styles.title, { color: theme.colors.primary }]}>
          Rapport d&apos;Intervention
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
          Remplissez tous les champs avant de fermer l&apos;ordre de travail
        </Text>

        <Divider style={styles.divider} />

        {/* Work order info */}
        <View style={styles.infoBox}>
          <InfoRow label="Ordre de travail" value={workOrder?.customId ?? `#${workOrderId}`} />
          {workOrder?.asset?.name && (
            <InfoRow label="Équipement" value={workOrder.asset.name} />
          )}
          {workOrder?.location?.name && (
            <InfoRow label="Localisation" value={workOrder.location.name} />
          )}
        </View>

        <Divider style={styles.divider} />

        {/* Required fields */}
        <FieldBlock
          label="Description de la panne *"
          value={descriptionPanne}
          onChangeText={setDescriptionPanne}
          hasError={!!errors.descriptionPanne}
          inputStyle={inputStyle}
          labelColor={theme.colors.onSurface}
          errorColor={theme.colors.error}
        />

        <FieldBlock
          label="Cause identifiée *"
          value={causeIdentifiee}
          onChangeText={setCauseIdentifiee}
          hasError={!!errors.causeIdentifiee}
          inputStyle={inputStyle}
          labelColor={theme.colors.onSurface}
          errorColor={theme.colors.error}
        />

        <FieldBlock
          label="Action effectuée *"
          value={actionEffectuee}
          onChangeText={setActionEffectuee}
          hasError={!!errors.actionEffectuee}
          inputStyle={inputStyle}
          labelColor={theme.colors.onSurface}
          errorColor={theme.colors.error}
        />

        <FieldBlock
          label="Feedback *"
          value={feedback}
          onChangeText={setFeedback}
          hasError={!!errors.feedback}
          inputStyle={inputStyle}
          labelColor={theme.colors.onSurface}
          errorColor={theme.colors.error}
        />

        <Button
          mode="contained"
          onPress={handleSubmit}
          disabled={submitting}
          style={styles.submitButton}
          contentStyle={styles.submitContent}
          loading={submitting}
        >
          {submitting ? 'Envoi en cours...' : 'Soumettre le rapport'}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={styles.infoRow}>
      <Text style={[styles.infoLabel, { color: theme.colors.onSurfaceVariant }]}>
        {label}
      </Text>
      <Text style={[styles.infoValue, { color: theme.colors.onSurface }]}>
        {value}
      </Text>
    </View>
  );
}

interface FieldBlockProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  hasError: boolean;
  inputStyle: any[];
  labelColor: string;
  errorColor: string;
}

function FieldBlock({
  label,
  value,
  onChangeText,
  hasError,
  inputStyle,
  labelColor,
  errorColor
}: FieldBlockProps) {
  return (
    <View style={styles.fieldBlock}>
      <Text style={[styles.fieldLabel, { color: labelColor }]}>{label}</Text>
      <TextInput
        style={[
          ...inputStyle,
          hasError && { borderColor: errorColor }
        ]}
        value={value}
        onChangeText={onChangeText}
        multiline
        numberOfLines={3}
        textAlignVertical="top"
        placeholder="..."
        placeholderTextColor="#9CA3AF"
      />
      {hasError && (
        <Text style={[styles.errorText, { color: errorColor }]}>
          Champ requis
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  content: {
    padding: 16,
    paddingBottom: 40
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 4
  },
  subtitle: {
    fontSize: 13,
    marginBottom: 8
  },
  divider: {
    marginVertical: 12
  },
  infoBox: {
    gap: 8
  },
  infoRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start'
  },
  infoLabel: {
    fontSize: 13,
    width: 120,
    flexShrink: 0
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1
  },
  fieldBlock: {
    marginBottom: 16
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    minHeight: 80
  },
  errorText: {
    fontSize: 12,
    marginTop: 4
  },
  submitButton: {
    marginTop: 8,
    borderRadius: 8
  },
  submitContent: {
    paddingVertical: 6
  }
});
