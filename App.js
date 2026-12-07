import { useEffect, useState } from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';

import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import RootNavigator from './src/navigation/RootNavigator';
import { AuthProvider } from './src/context/AuthContext';

import { getStartupMessages, initializeI18n } from './src/i18n';

import colors from './src/constants/colors';

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [initializationError, setInitializationError] =
    useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isActive = true;

    async function prepareApp() {
      try {
        setInitializationError(false);

        await initializeI18n();

        if (isActive) {
          setIsReady(true);
        }
      } catch (error) {
        console.error('App initialization error:', error);

        if (isActive) {
          setInitializationError(true);
        }
      }
    }

    prepareApp();

    return () => {
      isActive = false;
    };
  }, [retryCount]);

  const startupMessages = initializationError ? getStartupMessages() : null;

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />

      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
        <View style={styles.contentViewport}>
          {!isReady ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.appTitle}>AutoLog</Text>

              {initializationError ? (
                <>
                  <Text style={styles.errorText}>
                    {startupMessages.error}
                  </Text>

                  <TouchableOpacity
                    style={styles.retryButton}
                    onPress={() =>
                      setRetryCount((previous) => previous + 1)
                    }
                  >
                    <Text style={styles.retryButtonText}>
                      {startupMessages.retry}
                    </Text>
                  </TouchableOpacity>
                </>
              ) : (
                <ActivityIndicator
                  size="large"
                  color={colors.primary}
                />
              )}
            </View>
          ) : (
            <AuthProvider>
              <RootNavigator />
            </AuthProvider>
          )}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },

  contentViewport: {
    flex: 1,
    overflow: 'hidden',
  },

  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 24,
  },

  appTitle: {
    color: colors.primary,
    fontSize: 36,
    fontWeight: '700',
    letterSpacing: 2,
  },

  errorText: {
    color: colors.textSecondary,
    fontSize: 15,
    textAlign: 'center',
  },

  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },

  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});
