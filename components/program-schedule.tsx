"use client";

import { useState, useSyncExternalStore } from "react";
import { FfReminder } from "@/components/icons";
import { LanguageSwitch, useFestivalLang } from "@/components/festival-lang";
import type { ProgramItem } from "@/data/types";
import { formatClock, formatDayLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

const REMINDER_KEY = "fairfest-reminders";
const REMINDER_EVENT = "fairfest-reminders";

function reminderId(slug: string, start: string) {
  return `${slug}:${start}`;
}

function subscribeReminders(onStoreChange: () => void) {
  window.addEventListener(REMINDER_EVENT, onStoreChange);
  return () => window.removeEventListener(REMINDER_EVENT, onStoreChange);
}

function readReminderRaw() {
  return localStorage.getItem(REMINDER_KEY) ?? "[]";
}

function parseReminders(raw: string) {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

export function ProgramSchedule({
  slug,
  items,
  multilingual,
}: {
  slug: string;
  items: ProgramItem[];
  multilingual: boolean;
}) {
  const { lang, setLang } = useFestivalLang();
  const reminderRaw = useSyncExternalStore(subscribeReminders, readReminderRaw, () => "[]");
  const reminders = parseReminders(reminderRaw);
  const [note, setNote] = useState<string | null>(null);

  function toggle(id: string, title: string) {
    const on = reminders.includes(id);
    const next = on ? reminders.filter((item) => item !== id) : [...reminders, id];
    localStorage.setItem(REMINDER_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(REMINDER_EVENT));
    setNote(on ? `Podsjetnik isključen: ${title}` : `Podsjetnik uključen: ${title}`);
  }

  return (
    <div className="flex flex-col gap-3">
      {multilingual ? <LanguageSwitch lang={lang} onChange={setLang} /> : null}
      {note ? (
        <p role="status" className="text-base text-primary">
          {note}
        </p>
      ) : null}
      {items.length === 0 ? (
        <p className="text-base text-muted-foreground">Program još nije objavljen.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => {
            const id = reminderId(slug, item.start);
            const on = reminders.includes(id);
            const title = (multilingual ? item.title[lang] : null) || item.title.hr;
            return (
              <li
                key={id}
                className="flex items-start gap-2 rounded-2xl bg-card px-4 py-4 ring-1 ring-foreground/10"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-primary">{formatDayLabel(item.start)}</p>
                  <h2 className="mt-1 text-lg font-medium">{title}</h2>
                  <p className="text-sm text-muted-foreground">
                    {formatClock(item.start)}–{formatClock(item.end)}
                    {item.stage ? ` · ${item.stage}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={on ? `Isključi podsjetnik: ${title}` : `Uključi podsjetnik: ${title}`}
                  onClick={() => toggle(id, title)}
                  className={cn(
                    "flex size-12 shrink-0 touch-manipulation items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring",
                    on ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
                  )}
                >
                  <FfReminder size={22} aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
