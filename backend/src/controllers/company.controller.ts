import { NextFunction, Request, Response } from 'express';
import * as companyService from '../services/company.service';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const onlyActive = String(req.query.onlyActive) === 'true';
    const companies = await companyService.listCompanies(onlyActive);
    res.json({ success: true, data: companies });
  } catch (error) {
    next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const company = await companyService.createCompany(req.body);
    res.status(201).json({
      success: true,
      message: 'Empresa registrada correctamente',
      data: company,
    });
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const company = await companyService.updateCompany(String(req.params.id), req.body);
    res.json({
      success: true,
      message: 'Empresa actualizada correctamente',
      data: company,
    });
  } catch (error) {
    next(error);
  }
}

export async function toggleStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const company = await companyService.toggleCompanyStatus(String(req.params.id), req.body.isActive);
    res.json({
      success: true,
      message: `Empresa ${company.isActive ? 'activada' : 'desactivada'} correctamente`,
      data: company,
    });
  } catch (error) {
    next(error);
  }
}
