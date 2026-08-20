import { useSyncExternalStore } from 'react';
import en from './messages/en';
import zhCN from './messages/zh-CN';

// ---- language registry (add a new language by adding one file + one entry) ----
export const languages = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'zh-CN', label: 'Chinese (Simplified)', native: '简体中文' },
] as const;

export type LangCode = (typeof languages)[number]['code'];

const messages: Record<string, Record<string, string>> = {
  en,
  'zh-CN': zhCN,
};

export type MessageKey = keyof typeof en;

const STORAGE_KEY = 'cicd_lang';

function initialLang(): LangCode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as LangCode | null;
    if (saved && messages[saved]) return saved;
  } catch {
    /* ignore */
  }
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('zh')) return 'zh-CN';
  return 'en';
}

let current: LangCode = typeof window !== 'undefined' ? initialLang() : 'en';

const listeners = new Set<() => void>();

export function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function emit() {
  listeners.forEach((l) => l());
}

export function getLang(): LangCode {
  return current;
}

export function setLang(code: LangCode) {
  current = code;
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    /* ignore */
  }
  emit();
}

/** Translate a message key. `{name}` placeholders are replaced from params. */
export function t(key: MessageKey | string, params?: Record<string, string | number>): string {
  let s = messages[current]?.[key] ?? messages.en[key] ?? String(key);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      s = s.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return s;
}

/** React hook: re-renders on language change. Works in components only. */
export function useI18n() {
  const lang = useSyncExternalStore(subscribe, getLang, getLang);
  return { t, lang, setLang };
}
