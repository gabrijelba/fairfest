"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Festival } from "@/data/types";
import { FestivalCard } from "@/components/festival-card";
import { cn } from "@/lib/utils";

const tabs = [
  { id: "now", label: "Sada" },
  { id: "upcoming", label: "Uskoro" },
] as const;

export function HomeFestivals({ festivals }: { festivals: Festival[] }) {
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("now");
  const visible = festivals.filter((festival) => festival.status === tab);

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Festivali" className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
        {tabs.map((item) => {
          const selected = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={cn(
                "h-12 touch-manipulation rounded-xl text-base font-medium focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring",
                selected ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
              )}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          role="tabpanel"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        >
          {visible.length === 0 ? (
            <div className="flex flex-col items-center gap-4 px-1 py-8">
              <img src="/brand/logo-stacked-orange.svg" alt="FairFest" className="h-[64px] w-auto" />
              <p className="text-center text-muted-foreground">Nema festivala.</p>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {visible.map((festival) => (
                <FestivalCard key={festival.slug} festival={festival} />
              ))}
            </ul>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
