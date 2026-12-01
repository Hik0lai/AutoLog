import { useCallback, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import colors from '../../constants/colors';
import spacing from '../../constants/spacing';
import typography from '../../constants/typography';

import { useAuth } from '../../context/AuthContext';

import {
  getVehicleExpenses,
} from '../../services/expenseService';

import {
  getVehicleFuelConsumption,
} from '../../utils/fuelConsumptionUtils';

function formatNumber(value, decimals = 2) {
  return Number(value).toLocaleString('bg-BG', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function StatRow({ label, value, isLast }) {
  return (
    <View
      style={[
        styles.statRow,
        !isLast && styles.statRowBorder,
      ]}
    >
      <Text style={styles.statLabel}>
        {label}
      </Text>

      <Text style={styles.statValue}>
        {value}
      </Text>
    </View>
  );
}

function FuelCard({ consumption }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.iconContainer}>
          <Ionicons
            name="speedometer-outline"
            size={25}
            color={colors.primary}
          />
        </View>

        <Text style={styles.fuelTitle}>
          {consumption.fuelLabel}
        </Text>
      </View>

      <Text style={styles.averageLabel}>
        Среден разход
      </Text>

      <View style={styles.averageContainer}>
        <Text style={styles.averageValue}>
          {formatNumber(
            consumption.averageConsumption
          )}
        </Text>

        <Text style={styles.averageUnit}>
          {consumption.consumptionUnit}
        </Text>
      </View>

      <View style={styles.statistics}>
        <StatRow
          label="Последен измерен разход"
          value={
            `${formatNumber(
              consumption.latestConsumption
            )} ${consumption.consumptionUnit}`
          }
        />

        <StatRow
          label="Изминато разстояние"
          value={
            `${formatNumber(
              consumption.totalDistance,
              0
            )} км`
          }
        />

        <StatRow
          label="Изразходвано гориво"
          value={
            `${formatNumber(
              consumption.totalQuantity
            )} ${consumption.unit}`
          }
        />

        <StatRow
          label="Завършени интервали"
          value={consumption.intervalCount}
          isLast
        />
      </View>
    </View>
  );
}

export default function FuelConsumptionCard({
  vehicleId,
  primaryFuel,
  additionalFuel,
}) {
  const { user } = useAuth();

  const [consumptions, setConsumptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const isElectric = primaryFuel === 'electric';

  const isMultiFuel =
    primaryFuel === 'hybrid' ||
    Boolean(
      additionalFuel &&
      additionalFuel !== 'none'
    );

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadConsumption() {
        if (!vehicleId || !user?.id || isElectric) {
          setConsumptions([]);
          setLoading(false);
          setError(false);
          return;
        }

        try {
          setLoading(true);
          setError(false);
          setConsumptions([]);

          const expenses = await getVehicleExpenses(
            vehicleId,
            user.id
          );

          const result = getVehicleFuelConsumption(
            expenses || [],
            vehicleId
          );

          if (active) {
            setConsumptions(result);
          }
        } catch (error) {
          console.error(
            'Fuel consumption error:',
            error
          );

          if (active) {
            setError(true);
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      loadConsumption();

      return () => {
        active = false;
      };
    }, [
      vehicleId,
      user?.id,
      isElectric,
      retryCount,
    ])
  );

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>
        Разход на гориво
      </Text>

      {isElectric ? (
        <View style={styles.infoCard}>
          <Ionicons
            name="flash-outline"
            size={28}
            color={colors.primary}
          />

          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>
              Електрически автомобил
            </Text>

            <Text style={styles.infoDescription}>
              Изчисляването на средния разход на
              електроенергия все още не се поддържа.
            </Text>
          </View>
        </View>
      ) : loading ? (
        <View style={styles.infoCard}>
          <ActivityIndicator
            size="small"
            color={colors.primary}
          />

          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>
              Зареждане...
            </Text>

            <Text style={styles.infoDescription}>
              Изчисляване на средния разход.
            </Text>
          </View>
        </View>
      ) : error ? (
        <TouchableOpacity
          style={styles.infoCard}
          activeOpacity={0.85}
          onPress={() =>
            setRetryCount((current) => current + 1)
          }
        >
          <Ionicons
            name="alert-circle-outline"
            size={28}
            color={colors.danger}
          />

          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>
              Неуспешно зареждане
            </Text>

            <Text style={styles.infoDescription}>
              Натисни, за да опиташ отново.
            </Text>
          </View>

          <Ionicons
            name="refresh-outline"
            size={22}
            color={colors.primary}
          />
        </TouchableOpacity>
      ) : consumptions.length === 0 ? (
        <View style={styles.infoCard}>
          <View style={styles.iconContainer}>
            <Ionicons
              name="speedometer-outline"
              size={25}
              color={colors.primary}
            />
          </View>

          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>
              Недостатъчно данни
            </Text>

            <Text style={styles.infoDescription}>
              Добави поне две пълни зареждания
              от един и същ вид гориво с валиден
              километраж, за да изчислим средния
              разход.
            </Text>
          </View>
        </View>
      ) : (
        <>
          <View style={styles.cardsContainer}>
            {consumptions.map((consumption) => (
              <FuelCard
                key={consumption.fuelType}
                consumption={consumption}
              />
            ))}
          </View>

          <View style={styles.noteContainer}>
            <Ionicons
              name="information-circle-outline"
              size={19}
              color={colors.textSecondary}
            />

            <Text style={styles.noteText}>
              Разходът е изчислен по метода
              „пълен до пълен резервоар“.
              Включени са само завършените
              интервали.
            </Text>
          </View>

          {(isMultiFuel ||
            consumptions.length > 1) && (
            <View style={styles.noteContainer}>
              <Ionicons
                name="warning-outline"
                size={19}
                color={colors.warning}
              />

              <Text style={styles.noteText}>
                При използване на повече от един
                вид гориво стойностите са
                ориентировъчни, тъй като
                километражът е общ.
              </Text>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.xl,
  },

  sectionTitle: {
    color: colors.text,
    fontSize: typography.sizes.lg,
    fontWeight: '700',
    marginBottom: spacing.md,
  },

  cardsContainer: {
    gap: spacing.md,
  },

  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },

  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },

  fuelTitle: {
    color: colors.text,
    fontSize: typography.sizes.lg,
    fontWeight: '700',
  },

  averageLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
  },

  averageContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },

  averageValue: {
    color: colors.primary,
    fontSize: 36,
    fontWeight: '700',
  },

  averageUnit: {
    color: colors.textSecondary,
    fontSize: typography.sizes.md,
    fontWeight: '600',
  },

  statistics: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },

  statRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  statLabel: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
  },

  statValue: {
    color: colors.text,
    fontSize: typography.sizes.sm,
    fontWeight: '600',
    textAlign: 'right',
    flexShrink: 1,
  },

  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },

  infoContent: {
    flex: 1,
  },

  infoTitle: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: '700',
  },

  infoDescription: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    lineHeight: 20,
    marginTop: spacing.xs,
  },

  noteContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingHorizontal: spacing.xs,
  },

  noteText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    lineHeight: 18,
  },
});