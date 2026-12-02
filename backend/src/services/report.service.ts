import { Prisma, RoleName, TicketStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { TICKET_STATUS_LABELS } from '../utils/statusTransitions';

export interface ReportFilters {
  startDate?: string;
  endDate?: string;
  categoryId?: string;
  technicianId?: string;
  status?: TicketStatus;
}

function buildTicketWhere(filters: ReportFilters): Prisma.TicketWhereInput {
  const where: Prisma.TicketWhereInput = {};

  if (filters.categoryId) where.categoryId = filters.categoryId;
  if (filters.technicianId) where.assignedTechnicianId = filters.technicianId;
  if (filters.status) where.status = filters.status;

  if (filters.startDate || filters.endDate) {
    where.createdAt = {};
    if (filters.startDate) {
      const start = new Date(filters.startDate);
      start.setHours(0, 0, 0, 0);
      where.createdAt.gte = start;
    }
    if (filters.endDate) {
      const end = new Date(filters.endDate);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }

  return where;
}

export async function getTicketsByStatusReport(filters: ReportFilters) {
  const where = buildTicketWhere(filters);
  const grouped = await prisma.ticket.groupBy({
    by: ['status'],
    where,
    _count: { id: true },
  });

  const countMap = new Map<TicketStatus, number>();
  for (const row of grouped) {
    countMap.set(row.status, row._count.id);
  }

  const statuses: TicketStatus[] = [
    TicketStatus.OPEN,
    TicketStatus.IN_PROGRESS,
    TicketStatus.RESOLVED,
    TicketStatus.CLOSED,
  ];

  return statuses.map((status) => ({
    status,
    label: TICKET_STATUS_LABELS[status],
    count: countMap.get(status) ?? 0,
  }));
}

export async function getTicketsByTechnicianReport(filters: ReportFilters) {
  const where = buildTicketWhere(filters);

  const technicians = await prisma.user.findMany({
    where: {
      role: { name: RoleName.TECHNICIAN },
      ...(filters.technicianId ? { id: filters.technicianId } : {}),
    },
    select: { id: true, fullName: true, email: true, isActive: true },
    orderBy: { fullName: 'asc' },
  });

  const tickets = await prisma.ticket.findMany({
    where: {
      ...where,
      assignedTechnicianId: filters.technicianId ? filters.technicianId : { not: null },
    },
    select: {
      assignedTechnicianId: true,
      status: true,
    },
  });

  const statsMap = new Map<
    string,
    { total: number; open: number; inProgress: number; resolved: number; closed: number }
  >();

  for (const t of tickets) {
    if (!t.assignedTechnicianId) continue;
    const current = statsMap.get(t.assignedTechnicianId) ?? {
      total: 0,
      open: 0,
      inProgress: 0,
      resolved: 0,
      closed: 0,
    };
    current.total += 1;
    if (t.status === TicketStatus.OPEN) current.open += 1;
    if (t.status === TicketStatus.IN_PROGRESS) current.inProgress += 1;
    if (t.status === TicketStatus.RESOLVED) current.resolved += 1;
    if (t.status === TicketStatus.CLOSED) current.closed += 1;
    statsMap.set(t.assignedTechnicianId, current);
  }

  return technicians.map((tech) => {
    const s = statsMap.get(tech.id) ?? {
      total: 0,
      open: 0,
      inProgress: 0,
      resolved: 0,
      closed: 0,
    };
    return {
      technicianId: tech.id,
      technicianName: tech.fullName,
      email: tech.email,
      isActive: tech.isActive,
      ...s,
    };
  });
}

export async function getTicketsByCategoryReport(filters: ReportFilters) {
  const where = buildTicketWhere(filters);
  const categories = await prisma.category.findMany({
    where: filters.categoryId ? { id: filters.categoryId } : undefined,
    select: { id: true, name: true, isActive: true },
    orderBy: { name: 'asc' },
  });

  const grouped = await prisma.ticket.groupBy({
    by: ['categoryId'],
    where,
    _count: { id: true },
  });

  const countMap = new Map<string, number>();
  for (const row of grouped) {
    countMap.set(row.categoryId, row._count.id);
  }

  return categories.map((cat) => ({
    categoryId: cat.id,
    categoryName: cat.name,
    isActive: cat.isActive,
    count: countMap.get(cat.id) ?? 0,
  }));
}

export async function getAverageAttentionTimeReport(filters: ReportFilters) {
  const where = buildTicketWhere(filters);

  const resolvedTickets = await prisma.ticket.findMany({
    where: {
      ...where,
      resolvedAt: { not: null },
    },
    select: {
      createdAt: true,
      firstAttentionAt: true,
      resolvedAt: true,
    },
  });

  const count = resolvedTickets.length;
  if (count === 0) {
    return {
      resolvedCount: 0,
      averageResolutionMinutes: 0,
      averageResolutionHours: 0,
      averageFirstAttentionMinutes: 0,
    };
  }

  let totalResolutionMs = 0;
  let totalFirstAttentionMs = 0;
  let firstAttentionCount = 0;

  for (const t of resolvedTickets) {
    if (t.resolvedAt) {
      totalResolutionMs += Math.max(0, t.resolvedAt.getTime() - t.createdAt.getTime());
    }
    if (t.firstAttentionAt) {
      totalFirstAttentionMs += Math.max(0, t.firstAttentionAt.getTime() - t.createdAt.getTime());
      firstAttentionCount += 1;
    }
  }

  const averageResolutionMinutes = Number((totalResolutionMs / count / (60 * 1000)).toFixed(2));
  const averageResolutionHours = Number((averageResolutionMinutes / 60).toFixed(2));
  const averageFirstAttentionMinutes =
    firstAttentionCount > 0
      ? Number((totalFirstAttentionMs / firstAttentionCount / (60 * 1000)).toFixed(2))
      : 0;

  return {
    resolvedCount: count,
    averageResolutionMinutes,
    averageResolutionHours,
    averageFirstAttentionMinutes,
  };
}

export async function getSlaComplianceReport(filters: ReportFilters) {
  const where = buildTicketWhere(filters);

  const evaluableTickets = await prisma.ticket.findMany({
    where: {
      ...where,
      slaMet: { not: null },
    },
    select: {
      slaMet: true,
      slaAttentionMet: true,
      slaResolutionMet: true,
    },
  });

  const evaluableCount = evaluableTickets.length;
  if (evaluableCount === 0) {
    return {
      evaluableCount: 0,
      compliantCount: 0,
      nonCompliantCount: 0,
      compliancePercentage: 0,
    };
  }

  const compliantCount = evaluableTickets.filter((t) => t.slaMet === true).length;
  const nonCompliantCount = evaluableCount - compliantCount;
  const compliancePercentage = Number(((compliantCount / evaluableCount) * 100).toFixed(2));

  return {
    evaluableCount,
    compliantCount,
    nonCompliantCount,
    compliancePercentage,
  };
}

export async function getReportsSummary(filters: ReportFilters) {
  const where = buildTicketWhere(filters);

  const [
    totalTickets,
    unassignedTickets,
    ticketsByStatus,
    ticketsByTechnician,
    ticketsByCategory,
    averageAttentionTime,
    slaCompliance,
  ] = await Promise.all([
    prisma.ticket.count({ where }),
    prisma.ticket.count({ where: { ...where, assignedTechnicianId: null } }),
    getTicketsByStatusReport(filters),
    getTicketsByTechnicianReport(filters),
    getTicketsByCategoryReport(filters),
    getAverageAttentionTimeReport(filters),
    getSlaComplianceReport(filters),
  ]);

  return {
    totalTickets,
    unassignedTickets,
    ticketsByStatus,
    ticketsByTechnician,
    ticketsByCategory,
    averageAttentionTime,
    slaCompliance,
  };
}
