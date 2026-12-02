import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';

import bg from './locales/bg.json';
import en from './locales/en.json';

const LANGUAGE_STORAGE_KEY = '@autolog/language';

export const DEFAULT_LANGUAGE = 'bg';

export const SUPPORTED_LANGUAGES = ['bg', 'en'];

const resources = {
  bg: {
    translation: bg,
  },
  en: {
    translation: en,
  },
};

let initializationPromise = null;
let startupLanguage = DEFAULT_LANGUAGE;

async function getSavedLanguage() {
  try {
    const savedLanguage = await AsyncStorage.getItem(
      LANGUAGE_STORAGE_KEY
    );

    if (SUPPORTED_LANGUAGES.includes(savedLanguage)) {
      return savedLanguage;
    }
  } catch (error) {
    console.error('Load language error:', error);
  }

  return DEFAULT_LANGUAGE;
}

export function initializeI18n() {
  if (i18n.isInitialized) {
    return Promise.resolve(i18n);
  }

  if (!initializationPromise) {
    initializationPromise = (async () => {
      const language = await getSavedLanguage();
      startupLanguage = language;

      await i18n
        .use(initReactI18next)
        .init({
          resources,

          lng: language,

          fallbackLng: DEFAULT_LANGUAGE,

          supportedLngs: SUPPORTED_LANGUAGES,

          interpolation: {
            escapeValue: false,
          },

          react: {
            useSuspense: false,
          },

          returnNull: false,
        });

      return i18n;
    })().catch((error) => {
      initializationPromise = null;
      throw error;
    });
  }

  return initializationPromise;
}

export async function changeAppLanguage(language) {
  if (!SUPPORTED_LANGUAGES.includes(language)) {
    throw new Error(
      `Unsupported language: ${language}`
    );
  }

  await initializeI18n();

  await i18n.changeLanguage(language);

  try {
    await AsyncStorage.setItem(
      LANGUAGE_STORAGE_KEY,
      language
    );
  } catch (error) {
    console.error('Save language error:', error);
    throw error;
  }

  return language;
}

export function getCurrentLanguage() {
  return (
    i18n.resolvedLanguage ||
    i18n.language ||
    DEFAULT_LANGUAGE
  );
}

export function getStartupMessages() {
  // The bundled resources are available even if i18next fails to initialize.
  const { startup, common } = resources[startupLanguage].translation;
  return { error: startup.error, retry: common.retry };
}

export default i18n;