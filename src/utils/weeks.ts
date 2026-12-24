import { Trip } from '../types';
import { weekStartIso } from './running';

const pad = (n: number) => String(n).padStart(2, '0');
export const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromIso = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export function addDaysIso(iso: string, days: number): string {
  const d = fromIso(iso);
  d.setDate(d.getDate() + days);
  return toIso(d);
}

/** Semana ISO (lunes a domingo; la 1 es la que tiene el primer jueves del año), como Garmin */
export function isoWeek(dateIso: string): { week: number; year: number } {
  const d = fromIso(weekStartIso(dateIso));
  d.setDate(d.getDate() + 3); // el jueves de esa semana decide el año
  const year = d.getFullYear();
  const firstThursday = new Date(year, 0, 4);
  firstThursday.setDate(firstThursday.getDate() + 3 - ((firstThursday.getDay() + 6) % 7));
  const week = 1 + Math.round((d.getTime() - firstThursday.getTime()) / (7 * 86400000));
  return { week, year };
}

/** Los 7 días (lunes a domingo) de la semana que empieza en `mondayIso` */
export const weekDays = (mondayIso: string) => Array.from({ length: 7 }, (_, i) => addDaysIso(mondayIso, i));

/** Viajes que tocan algún día entre `fromIso` y `toIsoDate` (ambos incluidos) */
export const tripsBetween = (trips: Trip[], from: string, to: string) =>
  trips.filter((t) => t.startDate <= to && t.endDate >= from);

const shortFmt = (iso: string) =>
  fromIso(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '');

/** «3 – 9 ago» o «28 dic – 3 ene» */
export function weekRangeLabel(mondayIso: string): string {
  const sunday = addDaysIso(mondayIso, 6);
  const [a, b] = [fromIso(mondayIso), fromIso(sunday)];
  if (a.getMonth() === b.getMonth()) return `${a.getDate()} – ${shortFmt(sunday)}`;
  return `${shortFmt(mondayIso)} – ${shortFmt(sunday)}`;
}

/** «Lunes 3 ago» */
export function dayLabel(iso: string): string {
  const s = fromIso(iso).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' }).replace('.', '');
  return s.charAt(0).toUpperCase() + s.slice(1).replace(',', '');
}
