import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { en } from "./en";
import { hi } from "./hi";
import { kn } from "./kn";
import type { Language, LanguageMeta, TranslationDict } from "./types";

export type { Language, LanguageMeta, TranslationDict } from "./types";

export const LANGUAGE_STORAGE_KEY = "buildbid-language";

export const LANGUAGES: LanguageMeta[] = [
  {
    code: "en",
    nativeName: "English",
    englishName: "English",
    shortLabel: "EN",
    locale: "en-IN",
  },
  {
    code: "kn",
    nativeName: "ಕನ್ನಡ",
    englishName: "Kannada",
    shortLabel: "ಕ",
    locale: "kn-IN",
  },
  {
    code: "hi",
    nativeName: "हिन्दी",
    englishName: "Hindi",
    shortLabel: "हि",
    locale: "hi-IN",
  },
];

export const DICTIONARIES: Record<Language, TranslationDict> = { en, kn, hi };

export function isSupportedLanguage(val: unknown): val is Language {
  return val === "en" || val === "kn" || val === "hi";
}

/** Inline script injected into <head> to apply persisted language attribute before first paint. */
export const LANGUAGE_INIT_SCRIPT = `(function(){try{var k="${LANGUAGE_STORAGE_KEY}";var s=localStorage.getItem(k);var l=(s==="en"||s==="kn"||s==="hi")?s:"en";var r=document.documentElement;r.lang=l;r.setAttribute("data-lang",l);}catch(e){}})();`;

function applyLanguageToDocument(lang: Language) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lang;
  document.documentElement.setAttribute("data-lang", lang);
}

export function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match,
  );
}

export interface I18nContextValue {
  language: Language;
  mounted: boolean;
  setLanguage: (next: Language) => void;
  dict: TranslationDict;
  locale: string;
  tf: (template: string, vars?: Record<string, string | number>) => string;
  translateError: (err: unknown, fallback?: string) => string;
  translateEnum: (group: keyof TranslationDict["enums"], value: string) => string;
  translateFinishOption: (
    id: string,
    fallbackName: string,
    fallbackDetail: string,
  ) => { name: string; detail: string };
  formatDate: (iso: string) => string;
  formatDateTime: (value: number | string) => string;
  formatTime: (value: number | string) => string;
  formatVisitSlot: (date: string, time: string) => string;
}

function createI18nValue(
  language: Language,
  mounted: boolean,
  setLanguage: (next: Language) => void,
): I18nContextValue {
  const dict = DICTIONARIES[language] ?? en;
  const meta = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0]!;
  const locale = meta.locale;

  const tf = (template: string, vars?: Record<string, string | number>) =>
    interpolate(template, vars);

  const translateError = (err: unknown, fallback?: string): string => {
    const raw =
      err instanceof Error ? err.message : typeof err === "string" ? err : (fallback ?? "");
    const trimmed = raw.trim();
    if (!trimmed) return fallback ?? dict.errors["Could not sign in."] ?? "";

    const direct = dict.errors[trimmed];
    if (direct) return direct;

    // Handle dynamic "Bid must be at least <amount>."
    const minBidMatch = trimmed.match(/^Bid must be at least (\d+)\.$/);
    if (minBidMatch?.[1]) {
      if (language === "kn") return `ಬಿಡ್ ಕನಿಷ್ಠ ${minBidMatch[1]} ಆಗಿರಬೇಕು.`;
      if (language === "hi") return `बोली कम से कम ${minBidMatch[1]} होनी चाहिए।`;
      return trimmed;
    }

    return trimmed;
  };

  const translateEnum = (group: keyof TranslationDict["enums"], value: string): string => {
    if (group === "finishOptions") return value;
    const map = dict.enums[group] as Record<string, string> | undefined;
    return map?.[value] ?? value;
  };

  const translateFinishOption = (id: string, fallbackName: string, fallbackDetail: string) => {
    const entry = dict.enums.finishOptions[id];
    return entry ?? { name: fallbackName, detail: fallbackDetail };
  };

  const formatDate = (iso: string) => {
    const parsed = new Date(iso.includes("T") ? iso : `${iso}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return iso;
    return parsed.toLocaleDateString(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatDateTime = (value: number | string) => {
    const parsed = typeof value === "number" ? new Date(value) : new Date(value);
    if (Number.isNaN(parsed.getTime())) return String(value);
    return parsed.toLocaleString(locale);
  };

  const formatTime = (value: number | string) => {
    const parsed = typeof value === "number" ? new Date(value) : new Date(value);
    if (Number.isNaN(parsed.getTime())) return String(value);
    return parsed.toLocaleTimeString(locale, {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatVisitSlot = (date: string, time: string) => {
    const formattedDate = formatDate(date);
    const [hStr, mStr] = time.split(":");
    const h = Number(hStr ?? 0);
    const m = Number(mStr ?? 0);
    const d = new Date(`${date}T00:00:00`);
    if (!Number.isNaN(d.getTime())) {
      d.setHours(h, m, 0, 0);
      const formattedTime = d.toLocaleTimeString(locale, {
        hour: "numeric",
        minute: "2-digit",
      });
      return `${formattedDate} · ${formattedTime}`;
    }
    const suffix = h >= 12 ? "PM" : "AM";
    const hour12 = h % 12 || 12;
    return `${formattedDate} · ${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
  };

  return {
    language,
    mounted,
    setLanguage,
    dict,
    locale,
    tf,
    translateError,
    translateEnum,
    translateFinishOption,
    formatDate,
    formatDateTime,
    formatTime,
    formatVisitSlot,
  };
}

const DEFAULT_VALUE = createI18nValue("en", false, () => {});
const I18nContext = createContext<I18nContextValue>(DEFAULT_VALUE);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    let initial: Language = "en";
    try {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (isSupportedLanguage(saved)) {
        initial = saved;
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }
    setLanguageState(initial);
    applyLanguageToDocument(initial);
    setMounted(true);

    const onStorage = (e: StorageEvent) => {
      if (e.key === LANGUAGE_STORAGE_KEY && isSupportedLanguage(e.newValue)) {
        setLanguageState(e.newValue);
        applyLanguageToDocument(e.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors
    }
    applyLanguageToDocument(next);
  }, []);

  const value = useMemo(
    () => createI18nValue(language, mounted, setLanguage),
    [language, mounted, setLanguage],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
