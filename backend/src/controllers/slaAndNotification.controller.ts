import { NextFunction, Request, Response } from 'express';
import { NotificationStatus } from '@prisma/client';
import * as slaService from '../services/sla.service';
import * as notificationService from '../services/notification.service';

export async function listSlas(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const onlyActive = String(req.query.onlyActive) === 'true';
    const slas = await slaService.listSlas(onlyActive);
    res.json({ success: true, data: slas });
  } catch (error) {
    next(error);
  }
}

export async function createSla(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const sla = await slaService.createSla(req.body);
    res.status(201).json({
      success: true,
      message: 'Configuración de SLA creada correctamente',
      data: sla,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateSla(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const sla = await slaService.updateSla(String(req.params.id), req.body);
    res.json({
      success: true,
      message: 'Configuración de SLA actualizada correctamente',
      data: sla,
    });
  } catch (error) {
    next(error);
  }
}

export async function listNotifications(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const status = req.query.status ? (String(req.query.status) as NotificationStatus) : undefined;
    const ticketId = req.query.ticketId ? String(req.query.ticketId) : undefined;

    const data = await notificationService.listNotifications({ page, limit, status, ticketId });
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
