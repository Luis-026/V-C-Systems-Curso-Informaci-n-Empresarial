import { SlaTimeRule } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';

export async function listSlas(onlyActive = false) {
  return prisma.sLA.findMany({
    where: onlyActive ? { isActive: true } : undefined,
    include: {
      _count: { select: { companies: true, tickets: true } },
    },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
  });
}

export async function createSla(data: {
  name: string;
  description?: string | null;
  attentionTimeMinutes: number;
  resolutionTimeMinutes: number;
  timeRule: SlaTimeRule;
  businessStartHour: number;
  businessEndHour: number;
  businessDays: number[];
  isDefault?: boolean;
  isActive?: boolean;
}) {
  return prisma.$transaction(async (tx) => {
    if (data.isDefault) {
      await tx.sLA.updateMany({ where: { isDefault: true }, data: { isDefault: false } });
    }

    return tx.sLA.create({
      data: {
        name: data.name.trim(),
        description: data.description?.trim() || null,
        attentionTimeMinutes: data.attentionTimeMinutes,
        resolutionTimeMinutes: data.resolutionTimeMinutes,
        timeRule: data.timeRule,
        businessStartHour: data.businessStartHour,
        businessEndHour: data.businessEndHour,
        businessDays: data.businessDays,
        isDefault: Boolean(data.isDefault),
        isActive: data.isActive ?? true,
      },
    });
  });
}

export async function updateSla(
  id: string,
  data: {
    name?: string;
    description?: string | null;
    attentionTimeMinutes?: number;
    resolutionTimeMinutes?: number;
    timeRule?: SlaTimeRule;
    businessStartHour?: number;
    businessEndHour?: number;
    businessDays?: number[];
    isDefault?: boolean;
    isActive?: boolean;
  }
) {
  const existing = await prisma.sLA.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Configuración de SLA no encontrada', 404, 'SLA_NOT_FOUND');
  }

  const nextAttention = data.attentionTimeMinutes ?? existing.attentionTimeMinutes;
  const nextResolution = data.resolutionTimeMinutes ?? existing.resolutionTimeMinutes;
  if (nextResolution < nextAttention) {
    throw new AppError('El tiempo objetivo de resolución debe ser mayor o igual al de atención', 400, 'INVALID_SLA_TIMES');
  }

  const nextStart = data.businessStartHour ?? existing.businessStartHour;
  const nextEnd = data.businessEndHour ?? existing.businessEndHour;
  if (nextEnd <= nextStart) {
    throw new AppError('La hora de fin laboral debe ser posterior a la hora de inicio', 400, 'INVALID_BUSINESS_HOURS');
  }

  return prisma.$transaction(async (tx) => {
    if (data.isDefault) {
      await tx.sLA.updateMany({ where: { isDefault: true, id: { not: id } }, data: { isDefault: false } });
    }

    return tx.sLA.update({
      where: { id },
      data: {
        ...(data.name ? { name: data.name.trim() } : {}),
        ...(data.description !== undefined ? { description: data.description?.trim() || null } : {}),
        ...(data.attentionTimeMinutes !== undefined ? { attentionTimeMinutes: data.attentionTimeMinutes } : {}),
        ...(data.resolutionTimeMinutes !== undefined ? { resolutionTimeMinutes: data.resolutionTimeMinutes } : {}),
        ...(data.timeRule !== undefined ? { timeRule: data.timeRule } : {}),
        ...(data.businessStartHour !== undefined ? { businessStartHour: data.businessStartHour } : {}),
        ...(data.businessEndHour !== undefined ? { businessEndHour: data.businessEndHour } : {}),
        ...(data.businessDays !== undefined ? { businessDays: data.businessDays } : {}),
        ...(data.isDefault !== undefined ? { isDefault: data.isDefault } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
    });
  });
}
