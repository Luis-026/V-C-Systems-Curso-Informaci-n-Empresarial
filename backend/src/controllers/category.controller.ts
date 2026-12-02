import { NextFunction, Request, Response } from 'express';
import * as categoryService from '../services/category.service';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const onlyActive = String(req.query.onlyActive) === 'true';
    const categories = await categoryService.listCategories(onlyActive);
    res.json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const category = await categoryService.createCategory(req.body);
    res.status(201).json({
      success: true,
      message: 'Categoría creada correctamente',
      data: category,
    });
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const category = await categoryService.updateCategory(String(req.params.id), req.body);
    res.json({
      success: true,
      message: 'Categoría actualizada correctamente',
      data: category,
    });
  } catch (error) {
    next(error);
  }
}

export async function toggleStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const category = await categoryService.toggleCategoryStatus(String(req.params.id), req.body.isActive);
    res.json({
      success: true,
      message: `Categoría ${category.isActive ? 'activada' : 'desactivada'} correctamente`,
      data: category,
    });
  } catch (error) {
    next(error);
  }
}
