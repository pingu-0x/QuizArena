import { useCallback, useMemo } from 'react';
import { create } from 'zustand';
import fr from '../i18n/fr.json';
import en from '../i18n/en.json';
import ar from '../i18n/ar.json';

const LANG_KEY = 'quizarena_lang';
const TRANSLATIONS = { fr, en, ar };
const SUPPORTED_LANGS = ['fr', 'en', 'ar'];

function getInitialLang() {
  try {
    const stored = localStorage.getItem(LANG_KEY);
    if (stored && SUPPORTED_LANGS.includes(stored)) return stored;
  } catch {
    // ignore storage errors
  }
  return 'fr';
}

function applyLangToDom(lang) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }
}

const initialLang = getInitialLang();
applyLangToDom(initialLang);

function lookupKey(obj, path) {
  return path
    .split('.')
    .reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : null), obj);
}

function formatMessage(lang, key, vars = null) {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.fr;
  let value = lookupKey(dict, key);
  if (value === null) {
    value = lookupKey(TRANSLATIONS.fr, key) ?? key;
  }
  if (typeof value !== 'string') return key;
  if (vars) {
    return Object.entries(vars).reduce(
      (str, [k, v]) => str.replaceAll(`{{${k}}}`, String(v)),
      value
    );
  }
  return value;
}

export const useI18nStore = create((set) => ({
  lang: initialLang,

  setLang: (nextLang) => {
    const resolved = SUPPORTED_LANGS.includes(nextLang) ? nextLang : 'fr';
    try {
      localStorage.setItem(LANG_KEY, resolved);
    } catch {
      // ignore storage errors
    }
    applyLangToDom(resolved);
    set({ lang: resolved });
  },
}));

/**
 * Stable non-hook translation helper safe to use inside async callbacks/effects
 * without triggering React re-fetch loops.
 */
export function translate(key, vars = null) {
  return formatMessage(useI18nStore.getState().lang, key, vars);
}

export function useTranslation() {
  const lang = useI18nStore((s) => s.lang);
  const setLang = useI18nStore((s) => s.setLang);

  const t = useCallback((key, vars = null) => formatMessage(lang, key, vars), [lang]);

  return useMemo(
    () => ({
      t,
      lang,
      setLang,
      isRtl: lang === 'ar',
      locale: lang === 'ar' ? 'ar-DZ' : lang === 'en' ? 'en-US' : 'fr-FR',
    }),
    [t, lang, setLang]
  );
}
