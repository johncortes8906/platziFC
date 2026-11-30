"use client";

import { useEffect, useState } from "react";
import { es } from "@/i18n/es";
import { getCountdown } from "@/lib/format";

/** Cuenta regresiva al pitazo inicial. Se calcula solo en el cliente para no romper la hidratación. */
export function Countdown({ target }: { target: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const c = now === null ? null : getCountdown(target, now);
  if (c?.done) {
    return <p className="font-display text-2xl font-bold text-primary">{es.countdown.live}</p>;
  }
  const units: [number | undefined, string][] = [
    [c?.days, es.countdown.days],
    [c?.hours, es.countdown.hours],
    [c?.minutes, es.countdown.minutes],
    [c?.seconds, es.countdown.seconds],
  ];
  return (
    <div className="flex gap-2 sm:gap-3" role="timer" aria-live="off">
      {units.map(([value, label]) => (
        <div key={label} className="min-w-16 rounded-xl border border-border bg-background/60 px-3 py-2 text-center backdrop-blur">
          <span className="tabular block font-mono text-2xl font-semibold text-foreground sm:text-3xl">
            {value === undefined ? "--" : String(value).padStart(2, "0")}
          </span>
          <span className="text-[0.7rem] tracking-wider text-muted-foreground uppercase">{label}</span>
        </div>
      ))}
    </div>
  );
}
