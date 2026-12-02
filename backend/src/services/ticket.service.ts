import crypto from 'crypto';
import { Prisma, RoleName, TicketPriority, TicketStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AuthenticatedUser } from '../middlewares/auth.middleware';
import { AppError } from '../utils/AppError';
import { addSlaMinutes, evaluateSlaCompliance } from '../utils/slaCalculator';
import { isValidStatusTransition } from '../utils/statusTransitions';
import { formatTicketCode } from '../utils/ticketCode';
import { sendTicketStatusNotification } from './notification.service';

async function resolveApplicableSla(clientId: string) {
  const client = await prisma.user.findUnique({
    where: { id: clientId },
    include: {
      sla: true,
      company: {
        include: { sla: true },
      },
    },
  });

  if (!client) {
    throw new AppError('Cliente no encontrado', 404, 'CLIENT_NOT_FOUND');
  }

  if (client.sla && client.sla.isActive) {
    return { sla: client.sla, companyId: client.companyId };
  }

  if (client.company?.sla && client.company.sla.isActive) {
    return { sla: client.company.sla, companyId: client.companyId };
  }

  const defaultSla = await prisma.sLA.findFirst({
    where: { isDefault: true, isActive: true },
  });

  return { sla: defaultSla, companyId: client.companyId };
}

export async function createTicket(params: {
  clientId: string;
  subject: string;
  description: string;
  categoryId: string;
  priority: TicketPriority;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
}) {
  const category = await prisma.category.findUnique({
    where: { id: params.categoryId },
  });

  if (!category || !category.isActive) {
    throw new AppError('La categoría seleccionada no existe o está inactiva', 400, 'INVALID_CATEGORY');
  }

  const { sla, companyId } = await resolveApplicableSla(params.clientId);
  const now = new Date();

  const attentionDueAt = sla ? addSlaMinutes(now, sla.attentionTimeMinutes, sla) : null;
  const resolutionDueAt = sla ? addSlaMinutes(now, sla.resolutionTimeMinutes, sla) : null;

  const createdTicket = await prisma.$transaction(async (tx) => {
    const tempCode = `TEMP-${crypto.randomUUID()}`;
    const inserted = await tx.ticket.create({
      data: {
        code: tempCode,
        subject: params.subject,
        description: params.description,
        priority: params.priority,
        status: TicketStatus.OPEN,
        attachmentUrl: params.attachmentUrl ?? null,
        attachmentName: params.attachmentName ?? null,
        clientId: params.clientId,
        companyId,
        categoryId: params.categoryId,
        slaId: sla?.id ?? null,
        attentionDueAt,
        resolutionDueAt,
        createdAt: now,
      },
    });

    const generatedCode = formatTicketCode(inserted.ticketSequence);

    const updated = await tx.ticket.update({
      where: { id: inserted.id },
      data: { code: generatedCode },
      include: {
        category: { select: { id: true, name: true } },
        client: { select: { id: true, fullName: true, email: true } },
        company: { select: { id: true, name: true } },
        sla: { select: { id: true, name: true, attentionTimeMinutes: true, resolutionTimeMinutes: true, timeRule: true } },
      },
    });

    await tx.ticketHistory.create({
      data: {
        ticketId: updated.id,
        changedById: params.clientId,
        previousStatus: null,
        newStatus: TicketStatus.OPEN,
        action: 'CREATED',
        comment: 'Incidencia registrada por el cliente.',
        createdAt: now,
      },
    });

    return updated;
  });

  return createdTicket;
}

export interface ListTicketsFilter {
  user: AuthenticatedUser;
  scope: 'all' | 'my-tickets' | 'assigned';
  page: number;
  limit: number;
  search?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  categoryId?: string;
  technicianId?: string;
  unassignedOnly?: boolean;
  sortOrder?: 'asc' | 'desc';
}

export async function listTickets(filter: ListTicketsFilter) {
  const { user, scope, page, limit, search, status, priority, categoryId, technicianId, unassignedOnly, sortOrder } =
    filter;

  const where: Prisma.TicketWhereInput = {};

  // Aislamiento estricto por rol en BackEnd
  if (scope === 'my-tickets' || user.role === RoleName.CLIENT) {
    where.clientId = user.id;
  } else if (scope === 'assigned' || user.role === RoleName.TECHNICIAN) {
    where.assignedTechnicianId = user.id;
  } else if (user.role === RoleName.SUPERVISOR) {
    if (unassignedOnly) {
      where.assignedTechnicianId = null;
    } else if (technicianId) {
      where.assignedTechnicianId = technicianId;
    }
  }

  if (status) where.status = status;
  if (priority) where.priority = priority;
  if (categoryId) where.categoryId = categoryId;

  if (search && search.trim()) {
    const q = search.trim();
    where.OR = [
      { code: { contains: q, mode: 'insensitive' } },
      { subject: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
      { client: { fullName: { contains: q, mode: 'insensitive' } } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.ticket.findMany({
      where,
      include: {
        category: { select: { id: true, name: true } },
        client: { select: { id: true, fullName: true, email: true } },
        company: { select: { id: true, name: true } },
        assignedTechnician: { select: { id: true, fullName: true, email: true } },
        sla: { select: { id: true, name: true, timeRule: true } },
      },
      orderBy: { createdAt: sortOrder === 'asc' ? 'asc' : 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.ticket.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getTicketById(ticketId: string, user: AuthenticatedUser) {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: {
      category: { select: { id: true, name: true } },
      client: {
        select: {
          id: true,
          fullName: true,
          email: true,
          company: { select: { id: true, name: true, contactEmail: true, contactPhone: true } },
        },
      },
      company: { select: { id: true, name: true, contactEmail: true, contactPhone: true } },
      assignedTechnician: { select: { id: true, fullName: true, email: true } },
      sla: true,
      assignments: {
        include: {
          technician: { select: { id: true, fullName: true, email: true } },
          assignedBy: { select: { id: true, fullName: true } },
        },
        orderBy: { assignedAt: 'desc' },
      },
      history: {
        include: {
          changedBy: {
            select: { id: true, fullName: true, role: { select: { name: true, displayName: true } } },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
      comments: {
        where: user.role === RoleName.CLIENT ? { isInternal: false } : undefined,
        include: {
          author: {
            select: { id: true, fullName: true, role: { select: { name: true, displayName: true } } },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!ticket) {
    throw new AppError('Ticket no encontrado', 404, 'TICKET_NOT_FOUND');
  }

  if (user.role === RoleName.CLIENT && ticket.clientId !== user.id) {
    throw new AppError('No tienes permiso para consultar este ticket', 403, 'FORBIDDEN');
  }

  if (user.role === RoleName.TECHNICIAN && ticket.assignedTechnicianId !== user.id) {
    throw new AppError('Solo puedes consultar los tickets que tienes asignados', 403, 'FORBIDDEN');
  }

  return ticket;
}

export async function updateTicketDetails(
  ticketId: string,
  user: AuthenticatedUser,
  data: { subject?: string; description?: string; categoryId?: string; priority?: TicketPriority }
) {
  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) {
    throw new AppError('Ticket no encontrado', 404, 'TICKET_NOT_FOUND');
  }

  if (user.role === RoleName.CLIENT && ticket.clientId !== user.id) {
    throw new AppError('No tienes permiso para editar este ticket', 403, 'FORBIDDEN');
  }

  if (user.role === RoleName.TECHNICIAN) {
    throw new AppError('Los técnicos deben actualizar el estado u observaciones desde el módulo de atención', 403, 'FORBIDDEN');
  }

  if (ticket.status !== TicketStatus.OPEN) {
    throw new AppError('Solo se pueden editar los datos de un ticket mientras se encuentra Abierto', 400, 'TICKET_NOT_EDITABLE');
  }

  if (data.categoryId) {
    const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
    if (!category || !category.isActive) {
      throw new AppError('Categoría inválida o inactiva', 400, 'INVALID_CATEGORY');
    }
  }

  return prisma.ticket.update({
    where: { id: ticketId },
    data,
    include: {
      category: { select: { id: true, name: true } },
      client: { select: { id: true, fullName: true, email: true } },
      assignedTechnician: { select: { id: true, fullName: true, email: true } },
    },
  });
}

export async function assignTicket(params: {
  ticketId: string;
  technicianId: string;
  assignedById: string;
  notes?: string;
}) {
  const { ticketId, technicianId, assignedById, notes } = params;

  const [ticket, technician] = await Promise.all([
    prisma.ticket.findUnique({ where: { id: ticketId } }),
    prisma.user.findUnique({ where: { id: technicianId }, include: { role: true } }),
  ]);

  if (!ticket) {
    throw new AppError('Ticket no encontrado', 404, 'TICKET_NOT_FOUND');
  }

  if (ticket.status === TicketStatus.CLOSED) {
    throw new AppError('No se puede asignar un ticket cerrado', 400, 'TICKET_CLOSED');
  }

  if (!technician || !technician.isActive) {
    throw new AppError('El técnico seleccionado no existe o está inactivo', 400, 'INVALID_TECHNICIAN');
  }

  if (technician.role.name !== RoleName.TECHNICIAN) {
    throw new AppError('El usuario seleccionado no tiene el rol de Técnico de soporte', 400, 'USER_NOT_TECHNICIAN');
  }

  const now = new Date();
  const isReassignment = Boolean(ticket.assignedTechnicianId);

  return prisma.$transaction(async (tx) => {
    await tx.ticketAssignment.updateMany({
      where: { ticketId, isCurrent: true },
      data: { isCurrent: false, unassignedAt: now },
    });

    await tx.ticketAssignment.create({
      data: {
        ticketId,
        technicianId,
        assignedById,
        assignedAt: now,
        isCurrent: true,
        notes: notes || null,
      },
    });

    const updatedTicket = await tx.ticket.update({
      where: { id: ticketId },
      data: {
        assignedTechnicianId: technicianId,
        assignedAt: ticket.assignedAt ?? now,
      },
      include: {
        category: { select: { id: true, name: true } },
        client: { select: { id: true, fullName: true, email: true } },
        assignedTechnician: { select: { id: true, fullName: true, email: true } },
      },
    });

    await tx.ticketHistory.create({
      data: {
        ticketId,
        changedById: assignedById,
        previousStatus: ticket.status,
        newStatus: ticket.status,
        action: isReassignment ? 'REASSIGNED' : 'ASSIGNED',
        comment: notes
          ? `Asignado a ${technician.fullName}. Nota: ${notes}`
          : `Asignado al técnico ${technician.fullName}.`,
        createdAt: now,
      },
    });

    return updatedTicket;
  });
}

export async function updateTicketStatus(params: {
  ticketId: string;
  user: AuthenticatedUser;
  newStatus: TicketStatus;
  observation?: string;
}) {
  const { ticketId, user, newStatus, observation } = params;

  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: {
      client: { select: { id: true, fullName: true, email: true } },
      sla: true,
    },
  });

  if (!ticket) {
    throw new AppError('Ticket no encontrado', 404, 'TICKET_NOT_FOUND');
  }

  if (user.role === RoleName.CLIENT) {
    throw new AppError('Los clientes no pueden modificar el estado de un ticket', 403, 'FORBIDDEN');
  }

  if (user.role === RoleName.TECHNICIAN && ticket.assignedTechnicianId !== user.id) {
    throw new AppError('Solo puedes actualizar el estado de los tickets asignados a tu cuenta', 403, 'FORBIDDEN');
  }

  if (!isValidStatusTransition(ticket.status, newStatus)) {
    throw new AppError(
      `Transición de estado no permitida: de ${ticket.status} a ${newStatus}`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const now = new Date();
  let firstAttentionAt = ticket.firstAttentionAt;
  let resolvedAt = ticket.resolvedAt;
  let closedAt = ticket.closedAt;

  if (newStatus === TicketStatus.IN_PROGRESS && !firstAttentionAt) {
    firstAttentionAt = now;
  }

  if (newStatus === TicketStatus.RESOLVED) {
    if (!firstAttentionAt) firstAttentionAt = now;
    resolvedAt = now;
  }

  if (newStatus === TicketStatus.IN_PROGRESS && ticket.status === TicketStatus.RESOLVED) {
    resolvedAt = null;
  }

  if (newStatus === TicketStatus.CLOSED) {
    if (!firstAttentionAt) firstAttentionAt = now;
    if (!resolvedAt) resolvedAt = now;
    closedAt = now;
  }

  const slaEvaluation = ticket.sla
    ? evaluateSlaCompliance({
        createdAt: ticket.createdAt,
        firstAttentionAt,
        resolvedAt,
        config: ticket.sla,
      })
    : { slaAttentionMet: null, slaResolutionMet: null, slaMet: null };

  const previousStatus = ticket.status;

  const updatedTicket = await prisma.$transaction(async (tx) => {
    const saved = await tx.ticket.update({
      where: { id: ticketId },
      data: {
        status: newStatus,
        firstAttentionAt,
        resolvedAt,
        closedAt,
        slaAttentionMet: slaEvaluation.slaAttentionMet,
        slaResolutionMet: slaEvaluation.slaResolutionMet,
        slaMet: slaEvaluation.slaMet,
      },
      include: {
        category: { select: { id: true, name: true } },
        client: { select: { id: true, fullName: true, email: true } },
        assignedTechnician: { select: { id: true, fullName: true, email: true } },
        sla: true,
      },
    });

    await tx.ticketHistory.create({
      data: {
        ticketId,
        changedById: user.id,
        previousStatus,
        newStatus,
        action: 'STATUS_CHANGED',
        comment: observation?.trim() || `Estado actualizado a ${newStatus}.`,
        createdAt: now,
      },
    });

    return saved;
  });

  // Enviar notificación por correo electrónico DESPUÉS de guardar el cambio
  const notification = await sendTicketStatusNotification({
    ticketId: updatedTicket.id,
    ticketCode: updatedTicket.code,
    ticketSubject: updatedTicket.subject,
    clientId: ticket.client.id,
    clientName: ticket.client.fullName,
    clientEmail: ticket.client.email,
    previousStatus,
    newStatus,
    observation,
  });

  return {
    ticket: updatedTicket,
    notification: {
      id: notification.id,
      status: notification.status,
      errorMessage: notification.errorMessage,
    },
  };
}

export async function getTicketHistory(ticketId: string, user: AuthenticatedUser) {
  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) {
    throw new AppError('Ticket no encontrado', 404, 'TICKET_NOT_FOUND');
  }

  if (user.role === RoleName.CLIENT && ticket.clientId !== user.id) {
    throw new AppError('No tienes permiso para ver este historial', 403, 'FORBIDDEN');
  }
  if (user.role === RoleName.TECHNICIAN && ticket.assignedTechnicianId !== user.id) {
    throw new AppError('Solo puedes consultar el historial de tickets asignados', 403, 'FORBIDDEN');
  }

  return prisma.ticketHistory.findMany({
    where: { ticketId },
    include: {
      changedBy: {
        select: { id: true, fullName: true, role: { select: { name: true, displayName: true } } },
      },
    },
    orderBy: { createdAt: 'asc' },
  });
}

export async function addTicketComment(params: {
  ticketId: string;
  user: AuthenticatedUser;
  content: string;
  isInternal?: boolean;
}) {
  const { ticketId, user, content } = params;
  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) {
    throw new AppError('Ticket no encontrado', 404, 'TICKET_NOT_FOUND');
  }

  if (user.role === RoleName.CLIENT && ticket.clientId !== user.id) {
    throw new AppError('No tienes permiso para comentar este ticket', 403, 'FORBIDDEN');
  }
  if (user.role === RoleName.TECHNICIAN && ticket.assignedTechnicianId !== user.id) {
    throw new AppError('Solo puedes comentar en tickets asignados', 403, 'FORBIDDEN');
  }

  const isInternal = user.role === RoleName.CLIENT ? false : Boolean(params.isInternal);

  return prisma.$transaction(async (tx) => {
    const comment = await tx.ticketComment.create({
      data: {
        ticketId,
        authorId: user.id,
        content,
        isInternal,
      },
      include: {
        author: {
          select: { id: true, fullName: true, role: { select: { name: true, displayName: true } } },
        },
      },
    });

    if (!isInternal) {
      await tx.ticketHistory.create({
        data: {
          ticketId,
          changedById: user.id,
          previousStatus: ticket.status,
          newStatus: ticket.status,
          action: 'COMMENT_ADDED',
          comment: content,
        },
      });
    }

    return comment;
  });
}
