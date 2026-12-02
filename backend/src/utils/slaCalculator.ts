import { SlaTimeRule } from '@prisma/client';

export interface SlaRuleConfig {
  attentionTimeMinutes: number;
  resolutionTimeMinutes: number;
  timeRule: SlaTimeRule;
  businessStartHour: number;
  businessEndHour: number;
  businessDays: number[];
}

function getWorkWindowForDay(
  dayStart: Date,
  startHour: number,
  endHour: number
): { windowStart: Date; windowEnd: Date } {
  const windowStart = new Date(dayStart);
  windowStart.setHours(startHour, 0, 0, 0);

  const windowEnd = new Date(dayStart);
  if (endHour >= 24) {
    windowEnd.setDate(windowEnd.getDate() + 1);
    windowEnd.setHours(0, 0, 0, 0);
  } else {
    windowEnd.setHours(endHour, 0, 0, 0);
  }
  return { windowStart, windowEnd };
}

/**
 * Calcula la fecha límite sumando minutos según la regla temporal del SLA
 * (horas calendario continuas o únicamente horario laboral).
 */
export function addSlaMinutes(startDate: Date, minutesToAdd: number, config: SlaRuleConfig): Date {
  if (minutesToAdd <= 0) {
    return new Date(startDate);
  }

  if (config.timeRule === SlaTimeRule.CALENDAR_HOURS) {
    return new Date(startDate.getTime() + minutesToAdd * 60 * 1000);
  }

  const businessDays = config.businessDays.length > 0 ? config.businessDays : [1, 2, 3, 4, 5];
  const startHour = Math.max(0, Math.min(23, config.businessStartHour));
  const endHour = Math.max(startHour + 1, Math.min(24, config.businessEndHour));

  let remainingMs = minutesToAdd * 60 * 1000;
  const cursor = new Date(startDate);

  // Límite de seguridad de 3650 días (~10 años) para evitar bucles infinitos ante configuraciones inválidas
  for (let i = 0; i < 3650 && remainingMs > 0; i++) {
    const dayOfWeek = cursor.getDay();
    if (businessDays.includes(dayOfWeek)) {
      const { windowStart, windowEnd } = getWorkWindowForDay(cursor, startHour, endHour);
      const effectiveStart = cursor > windowStart ? cursor : windowStart;

      if (effectiveStart < windowEnd) {
        const availableMs = windowEnd.getTime() - effectiveStart.getTime();
        if (remainingMs <= availableMs) {
          return new Date(effectiveStart.getTime() + remainingMs);
        }
        remainingMs -= availableMs;
      }
    }

    // Avanzar al inicio del siguiente día calendario
    cursor.setDate(cursor.getDate() + 1);
    cursor.setHours(0, 0, 0, 0);
  }

  return cursor;
}

/**
 * Calcula los minutos transcurridos entre dos fechas bajo la regla temporal del SLA.
 */
export function getElapsedSlaMinutes(startDate: Date, endDate: Date, config: SlaRuleConfig): number {
  if (endDate <= startDate) {
    return 0;
  }

  if (config.timeRule === SlaTimeRule.CALENDAR_HOURS) {
    return (endDate.getTime() - startDate.getTime()) / (60 * 1000);
  }

  const businessDays = config.businessDays.length > 0 ? config.businessDays : [1, 2, 3, 4, 5];
  const startHour = Math.max(0, Math.min(23, config.businessStartHour));
  const endHour = Math.max(startHour + 1, Math.min(24, config.businessEndHour));

  let totalMs = 0;
  const cursor = new Date(startDate);
  cursor.setHours(0, 0, 0, 0);

  const endDay = new Date(endDate);
  endDay.setHours(0, 0, 0, 0);

  for (let i = 0; i < 3650 && cursor <= endDay; i++) {
    if (businessDays.includes(cursor.getDay())) {
      const { windowStart, windowEnd } = getWorkWindowForDay(cursor, startHour, endHour);
      const effectiveStart = startDate > windowStart ? startDate : windowStart;
      const effectiveEnd = endDate < windowEnd ? endDate : windowEnd;

      if (effectiveEnd > effectiveStart) {
        totalMs += effectiveEnd.getTime() - effectiveStart.getTime();
      }
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return totalMs / (60 * 1000);
}

/**
 * Evalúa si un ticket cumplió sus tiempos objetivo de atención y resolución.
 */
export function evaluateSlaCompliance(params: {
  createdAt: Date;
  firstAttentionAt: Date | null;
  resolvedAt: Date | null;
  config: SlaRuleConfig;
}): {
  slaAttentionMet: boolean | null;
  slaResolutionMet: boolean | null;
  slaMet: boolean | null;
} {
  const { createdAt, firstAttentionAt, resolvedAt, config } = params;

  const slaAttentionMet = firstAttentionAt
    ? getElapsedSlaMinutes(createdAt, firstAttentionAt, config) <= config.attentionTimeMinutes
    : null;

  const slaResolutionMet = resolvedAt
    ? getElapsedSlaMinutes(createdAt, resolvedAt, config) <= config.resolutionTimeMinutes
    : null;

  let slaMet: boolean | null = null;
  if (slaResolutionMet !== null) {
    slaMet = slaAttentionMet === null ? slaResolutionMet : slaAttentionMet && slaResolutionMet;
  }

  return { slaAttentionMet, slaResolutionMet, slaMet };
}
