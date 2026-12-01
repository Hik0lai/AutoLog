import { useCallback, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import {
  useNavigation,
  useFocusEffect,
} from '@react-navigation/native';

import colors from '../../constants/colors';
import spacing from '../../constants/spacing';
import typography from '../../constants/typography';

import { useAuth } from '../../context/AuthContext';
import { getRecentActivities } from '../../services/activityService';

const expenseCategories = {
  fuel: {
    label: 'Зареждане на гориво',
    icon: 'speedometer-outline',
    color: '#22C55E',
  },
  repairs: {
    label: 'Ремонти и обслужване',
    icon: 'construct-outline',
    color: '#3B82F6',
  },
  consumables: {
    label: 'Консумативи',
    icon: 'cube-outline',
    color: '#06B6D4',
  },
  insurance: {
    label: 'Застраховки',
    icon: 'shield-checkmark-outline',
    color: '#A855F7',
  },
  fees: {
    label: 'Данъци и такси',
    icon: 'cash-outline',
    color: '#F59E0B',
  },
  vignette: {
    label: 'Винетка',
    icon: 'ticket-outline',
    color: '#F59E0B',
  },
  inspection: {
    label: 'Технически преглед',
    icon: 'clipboard-outline',
    color: '#06B6D4',
  },
  parking: {
    label: 'Паркинг',
    icon: 'car-outline',
    color: '#F59E0B',
  },
  car_wash: {
    label: 'Автомивка',
    icon: 'water-outline',
    color: '#38BDF8',
  },
  other: {
    label: 'Друг разход',
    icon: 'wallet-outline',
    color: '#94A3B8',
  },
};

function formatMoney(value) {
  return new Intl.NumberFormat('bg-BG', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDate(date) {
  if (!date) return '';

  const [year, month, day] = date.split('-');

  return `${day}.${month}.${year}`;
}

function getActivityAppearance(activity) {
  if (activity.source === 'service') {
    return {
      label: activity.title || 'Обслужване',
      icon: 'construct-outline',
      color: colors.primary,
    };
  }

  return (
    expenseCategories[activity.category] ||
    expenseCategories.other
  );
}

function ActivityCard({ activity, onPress }) {
  const appearance = getActivityAppearance(activity);

  const vehicleName = activity.vehicle
    ? `${activity.vehicle.brand} ${activity.vehicle.model}`
    : 'Автомобил';

  return (
    <TouchableOpacity
      style={styles.activityCard}
      activeOpacity={0.85}
      onPress={onPress}
      accessibilityRole="button"
    >
      <View style={styles.activityIcon}>
        <Ionicons
          name={appearance.icon}
          size={24}
          color={appearance.color}
        />
      </View>

      <View style={styles.activityContent}>
        <Text
          style={styles.activityTitle}
          numberOfLines={2}
        >
          {appearance.label}
        </Text>

        <Text
          style={styles.vehicleName}
          numberOfLines={1}
        >
          {vehicleName}

          {activity.vehicle?.registration_number
            ? ` · ${activity.vehicle.registration_number}`
            : ''}
        </Text>

        <Text style={styles.activityDate}>
          {formatDate(activity.date)}
        </Text>
      </View>

      <View style={styles.amountContainer}>
        <Text style={styles.activityAmount}>
          {formatMoney(activity.amount)}
        </Text>

        <Text style={styles.sourceLabel}>
          {activity.source === 'service'
            ? 'Обслужване'
            : 'Разход'}
        </Text>
      </View>

      <Ionicons
        name="chevron-forward"
        size={18}
        color={colors.textSecondary}
      />
    </TouchableOpacity>
  );
}

export default function RecentActivity() {
  const navigation = useNavigation();
  const { user } = useAuth();

  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadActivities = useCallback(async () => {
    if (!user?.id) {
      setActivities([]);
      setLoading(false);
      setError(false);
      return;
    }

    try {
      setLoading(true);
      setError(false);

      const data = await getRecentActivities(
        user.id,
        5
      );

      setActivities(data || []);
    } catch (error) {
      console.error(
        'Recent activities error:',
        error
      );

      setError(true);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      loadActivities();
    }, [loadActivities])
  );

  const openActivity = (activity) => {
    if (activity.source === 'service') {
      navigation.navigate('Гараж', {
        screen: 'ServiceDetails',
        params: {
          record: activity.record,
          vehicle: activity.vehicle,
        },
        initial: false,
      });

      return;
    }

    navigation.navigate('Разходи', {
      screen: 'ExpenseDetails',
      params: {
        expenseId: activity.id,
      },
      initial: false,
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>
        Последна активност
      </Text>

      {loading ? (
        <View style={styles.infoCard}>
          <ActivityIndicator
            size="small"
            color={colors.primary}
            style={styles.loader}
          />

          <View style={styles.activityContent}>
            <Text style={styles.activityTitle}>
              Зареждане...
            </Text>

            <Text style={styles.infoDescription}>
              Зареждане на последните дейности.
            </Text>
          </View>
        </View>
      ) : error ? (
        <TouchableOpacity
          style={styles.infoCard}
          activeOpacity={0.85}
          onPress={loadActivities}
        >
          <View style={styles.activityIcon}>
            <Ionicons
              name="alert-circle-outline"
              size={24}
              color={colors.danger}
            />
          </View>

          <View style={styles.activityContent}>
            <Text style={styles.activityTitle}>
              Неуспешно зареждане
            </Text>

            <Text style={styles.infoDescription}>
              Натисни, за да опиташ отново.
            </Text>
          </View>

          <Ionicons
            name="refresh-outline"
            size={21}
            color={colors.primary}
          />
        </TouchableOpacity>
      ) : activities.length === 0 ? (
        <View style={styles.infoCard}>
          <View style={styles.activityIcon}>
            <Ionicons
              name="time-outline"
              size={24}
              color={colors.primary}
            />
          </View>

          <View style={styles.activityContent}>
            <Text style={styles.activityTitle}>
              Все още няма дейности
            </Text>

            <Text style={styles.infoDescription}>
              Последните обслужвания и разходи
              ще се показват тук.
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.activitiesContainer}>
          {activities.map((activity) => (
            <ActivityCard
              key={activity.uniqueKey}
              activity={activity}
              onPress={() => openActivity(activity)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },

  sectionTitle: {
    color: colors.text,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.md,
  },

  activitiesContainer: {
    gap: spacing.sm,
  },

  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },

  activityIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },

  activityContent: {
    flex: 1,
    marginRight: spacing.sm,
  },

  activityTitle: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
  },

  vehicleName: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    marginTop: spacing.xs,
  },

  activityDate: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    marginTop: spacing.xs,
  },

  amountContainer: {
    alignItems: 'flex-end',
    marginRight: spacing.xs,
    flexShrink: 1,
    maxWidth: '34%',
  },

  activityAmount: {
    color: colors.text,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    textAlign: 'right',
  },

  sourceLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    marginTop: spacing.xs,
  },

  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },

  infoDescription: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    marginTop: spacing.xs,
    lineHeight: 20,
  },

  loader: {
    width: 44,
    marginRight: spacing.md,
  },
});