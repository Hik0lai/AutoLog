import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import colors from '../constants/colors';
import spacing from '../constants/spacing';
import typography from '../constants/typography';

import { useAuth } from '../context/AuthContext';
import CustomAlert from '../components/common/CustomAlert';

import {
  changeAppLanguage,
  getCurrentLanguage,
} from '../i18n';

const APP_VERSION = '1.0.0';
const GITHUB_URL = 'https://github.com/Hik0lai/AutoLog';

const LANGUAGES = [
  {
    code: 'bg',
    flag: '🇧🇬',
    name: 'Български',
  },
  {
    code: 'en',
    flag: '🇬🇧',
    name: 'English',
  },
];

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
  const { t } = useTranslation();

  const [loading, setLoading] = useState(false);

  const [languageModalVisible, setLanguageModalVisible] =
    useState(false);

  const [languageLoading, setLanguageLoading] =
    useState(false);

  const currentLanguage = getCurrentLanguage();

  const [alert, setAlert] = useState({
    visible: false,
    title: '',
    message: '',
    type: 'info',
    confirmText: '',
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
    confirmText = t('common.understood'),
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
      title: t('profile.logout'),
      message: t('profile.logoutConfirm'),
      type: 'warning',
      confirmText: t('profile.logoutAction'),
      cancelText: t('common.cancel'),
      onConfirm: performLogout,
    });
  };

  const performLogout = async () => {
    hideAlert();

    try {
      setLoading(true);

      const { error } = await signOut();

      if (error) {
        console.error('Logout error:', error);

        showAlert({
          title: t('common.error'),
          message: t('profile.logoutError'),
          type: 'error',
        });
      }
    } catch (error) {
      console.error('Logout error:', error);

      showAlert({
        title: t('common.error'),
        message: t('profile.logoutError'),
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLanguageSettings = () => {
    setLanguageModalVisible(true);
  };

  const closeLanguageModal = () => {
    if (!languageLoading) {
      setLanguageModalVisible(false);
    }
  };

  const handleLanguageChange = async (language) => {
    if (languageLoading) {
      return;
    }

    if (language === currentLanguage) {
      setLanguageModalVisible(false);
      return;
    }

    try {
      setLanguageLoading(true);

      await changeAppLanguage(language);

      setLanguageModalVisible(false);
    } catch (error) {
      console.error('Change language error:', error);

      setLanguageModalVisible(false);

      showAlert({
        title: t('common.error'),
        message: t('profile.languageChangeError'),
        type: 'error',
      });
    } finally {
      setLanguageLoading(false);
    }
  };

  const handleThemeSettings = () => {
    showAlert({
      title: t('profile.appearance'),
      message: t('profile.themeComingSoon'),
      type: 'info',
    });
  };

  const handleNotificationSettings = () => {
    showAlert({
      title: t('profile.notifications'),
      message: t('profile.notificationsComingSoon'),
      type: 'info',
    });
  };

  const handleOpenGitHub = async () => {
    try {
      await Linking.openURL(GITHUB_URL);
    } catch (error) {
      console.error('Open GitHub error:', error);

      showAlert({
        title: t('common.error'),
        message: t('profile.githubError'),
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
            {t('profile.subtitle')}
          </Text>

          <Text style={styles.title}>
            {t('profile.title')}
          </Text>

          <Text style={styles.description}>
            {t('profile.description')}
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
            {t('profile.account')}
          </Text>

          <Text
            style={styles.email}
            selectable
          >
            {user?.email || t('profile.noEmail')}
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
                ? t('profile.emailConfirmed')
                : t('profile.emailNotConfirmed')}
            </Text>
          </View>
        </View>

        {/* Application settings */}
        <Text style={styles.sectionTitle}>
          {t('profile.settings')}
        </Text>

        <View style={styles.settingsCard}>
          <SettingsRow
            icon="language-outline"
            title={t('profile.language')}
            description={t('profile.languageDescription')}
            value={t(`languages.${currentLanguage}`)}
            onPress={handleLanguageSettings}
          />

          <SettingsRow
            icon="moon-outline"
            title={t('profile.appearance')}
            description={t('profile.themeDescription')}
            value={t('profile.darkTheme')}
            onPress={handleThemeSettings}
          />

          <SettingsRow
            icon="notifications-outline"
            title={t('profile.notifications')}
            description={t('profile.notificationsDescription')}
            onPress={handleNotificationSettings}
            isLast
          />
        </View>

        {/* About application */}
        <Text style={styles.sectionTitle}>
          {t('profile.about')}
        </Text>

        <View style={styles.settingsCard}>
          <SettingsRow
            icon="information-circle-outline"
            title={t('profile.version')}
            value={APP_VERSION}
          />

          <SettingsRow
            icon="logo-github"
            title={t('profile.github')}
            description={t('profile.githubDescription')}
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
          accessibilityLabel={t('profile.logout')}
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
                {t('profile.logout')}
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
            {t('profile.footer')}
          </Text>

          <Text style={styles.footerCopyright}>
            © {new Date().getFullYear()} AutoLog
          </Text>
        </View>
      </ScrollView>

      {/* Language selection modal */}
      <Modal
        visible={languageModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeLanguageModal}
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={closeLanguageModal}
            disabled={languageLoading}
            accessible={false}
          />

          <View style={styles.modalCard}>
            <View style={styles.modalIcon}>
              <Ionicons
                name="language-outline"
                size={30}
                color={colors.primary}
              />
            </View>

            <Text style={styles.modalTitle}>
              {t('profile.selectLanguage')}
            </Text>

            <View style={styles.languageOptions}>
              {LANGUAGES.map((language) => {
                const isSelected =
                  currentLanguage === language.code;

                return (
                  <TouchableOpacity
                    key={language.code}
                    style={[
                      styles.languageOption,
                      isSelected &&
                        styles.languageOptionSelected,
                      languageLoading &&
                        styles.disabledButton,
                    ]}
                    activeOpacity={0.8}
                    disabled={languageLoading}
                    onPress={() =>
                      handleLanguageChange(language.code)
                    }
                    accessibilityRole="radio"
                    accessibilityLabel={language.name}
                    accessibilityState={{
                      checked: isSelected,
                      disabled: languageLoading,
                    }}
                  >
                    <Text style={styles.languageFlag}>
                      {language.flag}
                    </Text>

                    <Text
                      style={[
                        styles.languageName,
                        isSelected &&
                          styles.languageNameSelected,
                      ]}
                    >
                      {language.name}
                    </Text>

                    <Ionicons
                      name={
                        isSelected
                          ? 'checkmark-circle'
                          : 'ellipse-outline'
                      }
                      size={25}
                      color={
                        isSelected
                          ? colors.primary
                          : colors.textSecondary
                      }
                    />
                  </TouchableOpacity>
                );
              })}
            </View>

            {languageLoading && (
              <ActivityIndicator
                size="small"
                color={colors.primary}
                style={styles.languageLoader}
              />
            )}

            <TouchableOpacity
              style={[
                styles.modalCloseButton,
                languageLoading &&
                  styles.disabledButton,
              ]}
              onPress={closeLanguageModal}
              disabled={languageLoading}
              activeOpacity={0.8}
              accessibilityRole="button"
            >
              <Text style={styles.modalCloseText}>
                {t('common.close')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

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

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },

  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    padding: spacing.xl,
  },

  modalIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: `${colors.primary}18`,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: spacing.md,
  },

  modalTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: spacing.xl,
  },

  languageOptions: {
    gap: spacing.md,
  },

  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 66,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceElevated,
    gap: spacing.md,
  },

  languageOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}12`,
  },

  languageFlag: {
    fontSize: 28,
  },

  languageName: {
    flex: 1,
    color: colors.text,
    fontSize: typography.sizes.md,
    fontWeight: '600',
  },

  languageNameSelected: {
    color: colors.primary,
  },

  languageLoader: {
    marginTop: spacing.lg,
  },

  modalCloseButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: 12,
    minHeight: 48,
    marginTop: spacing.xl,
  },

  modalCloseText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.md,
    fontWeight: '600',
  },
});