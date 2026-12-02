import { describe, expect, it } from 'vitest';
import { SlaTimeRule } from '@prisma/client';
import { addSlaMinutes, evaluateSlaCompliance, getElapsedSlaMinutes } from '../utils/slaCalculator';
import { formatTicketCode } from '../utils/ticketCode';
import { isValidStatusTransition } from '../utils/statusTransitions';

describe('Ticket Code & Status Transitions', () => {
  it('genera códigos únicos en formato VYC-000001', () => {
    expect(formatTicketCode(1)).toBe('VYC-000001');
    expect(formatTicketCode(42)).toBe('VYC-000042');
    expect(formatTicketCode(123456)).toBe('VYC-123456');
  });

  it('valida transiciones oficiales de estado', () => {
    expect(isValidStatusTransition('OPEN', 'IN_PROGRESS')).toBe(true);
    expect(isValidStatusTransition('IN_PROGRESS', 'RESOLVED')).toBe(true);
    expect(isValidStatusTransition('RESOLVED', 'CLOSED')).toBe(true);
    expect(isValidStatusTransition('RESOLVED', 'IN_PROGRESS')).toBe(true);

    expect(isValidStatusTransition('OPEN', 'OPEN')).toBe(false);
    expect(isValidStatusTransition('OPEN', 'CLOSED')).toBe(false);
    expect(isValidStatusTransition('CLOSED', 'OPEN')).toBe(false);
  });
});

describe('SLA Calculator (CALENDAR_HOURS y BUSINESS_HOURS)', () => {
  it('calcula fechas límite y cumplimiento en horas calendario', () => {
    const config = {
      attentionTimeMinutes: 60,
      resolutionTimeMinutes: 240,
      timeRule: SlaTimeRule.CALENDAR_HOURS,
      businessStartHour: 9,
      businessEndHour: 18,
      businessDays: [1, 2, 3, 4, 5],
    };

    const createdAt = new Date('2026-11-10T10:00:00');
    const due = addSlaMinutes(createdAt, 60, config);
    expect(due.getTime()).toBe(new Date('2026-11-10T11:00:00').getTime());

    const ok = evaluateSlaCompliance({
      createdAt,
      firstAttentionAt: new Date('2026-11-10T10:45:00'),
      resolvedAt: new Date('2026-11-10T13:30:00'),
      config,
    });
    expect(ok).toEqual({ slaAttentionMet: true, slaResolutionMet: true, slaMet: true });

    const late = evaluateSlaCompliance({
      createdAt,
      firstAttentionAt: new Date('2026-11-10T11:30:00'),
      resolvedAt: new Date('2026-11-10T13:30:00'),
      config,
    });
    expect(late).toEqual({ slaAttentionMet: false, slaResolutionMet: true, slaMet: false });
  });

  it('calcula horas laborales saltando noches y fines de semana', () => {
    const config = {
      attentionTimeMinutes: 120,
      resolutionTimeMinutes: 480,
      timeRule: SlaTimeRule.BUSINESS_HOURS,
      businessStartHour: 9,
      businessEndHour: 18,
      businessDays: [1, 2, 3, 4, 5],
    };

    // Viernes 17:00 -> 1 hora hasta 18:00 + 1 hora el lunes 09:00-10:00 = Lunes 10:00
    const fridayAfternoon = new Date('2026-11-06T17:00:00'); // 2026-11-06 es viernes
    const due = addSlaMinutes(fridayAfternoon, 120, config);
    expect(due.getFullYear()).toBe(2026);
    expect(due.getMonth()).toBe(10); // Noviembre (0-indexed)
    expect(due.getDate()).toBe(9); // Lunes 9
    expect(due.getHours()).toBe(10);

    const elapsed = getElapsedSlaMinutes(fridayAfternoon, new Date('2026-11-09T10:00:00'), config);
    expect(elapsed).toBe(120);
  });
});
