import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import colors from '../constants/colors';
import spacing from '../constants/spacing';
import typography from '../constants/typography';

import { useAuth } from '../context/AuthContext';
import CustomAlert from '../components/common/CustomAlert';

const APP_VERSION = '1.0.0';
const GITHUB_URL = 'https://github.com/Hik0lai/AutoLog';

function SettingsRow({
  icon,
  title,
  description,
  value,
  onPress,
  external = false,
  isLast = false,
}) {
  const Container = onPress ? TouchableOpacity : View;

  return (
    <Container
      style={[
        styles.settingsRow,
        !isLast && styles.settingsRowBorder,
      ]}
      {...(onPress
        ? {
            onPress,
            activeOpacity: 0.75,
            accessibilityRole: 'button',
            accessibilityLabel: title,
          }
        : {})}
    >
      <View style={styles.settingsIcon}>
        <Ionicons
          name={icon}
          size={23}
          color={colors.primary}
        />
      </View>

      <View style={styles.settingsContent}>
        <Text style={styles.settingsTitle}>
          {title}
        </Text>

        {description && (
          <Text style={styles.settingsDescription}>
            {description}
          </Text>
        )}
      </View>

      {value && (
        <Text style={styles.settingsValue}>
          {value}
        </Text>
      )}

      {onPress && (
        <Ionicons
          name={
            external
              ? 'open-outline'
              : 'chevron-forward'
          }
          size={19}
          color={colors.textSecondary}
        />
      )}
    </Container>
  );
}

export default function ProfileScreen() {
  const { user, signOut } = useAuth();

  const [loading, setLoading] = useState(false);

  const [alert, setAlert] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
    confirmText: 'Разбрах',
    cancelText: undefined,
    onConfirm: null,
  });

  const isEmailConfirmed = Boolean(
    user?.email_confirmed_at
  );

  const hideAlert = () => {
    setAlert((current) => ({
      ...current,
      visible: false,
    }));
  };

  const showAlert = ({
    title,
    message,
    type = 'info',
    confirmText = 'Разбрах',
    cancelText,
    onConfirm,
  }) => {
    setAlert({
      visible: true,
      title,
      message,
      type,
      confirmText,
      cancelText,
      onConfirm,
    });
  };

  const handleLogout = () => {
    showAlert({
      title: 'Изход от профила',
      message: 'Сигурен ли си, че искаш да излезеш?',
      type: 'warning',
      confirmText: 'Изход',
      cancelText: 'Отказ',
      onConfirm: performLogout,
    });
  };

  const performLogout = async () => {
    hideAlert();

    try {
      setLoading(true);

      const { error } = await signOut();

      if (error) {
        showAlert({
          title: 'Грешка',
          message: error.message,
          type: 'error',
        });
      }
    } catch (error) {
      showAlert({
        title: 'Грешка',
        message:
          error.message ||
          'Неуспешно излизане от профила.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLanguageSettings = () => {
    showAlert({
      title: 'Език',
      message:
        'Изборът между български и английски език ще бъде достъпен скоро.',
      type: 'info',
    });
  };

  const handleThemeSettings = () => {
    showAlert({
      title: 'Външен вид',
      message:
        'Превключването между светла и тъмна тема ще бъде достъпно скоро.',
      type: 'info',
    });
  };

  const handleNotificationSettings = () => {
    showAlert({
      title: 'Известия',
      message:
        'Настройките за локални известия и напомняния ще бъдат достъпни скоро.',
      type: 'info',
    });
  };

  const handleOpenGitHub = async () => {
    try {
      await Linking.openURL(GITHUB_URL);
    } catch (error) {
      console.error('Open GitHub error:', error);

      showAlert({
        title: 'Грешка',
        message:
          'GitHub хранилището не можа да бъде отворено.',
        type: 'error',
      });
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.subtitle}>
            МОЯТ AUTOLOG
          </Text>

          <Text style={styles.title}>
            Профил
          </Text>

          <Text style={styles.description}>
            Управлявай своя акаунт и настройките
            на приложението.
          </Text>
        </View>

        {/* User account */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Ionicons
              name="person-outline"
              size={42}
              color={colors.primary}
            />
          </View>

          <Text style={styles.profileTitle}>
            Моят акаунт
          </Text>

          <Text
            style={styles.email}
            selectable
          >
            {user?.email || 'Няма наличен имейл'}
          </Text>

          <View
            style={[
              styles.accountBadge,
              {
                backgroundColor: isEmailConfirmed
                  ? '#22C55E15'
                  : '#F59E0B15',
              },
            ]}
          >
            <Ionicons
              name={
                isEmailConfirmed
                  ? 'checkmark-circle-outline'
                  : 'alert-circle-outline'
              }
              size={17}
              color={
                isEmailConfirmed
                  ? '#22C55E'
                  : '#F59E0B'
              }
            />

            <Text
              style={[
                styles.accountBadgeText,
                {
                  color: isEmailConfirmed
                    ? '#22C55E'
                    : '#F59E0B',
                },
              ]}
            >
              {isEmailConfirmed
                ? 'Потвърден имейл'
                : 'Непотвърден имейл'}
            </Text>
          </View>
        </View>

        {/* Application settings */}
        <Text style={styles.sectionTitle}>
          Настройки
        </Text>

        <View style={styles.settingsCard}>
          <SettingsRow
            icon="language-outline"
            title="Език"
            description="Език на приложението"
            value="Български"
            onPress={handleLanguageSettings}
          />

          <SettingsRow
            icon="moon-outline"
            title="Външен вид"
            description="Цветова тема"
            value="Тъмна"
            onPress={handleThemeSettings}
          />

          <SettingsRow
            icon="notifications-outline"
            title="Известия"
            description="Настройки на напомнянията"
            onPress={handleNotificationSettings}
            isLast
          />
        </View>

        {/* About application */}
        <Text style={styles.sectionTitle}>
          За приложението
        </Text>

        <View style={styles.settingsCard}>
          <SettingsRow
            icon="information-circle-outline"
            title="Версия на AutoLog"
            value={APP_VERSION}
          />

          <SettingsRow
            icon="logo-github"
            title="GitHub хранилище"
            description="Изходен код на приложението"
            onPress={handleOpenGitHub}
            external
            isLast
          />
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={[
            styles.logoutButton,
            loading && styles.disabledButton,
          ]}
          onPress={handleLogout}
          disabled={loading}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Изход от профила"
        >
          {loading ? (
            <ActivityIndicator
              color={colors.danger}
            />
          ) : (
            <>
              <Ionicons
                name="log-out-outline"
                size={23}
                color={colors.danger}
              />

              <Text style={styles.logoutText}>
                Изход от профила
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerTitle}>
            AutoLog
          </Text>

          <Text style={styles.footerDescription}>
            Твоят дигитален автомобилен дневник
          </Text>

          <Text style={styles.footerCopyright}>
            © {new Date().getFullYear()} AutoLog
          </Text>
        </View>
      </ScrollView>

      <CustomAlert
        visible={alert.visible}
        title={alert.title}
        message={alert.message}
        type={alert.type}
        confirmText={alert.confirmText}
        cancelText={alert.cancelText}
        onConfirm={alert.onConfirm || hideAlert}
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

  scrollView: {
    flex: 1,
  },

  content: {
    padding: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxxl,
  },

  header: {
    marginBottom: spacing.xl,
  },

  subtitle: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 5,
  },

  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '700',
  },

  description: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    lineHeight: 21,
    marginTop: spacing.sm,
  },

  profileCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    padding: spacing.xl,
    alignItems: 'center',
    marginBottom: spacing.xl,
  },

  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: `${colors.primary}18`,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: `${colors.primary}35`,
    marginBottom: spacing.lg,
  },

  profileTitle: {
    color: colors.text,
    fontSize: 21,
    fontWeight: '700',
  },

  email: {
    color: colors.textSecondary,
    fontSize: typography.sizes.md,
    textAlign: 'center',
    marginTop: spacing.sm,
  },

  accountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: spacing.md,
  },

  accountBadgeText: {
    fontSize: typography.sizes.xs,
    fontWeight: '600',
  },

  sectionTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '700',
    marginBottom: spacing.md,
  },

  settingsCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xl,
  },

  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    minHeight: 76,
    gap: 12,
  },

  settingsRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  settingsIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },

  settingsContent: {
    flex: 1,
    gap: 4,
  },

  settingsTitle: {
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: '600',
  },

  settingsDescription: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    lineHeight: 17,
  },

  settingsValue: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    fontWeight: '500',
    flexShrink: 1,
    textAlign: 'right',
  },

  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: `${colors.danger}10`,
    borderWidth: 1,
    borderColor: `${colors.danger}65`,
    borderRadius: 14,
    minHeight: 54,
    paddingHorizontal: spacing.lg,
    gap: 10,
  },

  disabledButton: {
    opacity: 0.6,
  },

  logoutText: {
    color: colors.danger,
    fontSize: typography.sizes.md,
    fontWeight: '700',
  },

  footer: {
    alignItems: 'center',
    marginTop: spacing.xxxl,
    gap: 6,
  },

  footerTitle: {
    color: colors.textSecondary,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 1,
  },

  footerDescription: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    textAlign: 'center',
  },

  footerCopyright: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: spacing.sm,
    opacity: 0.7,
  },
});