import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';

export async function listCategories(onlyActive = false) {
  return prisma.category.findMany({
    where: onlyActive ? { isActive: true } : undefined,
    include: {
      _count: { select: { tickets: true } },
    },
    orderBy: { name: 'asc' },
  });
}

export async function createCategory(data: { name: string; description?: string | null }) {
  const existing = await prisma.category.findFirst({
    where: { name: { equals: data.name.trim(), mode: 'insensitive' } },
  });
  if (existing) {
    throw new AppError('Ya existe una categoría con ese nombre', 409, 'DUPLICATE_CATEGORY');
  }

  return prisma.category.create({
    data: {
      name: data.name.trim(),
      description: data.description?.trim() || null,
      isActive: true,
    },
  });
}

export async function updateCategory(id: string, data: { name?: string; description?: string | null }) {
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) {
    throw new AppError('Categoría no encontrada', 404, 'CATEGORY_NOT_FOUND');
  }

  if (data.name) {
    const duplicate = await prisma.category.findFirst({
      where: {
        name: { equals: data.name.trim(), mode: 'insensitive' },
        id: { not: id },
      },
    });
    if (duplicate) {
      throw new AppError('Ya existe otra categoría con ese nombre', 409, 'DUPLICATE_CATEGORY');
    }
  }

  return prisma.category.update({
    where: { id },
    data: {
      ...(data.name ? { name: data.name.trim() } : {}),
      ...(data.description !== undefined ? { description: data.description?.trim() || null } : {}),
    },
  });
}

export async function toggleCategoryStatus(id: string, isActive: boolean) {
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) {
    throw new AppError('Categoría no encontrada', 404, 'CATEGORY_NOT_FOUND');
  }

  return prisma.category.update({
    where: { id },
    data: { isActive },
  });
}
