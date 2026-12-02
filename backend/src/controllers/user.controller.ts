import { NextFunction, Request, Response } from 'express';
import { RoleName } from '@prisma/client';
import * as userService from '../services/user.service';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 10)));
    const search = req.query.search ? String(req.query.search) : undefined;
    const role = req.query.role ? (String(req.query.role) as RoleName) : undefined;
    const isActive =
      req.query.isActive !== undefined ? String(req.query.isActive) === 'true' : undefined;

    const result = await userService.listUsers({ page, limit, search, role, isActive });
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function listTechnicians(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const technicians = await userService.listActiveTechnicians();
    res.json({ success: true, data: technicians });
  } catch (error) {
    next(error);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await userService.getUserById(String(req.params.id));
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await userService.createUser(req.body);
    res.status(201).json({
      success: true,
      message: 'Usuario registrado correctamente',
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await userService.updateUser(String(req.params.id), req.body);
    res.json({
      success: true,
      message: 'Usuario actualizado correctamente',
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

export async function toggleStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await userService.toggleUserStatus(String(req.params.id), req.body.isActive, req.user!.id);
    res.json({
      success: true,
      message: `Usuario ${user.isActive ? 'activado' : 'desactivado'} correctamente`,
      data: user,
    });
  } catch (error) {
    next(error);
  }
}
