
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import colors from '../../../constants/colors';
import spacing from '../../../constants/spacing';
import typography from '../../../constants/typography';

import CustomAlert from '../../../components/common/CustomAlert';
import { formatDate, formatMileage } from '../../../utils/reminderUtils';
import { formatCurrency } from '../../../utils/currencyUtils';

import {
  deleteServiceRecord,
} from '../../../services/serviceRecordService';




function DetailRow({ icon, label, value, isLast = false }) {
  const { t } = useTranslation();
  return (
    <View
      style={[
        styles.detailRow,
        !isLast && styles.detailRowBorder,
      ]}
    >
      <View style={styles.detailIcon}>
        <Ionicons
          name={icon}
          size={22}
          color={colors.primary}
        />
      </View>

      <View style={styles.detailContent}>
        <Text style={styles.detailLabel}>{label}</Text>

        <Text style={styles.detailValue}>
          {value !== null &&
          value !== undefined &&
          value !== ''
            ? String(value)
            : t('garage.notSpecified')}
        </Text>
      </View>
    </View>
  );
}

export default function ServiceDetailsScreen({ route, navigation }) {
  const { t } = useTranslation();
  const record = route.params?.record;
  const vehicle = route.params?.vehicle;

  const [deleting, setDeleting] = useState(false);

  const [alert, setAlert] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
    confirmText: t('common.understood'),
    cancelText: undefined,
    onConfirm: null,
  });

  const hideAlert = () => {
    setAlert((current) => ({
      ...current,
      visible: false,
    }));
  };

  const handleEdit = () => {
    if (deleting) return;

    navigation.navigate('ServiceForm', {
      vehicle,
      record,
    });
  };

  const handleDelete = async () => {
    if (deleting || !record?.id) return;

    hideAlert();
    setDeleting(true);

    try {
      await deleteServiceRecord(record.id);

      setAlert({
        visible: true,
        title: t('serviceDetails.deleteSuccess'),
        message: t('serviceDetails.deleteSuccessMessage'),
        type: 'success',
        confirmText: t('common.understood'),
        cancelText: undefined,
        onConfirm: () => {
          hideAlert();
          navigation.goBack();
        },
      });
    } catch (error) {
      console.error('Service record delete error:', error);

      setAlert({
        visible: true,
        title: t('serviceDetails.deleteError'),
        message:
          t('serviceDetails.deleteErrorMessage'),
        type: 'error',
        confirmText: t('common.understood'),
        cancelText: undefined,
        onConfirm: hideAlert,
      });
    } finally {
      setDeleting(false);
    }
  };

  const confirmDelete = () => {
    if (deleting || !record?.id) return;

    setAlert({
      visible: true,
      title: t('serviceDetails.deleteTitle'),
      message: t('serviceDetails.deleteConfirmation', {
        title: t('serviceCategories.' + record.category, {
          defaultValue: record.title,
        }),
      }),
      type: 'warning',
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      onConfirm: handleDelete,
    });
  };

  if (!record) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>
          {t('serviceDetails.notFound')}
        </Text>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>{t('common.back')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backIcon}
            onPress={() => navigation.goBack()}
            disabled={deleting}
          >
            <Ionicons
              name="arrow-back"
              size={24}
              color={colors.text}
            />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>
            {t('serviceDetails.title')}
          </Text>

          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.heroCard}>
          <View style={styles.heroIcon}>
            <Ionicons
              name="construct-outline"
              size={44}
              color={colors.primary}
            />
          </View>

          <Text style={styles.serviceTitle}>
            {t('serviceCategories.' + record.category, { defaultValue: record.title })}
          </Text>

          <Text style={styles.serviceDate}>
            {formatDate(record.service_date) || t('garage.notSpecified')}
          </Text>

          {vehicle && (
            <Text style={styles.vehicleName}>
              {vehicle.brand} {vehicle.model}
            </Text>
          )}
        </View>

        <Text style={styles.sectionTitle}>
          {t('serviceForm.information')}
        </Text>

        <View style={styles.detailsCard}>
          <DetailRow
            icon="calendar-outline"
            label={t('serviceDetails.date')}
            value={formatDate(record.service_date) || t('garage.notSpecified')}
          />

          <DetailRow
            icon="speedometer-outline"
            label={t('vehicleDetails.mileage')}
            value={formatMileage(record.mileage || 0)}
          />

          <DetailRow
            icon="cash-outline"
            label={t('serviceDetails.cost')}
            value={formatCurrency(record.cost)}
          />

          <DetailRow
            icon="business-outline"
            label={t('serviceDetails.workshop')}
            value={record.workshop}
            isLast
          />
        </View>

        <Text style={styles.sectionTitle}>
          {t('serviceForm.description')}
        </Text>

        <View style={styles.descriptionCard}>
          <Text style={styles.descriptionText}>
            {record.description || t('serviceDetails.noDescription')}
          </Text>
        </View>

        {record.notes ? (
          <>
            <Text style={styles.sectionTitle}>
              {t('serviceDetails.notes')}
            </Text>

            <View style={styles.descriptionCard}>
              <Text style={styles.descriptionText}>
                {record.notes}
              </Text>
            </View>
          </>
        ) : null}

        <TouchableOpacity
          style={styles.editButton}
          activeOpacity={0.85}
          onPress={handleEdit}
          disabled={deleting}
        >
          <Ionicons
            name="create-outline"
            size={22}
            color={colors.background}
          />

          <Text style={styles.editButtonText}>
            {t('serviceDetails.editService')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.deleteButton,
            deleting && styles.disabledButton,
          ]}
          activeOpacity={0.85}
          onPress={confirmDelete}
          disabled={deleting}
        >
          {deleting ? (
            <ActivityIndicator
              size="small"
              color="#EF5B64"
            />
          ) : (
            <Ionicons
              name="trash-outline"
              size={22}
              color="#EF5B64"
            />
          )}

          <Text style={styles.deleteButtonText}>
            {deleting
              ? t('serviceDetails.deleting')
              : t('serviceDetails.deleteService')}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <CustomAlert
        visible={alert.visible}
        title={alert.title}
        message={alert.message}
        type={alert.type}
        confirmText={alert.confirmText}
        cancelText={alert.cancelText}
        onConfirm={alert.onConfirm}
        onCancel={hideAlert}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },

  backIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerTitle: {
    flex: 1,
    textAlign: 'center',
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: '700',
  },

  headerSpacer: {
    width: 42,
  },

  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
  },

  heroIcon: {
    width: 84,
    height: 84,
    borderRadius: 22,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },

  serviceTitle: {
    color: colors.text,
    fontSize: typography.sizes.xl,
    fontWeight: '700',
    textAlign: 'center',
  },

  serviceDate: {
    color: colors.primary,
    fontSize: typography.sizes.md,
    marginTop: spacing.sm,
  },

  vehicleName: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    marginTop: spacing.sm,
  },

  sectionTitle: {
    color: colors.text,
    fontSize: typography.sizes.lg,
    fontWeight: '700',
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },

  detailsCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },

  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },

  detailRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  detailIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },

  detailContent: {
    flex: 1,
  },

  detailLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
  },

  detailValue: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: '600',
    marginTop: spacing.xs,
  },

  descriptionCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },

  descriptionText: {
    color: colors.text,
    fontSize: typography.sizes.md,
    lineHeight: 23,
  },

  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: spacing.lg,
    marginTop: spacing.xxl,
  },

  editButtonText: {
    color: colors.background,
    fontSize: typography.sizes.md,
    fontWeight: '700',
  },

  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(239, 91, 100, 0.10)',
    borderColor: '#EF5B64',
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: spacing.lg,
    marginTop: spacing.md,
  },

  deleteButtonText: {
    color: '#EF5B64',
    fontSize: typography.sizes.md,
    fontWeight: '700',
  },

  disabledButton: {
    opacity: 0.6,
  },

  errorText: {
    color: colors.text,
    fontSize: typography.sizes.md,
    textAlign: 'center',
    marginTop: spacing.xxxl,
  },

  backButton: {
    alignSelf: 'center',
    backgroundColor: colors.primary,
    padding: spacing.md,
    borderRadius: 10,
    marginTop: spacing.lg,
  },

  backButtonText: {
    color: colors.background,
    fontWeight: '700',
  },
});
