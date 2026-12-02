import { NextFunction, Request, Response } from 'express';
import { TicketStatus } from '@prisma/client';
import * as reportService from '../services/report.service';

function extractFilters(req: Request): reportService.ReportFilters {
  return {
    startDate: req.query.startDate ? String(req.query.startDate) : undefined,
    endDate: req.query.endDate ? String(req.query.endDate) : undefined,
    categoryId: req.query.categoryId ? String(req.query.categoryId) : undefined,
    technicianId: req.query.technicianId ? String(req.query.technicianId) : undefined,
    status: req.query.status ? (String(req.query.status) as TicketStatus) : undefined,
  };
}

export async function summary(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await reportService.getReportsSummary(extractFilters(req));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function ticketsByStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await reportService.getTicketsByStatusReport(extractFilters(req));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function ticketsByTechnician(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await reportService.getTicketsByTechnicianReport(extractFilters(req));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function ticketsByCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await reportService.getTicketsByCategoryReport(extractFilters(req));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function averageAttentionTime(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await reportService.getAverageAttentionTimeReport(extractFilters(req));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function slaCompliance(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await reportService.getSlaComplianceReport(extractFilters(req));
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
