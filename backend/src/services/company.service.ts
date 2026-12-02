import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';

export async function listCompanies(onlyActive = false) {
  return prisma.company.findMany({
    where: onlyActive ? { isActive: true } : undefined,
    include: {
      sla: { select: { id: true, name: true } },
      _count: { select: { users: true, tickets: true } },
    },
    orderBy: { name: 'asc' },
  });
}

export async function createCompany(data: {
  name: string;
  ruc?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  slaId?: string | null;
}) {
  if (data.slaId) {
    const sla = await prisma.sLA.findUnique({ where: { id: data.slaId } });
    if (!sla) {
      throw new AppError('El SLA seleccionado no existe', 400, 'INVALID_SLA');
    }
  }

  return prisma.company.create({
    data: {
      name: data.name.trim(),
      ruc: data.ruc?.trim() || null,
      contactEmail: data.contactEmail?.trim() || null,
      contactPhone: data.contactPhone?.trim() || null,
      slaId: data.slaId || null,
      isActive: true,
    },
    include: {
      sla: { select: { id: true, name: true } },
    },
  });
}

export async function updateCompany(
  id: string,
  data: {
    name?: string;
    ruc?: string | null;
    contactEmail?: string | null;
    contactPhone?: string | null;
    slaId?: string | null;
  }
) {
  const company = await prisma.company.findUnique({ where: { id } });
  if (!company) {
    throw new AppError('Empresa no encontrada', 404, 'COMPANY_NOT_FOUND');
  }

  if (data.slaId) {
    const sla = await prisma.sLA.findUnique({ where: { id: data.slaId } });
    if (!sla) {
      throw new AppError('El SLA seleccionado no existe', 400, 'INVALID_SLA');
    }
  }

  return prisma.company.update({
    where: { id },
    data: {
      ...(data.name ? { name: data.name.trim() } : {}),
      ...(data.ruc !== undefined ? { ruc: data.ruc?.trim() || null } : {}),
      ...(data.contactEmail !== undefined ? { contactEmail: data.contactEmail?.trim() || null } : {}),
      ...(data.contactPhone !== undefined ? { contactPhone: data.contactPhone?.trim() || null } : {}),
      ...(data.slaId !== undefined ? { slaId: data.slaId || null } : {}),
    },
    include: {
      sla: { select: { id: true, name: true } },
    },
  });
}

export async function toggleCompanyStatus(id: string, isActive: boolean) {
  const company = await prisma.company.findUnique({ where: { id } });
  if (!company) {
    throw new AppError('Empresa no encontrada', 404, 'COMPANY_NOT_FOUND');
  }

  return prisma.company.update({
    where: { id },
    data: { isActive },
  });
}
