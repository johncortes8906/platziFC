/**
 * Formateadores es-CO. Regla del proyecto: las fechas se guardan en UTC
 * (timestamptz) y se muestran SIEMPRE en America/Bogota; el dinero se
 * guarda en centavos COP (bigint) y se muestra con formatCOP().
 */

export const TIME_ZONE = "America/Bogota";
export const LOCALE = "es-CO";

const copFormatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

/** 12000000 (centavos) → "$ 120.000" */
export function formatCOP(cents: number | bigint): string {
  const pesos = Math.round(Number(cents) / 100);
  return copFormatter.format(pesos).replace(/ /g, " ");
}

function toDate(value: Date | string): Date {
  return typeof value === "string" ? new Date(value) : value;
}

/** "14 de febrero de 2027" */
export function formatDate(value: Date | string): string {
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(toDate(value));
}

/** "14 feb 2027" */
export function formatShortDate(value: Date | string): string {
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  })
    .format(toDate(value))
    .replace(/\./g, "");
}

/** "14 de febrero de 2027, 3:30 p. m." */
export function formatDateTime(value: Date | string): string {
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(toDate(value))
    .replace(/ /g, " ");
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Sáb 14 feb · 3:30 p. m." */
export function formatMatchKickoff(value: Date | string): string {
  const d = toDate(value);
  // Se arma por partes: el formato de ICU varía entre versiones ("dom, 14 de feb").
  const parts = new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).formatToParts(d);
  const pick = (type: string) => (parts.find((p) => p.type === type)?.value ?? "").replace(/\./g, "");
  const day = `${pick("weekday")} ${pick("day")} ${pick("month")}`;
  const time = new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(d)
    .replace(/ /g, " ");
  return `${capitalize(day)} · ${time}`;
}

export interface BogotaParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

/** Partes de la fecha en hora de Bogotá (para agrupar por día o mostrar la hora local). */
export function toBogotaParts(value: Date | string): BogotaParts {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(toDate(value));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: get("year"), month: get("month"), day: get("day"), hour: get("hour"), minute: get("minute") };
}

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  done: boolean;
}

/** Tiempo restante hasta `target` (no depende de la zona horaria). */
export function getCountdown(target: Date | string, now: Date | number): Countdown {
  const diff = toDate(target).getTime() - (typeof now === "number" ? now : now.getTime());
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, done: true };
  const s = Math.floor(diff / 1000);
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
    done: false,
  };
}

/** Edad en años cumplidos a la fecha `now`. birthDate en formato YYYY-MM-DD. */
export function ageFrom(birthDate: string, now: Date): number {
  const [y, m, d] = birthDate.split("-").map(Number);
  const today = toBogotaParts(now);
  let age = today.year - y;
  if (today.month < m || (today.month === m && today.day < d)) age--;
  return age;
}
