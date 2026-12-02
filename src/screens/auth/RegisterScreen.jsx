
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { useAuth } from '../../context/AuthContext';

const colors = {
  background: '#101319',
  card: '#1B202A',
  accent: '#35B6E8',
  text: '#F4F7FB',
  muted: '#929BAA',
  danger: '#EF5B64',
};

export default function RegisterScreen({ navigation }) {
  const { signUp } = useAuth();
  const { t } = useTranslation();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const showAlert = (title, message) => {
    Alert.alert(title, message, [{ text: t('common.understood') }]);
  };

  const handleRegister = async () => {
    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      showAlert(t('auth.missingInfo'), t('auth.register.requiredFields'));
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email.trim())) {
      showAlert(t('auth.register.invalidEmailTitle'), t('auth.register.invalidEmail'));
      return;
    }

    if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      showAlert(
        t('auth.register.weakPasswordTitle'),
        t('auth.register.weakPassword')
      );
      return;
    }

    if (password !== confirmPassword) {
      showAlert(t('common.error'), t('auth.register.passwordMismatch'));
      return;
    }

    try {
      setLoading(true);

      const { data, error } = await signUp(
        email.trim(),
        password,
        fullName.trim()
      );

      if (error) {
        showAlert(t('auth.register.errorTitle'), t('auth.register.errorMessage'));
        return;
      }

      if (data?.session) {
        showAlert(
          t('auth.register.successTitle'),
          t('auth.register.successMessage')
        );
      } else {
        showAlert(
          t('auth.register.confirmEmailTitle'),
          t('auth.register.confirmEmailMessage')
        );

        navigation.navigate('Login');
      }
    } catch {
      showAlert(t('auth.register.errorTitle'), t('auth.register.errorMessage'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.logo}>AutoLog</Text>
          <Text style={styles.subtitle}>
            {t('auth.register.subtitle')}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>{t('auth.register.title')}</Text>
          <Text style={styles.description}>
            {t('auth.register.description')}
          </Text>

          <Text style={styles.label}>{t('auth.register.fullName')}</Text>
          <TextInput
            style={styles.input}
            placeholder={t('auth.register.fullNamePlaceholder')}
            placeholderTextColor={colors.muted}
            autoCapitalize="words"
            value={fullName}
            onChangeText={setFullName}
          />

          <Text style={styles.label}>{t('auth.email')}</Text>
          <TextInput
            style={styles.input}
            placeholder="example@email.com"
            placeholderTextColor={colors.muted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
          />

          <Text style={styles.label}>{t('auth.password')}</Text>
          <TextInput
            style={styles.input}
            placeholder={t('auth.register.passwordPlaceholder')}
            placeholderTextColor={colors.muted}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <Text style={styles.label}>{t('auth.register.confirmPassword')}</Text>
          <TextInput
            style={styles.input}
            placeholder={t('auth.register.confirmPasswordPlaceholder')}
            placeholderTextColor={colors.muted}
            secureTextEntry
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />

          <TouchableOpacity
            style={[styles.button, loading && styles.disabledButton]}
            onPress={handleRegister}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? t('auth.register.loading') : t('auth.register.submit')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.loginLink}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.loginText}>
              {t('auth.register.hasAccount')}{' '}
              <Text style={styles.loginHighlight}>{t('auth.register.loginLink')}</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  logo: {
    color: colors.accent,
    fontSize: 38,
    fontWeight: '800',
    letterSpacing: 1,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 24,
  },
  title: {
    color: colors.text,
    fontSize: 25,
    fontWeight: '700',
  },
  description: {
    color: colors.muted,
    fontSize: 14,
    marginTop: 8,
    marginBottom: 24,
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.background,
    color: colors.text,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#303846',
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    marginTop: 8,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: colors.background,
    fontSize: 16,
    fontWeight: '700',
  },
  loginLink: {
    alignItems: 'center',
    marginTop: 24,
  },
  loginText: {
    color: colors.muted,
    fontSize: 14,
  },
  loginHighlight: {
    color: colors.accent,
    fontWeight: '700',
  },
});
