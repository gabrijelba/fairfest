"use client";

import { useSyncExternalStore } from "react";
import { FfLanguage } from "@/components/icons";
import { languages, type Lang } from "@/data/info";
import { cn } from "@/lib/utils";

const LANG_KEY = "fairfest-lang";
const LANG_EVENT = "fairfest-lang";

const labels: Record<Lang, string> = {
  hr: "HR",
  en: "EN",
  it: "IT",
  de: "DE",
  pl: "PL",
};

function isLang(value: string | null): value is Lang {
  return value !== null && (languages as readonly string[]).includes(value);
}

function subscribeLang(onStoreChange: () => void) {
  window.addEventListener(LANG_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(LANG_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

function readLang(): Lang {
  const saved = localStorage.getItem(LANG_KEY);
  return isLang(saved) ? saved : "hr";
}

export function useFestivalLang() {
  const lang = useSyncExternalStore(subscribeLang, readLang, () => "hr" as const);

  function setLang(next: Lang) {
    localStorage.setItem(LANG_KEY, next);
    window.dispatchEvent(new Event(LANG_EVENT));
  }

  return { lang, setLang };
}

export function LanguageSwitch({ lang, onChange }: { lang: Lang; onChange: (lang: Lang) => void }) {
  return (
    <div className="flex items-center gap-2">
      <FfLanguage size={22} className="shrink-0" aria-hidden />
      <div role="group" aria-label="Jezik" className="grid flex-1 grid-cols-5 gap-1">
        {languages.map((code) => {
          const selected = lang === code;
          return (
            <button
              key={code}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(code)}
              className={cn(
                "flex h-12 touch-manipulation items-center justify-center rounded-xl text-base font-medium focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring",
                selected ? "bg-primary text-primary-foreground" : "bg-card text-foreground ring-1 ring-foreground/10",
              )}
            >
              {labels[code]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
