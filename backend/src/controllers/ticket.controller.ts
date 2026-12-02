import { NextFunction, Request, Response } from 'express';
import { TicketPriority, TicketStatus } from '@prisma/client';
import * as ticketService from '../services/ticket.service';

function parseTicketQuery(req: Request) {
  return {
    page: Math.max(1, Number(req.query.page || 1)),
    limit: Math.min(100, Math.max(1, Number(req.query.limit || 10))),
    search: req.query.search ? String(req.query.search) : undefined,
    status: req.query.status ? (String(req.query.status) as TicketStatus) : undefined,
    priority: req.query.priority ? (String(req.query.priority) as TicketPriority) : undefined,
    categoryId: req.query.categoryId ? String(req.query.categoryId) : undefined,
    technicianId: req.query.technicianId ? String(req.query.technicianId) : undefined,
    unassignedOnly: String(req.query.unassignedOnly) === 'true',
    sortOrder: (String(req.query.sortOrder) === 'asc' ? 'asc' : 'desc') as 'asc' | 'desc',
  };
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const file = req.file;
    const attachmentUrl = file ? `/uploads/${file.filename}` : null;
    const attachmentName = file ? file.originalname : null;

    const ticket = await ticketService.createTicket({
      clientId: req.user!.id,
      subject: req.body.subject,
      description: req.body.description,
      categoryId: req.body.categoryId,
      priority: req.body.priority,
      attachmentUrl,
      attachmentName,
    });

    res.status(201).json({
      success: true,
      message: `Incidencia registrada con código ${ticket.code}`,
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
}

export async function listAll(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await ticketService.listTickets({
      user: req.user!,
      scope: 'all',
      ...parseTicketQuery(req),
    });
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function listMyTickets(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await ticketService.listTickets({
      user: req.user!,
      scope: 'my-tickets',
      ...parseTicketQuery(req),
    });
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function listAssigned(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await ticketService.listTickets({
      user: req.user!,
      scope: 'assigned',
      ...parseTicketQuery(req),
    });
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const ticket = await ticketService.getTicketById(String(req.params.id), req.user!);
    res.json({ success: true, data: ticket });
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const ticket = await ticketService.updateTicketDetails(String(req.params.id), req.user!, req.body);
    res.json({
      success: true,
      message: 'Ticket actualizado correctamente',
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
}

export async function assign(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const ticket = await ticketService.assignTicket({
      ticketId: String(req.params.id),
      technicianId: req.body.technicianId,
      assignedById: req.user!.id,
      notes: req.body.notes,
    });
    res.json({
      success: true,
      message: `Ticket ${ticket.code} asignado correctamente`,
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await ticketService.updateTicketStatus({
      ticketId: String(req.params.id),
      user: req.user!,
      newStatus: req.body.status,
      observation: req.body.observation,
    });
    res.json({
      success: true,
      message: `Estado del ticket ${result.ticket.code} actualizado correctamente`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const history = await ticketService.getTicketHistory(String(req.params.id), req.user!);
    res.json({ success: true, data: history });
  } catch (error) {
    next(error);
  }
}

export async function addComment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const comment = await ticketService.addTicketComment({
      ticketId: String(req.params.id),
      user: req.user!,
      content: req.body.content,
      isInternal: req.body.isInternal,
    });
    res.status(201).json({
      success: true,
      message: 'Comentario agregado correctamente',
      data: comment,
    });
  } catch (error) {
    next(error);
  }
}
