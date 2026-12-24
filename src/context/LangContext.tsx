import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export type WikiLang = 'en' | 'pt' | 'es';

const STORAGE_KEY = 'hero_codex_public_v1';

function readStoredLang(): WikiLang {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return 'en';
    const parsed = JSON.parse(raw) as { data?: { lang?: string } };
    const l = parsed?.data?.lang;
    if (l === 'pt' || l === 'es' || l === 'en') return l;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

function writeStoredLang(lang: WikiLang): void {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as { version?: number; data?: Record<string, unknown> }) : { version: 1, data: {} };
    if (!parsed.data || typeof parsed.data !== 'object') parsed.data = {};
    parsed.data.lang = lang;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage errors
  }
}

interface LangContextValue {
  lang: WikiLang;
  setLang: (next: WikiLang) => void;
}

const LangContext = createContext<LangContextValue | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<WikiLang>(() => readStoredLang());

  useEffect(() => {
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
  }, [lang]);

  const setLang = useCallback((next: WikiLang) => {
    writeStoredLang(next);
    setLangState(next);
  }, []);

  return (
    <LangContext.Provider value={{ lang, setLang }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang(): LangContextValue {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang deve ser usado dentro de LangProvider');
  return ctx;
}
