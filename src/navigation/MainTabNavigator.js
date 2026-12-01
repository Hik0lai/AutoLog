import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import DashboardScreen from '../screens/DashboardScreen';
import GarageStackNavigator from './GarageStackNavigator';
import RemindersStackNavigator from './RemindersStackNavigator';
import ExpensesStackNavigator from './ExpensesStackNavigator';
import ProfileScreen from '../screens/ProfileScreen';

import colors from '../constants/colors';

const Tab = createBottomTabNavigator();

export default function MainTabNavigator() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,

        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,

        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 65 + insets.bottom,
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 8),
        },

        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },

        tabBarIcon: ({ color, size }) => {
          let iconName;

          switch (route.name) {
            case 'Начало':
              iconName = 'home-outline';
              break;

            case 'Гараж':
              iconName = 'car-sport-outline';
              break;

            case 'Напомняния':
              iconName = 'notifications-outline';
              break;

            case 'Разходи':
              iconName = 'wallet-outline';
              break;

            case 'Профил':
              iconName = 'person-outline';
              break;

            default:
              iconName = 'ellipse-outline';
          }

          return (
            <Ionicons
              name={iconName}
              size={size}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen
        name="Начало"
        component={DashboardScreen}
        options={{
          tabBarLabel: t('navigation.home'),
        }}
      />

      <Tab.Screen
        name="Гараж"
        component={GarageStackNavigator}
        options={{
          tabBarLabel: t('navigation.garage'),
        }}
      />

      <Tab.Screen
        name="Напомняния"
        component={RemindersStackNavigator}
        options={{
          tabBarLabel: t('navigation.reminders'),
        }}
      />

      <Tab.Screen
        name="Разходи"
        component={ExpensesStackNavigator}
        options={{
          tabBarLabel: t('navigation.expenses'),
        }}
      />

      <Tab.Screen
        name="Профил"
        component={ProfileScreen}
        options={{
          tabBarLabel: t('navigation.profile'),
        }}
      />
    </Tab.Navigator>
  );
}