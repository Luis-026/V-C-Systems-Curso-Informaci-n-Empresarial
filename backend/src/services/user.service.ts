import bcrypt from 'bcrypt';
import { Prisma, RoleName } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';

export async function listUsers(params: {
  page: number;
  limit: number;
  search?: string;
  role?: RoleName;
  isActive?: boolean;
}) {
  const { page, limit, search, role, isActive } = params;
  const where: Prisma.UserWhereInput = {};

  if (role) where.role = { name: role };
  if (typeof isActive === 'boolean') where.isActive = isActive;

  if (search && search.trim()) {
    const q = search.trim();
    where.OR = [
      { fullName: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        fullName: true,
        email: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        role: { select: { id: true, name: true, displayName: true } },
        company: { select: { id: true, name: true } },
        sla: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.user.count({ where }),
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

export async function listActiveTechnicians() {
  return prisma.user.findMany({
    where: {
      role: { name: RoleName.TECHNICIAN },
      isActive: true,
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      _count: {
        select: {
          assignedTickets: {
            where: { status: { in: ['OPEN', 'IN_PROGRESS'] } },
          },
        },
      },
    },
    orderBy: { fullName: 'asc' },
  });
}

export async function getUserById(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      fullName: true,
      email: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      role: { select: { id: true, name: true, displayName: true } },
      company: { select: { id: true, name: true } },
      sla: { select: { id: true, name: true } },
    },
  });

  if (!user) {
    throw new AppError('Usuario no encontrado', 404, 'USER_NOT_FOUND');
  }
  return user;
}

export async function createUser(data: {
  fullName: string;
  email: string;
  password: string;
  role: RoleName;
  companyId?: string | null;
  slaId?: string | null;
  isActive?: boolean;
}) {
  const normalizedEmail = data.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) {
    throw new AppError('Ya existe un usuario registrado con ese correo electrónico', 409, 'DUPLICATE_EMAIL');
  }

  const role = await prisma.role.findUnique({ where: { name: data.role } });
  if (!role) {
    throw new AppError('El rol especificado no existe', 400, 'INVALID_ROLE');
  }

  if (data.companyId) {
    const company = await prisma.company.findUnique({ where: { id: data.companyId } });
    if (!company) {
      throw new AppError('La empresa asociada no existe', 400, 'INVALID_COMPANY');
    }
  }

  if (data.slaId) {
    const sla = await prisma.sLA.findUnique({ where: { id: data.slaId } });
    if (!sla) {
      throw new AppError('El SLA seleccionado no existe', 400, 'INVALID_SLA');
    }
  }

  const passwordHash = await bcrypt.hash(data.password, 10);

  return prisma.user.create({
    data: {
      fullName: data.fullName,
      email: normalizedEmail,
      passwordHash,
      roleId: role.id,
      companyId: data.role === RoleName.CLIENT ? data.companyId ?? null : null,
      slaId: data.role === RoleName.CLIENT ? data.slaId ?? null : null,
      isActive: data.isActive ?? true,
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      isActive: true,
      createdAt: true,
      role: { select: { id: true, name: true, displayName: true } },
      company: { select: { id: true, name: true } },
      sla: { select: { id: true, name: true } },
    },
  });
}

export async function updateUser(
  userId: string,
  data: {
    fullName?: string;
    email?: string;
    password?: string;
    role?: RoleName;
    companyId?: string | null;
    slaId?: string | null;
    isActive?: boolean;
  }
) {
  const existingUser = await prisma.user.findUnique({
    where: { id: userId },
    include: { role: true },
  });

  if (!existingUser) {
    throw new AppError('Usuario no encontrado', 404, 'USER_NOT_FOUND');
  }

  if (data.email) {
    const normalized = data.email.trim().toLowerCase();
    const duplicate = await prisma.user.findFirst({
      where: { email: normalized, id: { not: userId } },
    });
    if (duplicate) {
      throw new AppError('Ya existe otro usuario con ese correo electrónico', 409, 'DUPLICATE_EMAIL');
    }
    data.email = normalized;
  }

  let roleId = existingUser.roleId;
  const targetRole = data.role ?? existingUser.role.name;
  if (data.role) {
    const roleRecord = await prisma.role.findUnique({ where: { name: data.role } });
    if (!roleRecord) {
      throw new AppError('Rol inválido', 400, 'INVALID_ROLE');
    }
    roleId = roleRecord.id;
  }

  let passwordHash: string | undefined;
  if (data.password) {
    passwordHash = await bcrypt.hash(data.password, 10);
  }

  return prisma.user.update({
    where: { id: userId },
    data: {
      ...(data.fullName ? { fullName: data.fullName } : {}),
      ...(data.email ? { email: data.email } : {}),
      ...(passwordHash ? { passwordHash } : {}),
      roleId,
      companyId: targetRole === RoleName.CLIENT ? data.companyId : null,
      slaId: targetRole === RoleName.CLIENT ? data.slaId : null,
      ...(typeof data.isActive === 'boolean' ? { isActive: data.isActive } : {}),
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      isActive: true,
      createdAt: true,
      role: { select: { id: true, name: true, displayName: true } },
      company: { select: { id: true, name: true } },
      sla: { select: { id: true, name: true } },
    },
  });
}

export async function toggleUserStatus(userId: string, isActive: boolean, actorId: string) {
  if (userId === actorId && !isActive) {
    throw new AppError('No puedes desactivar tu propia cuenta mientras tienes sesión activa', 400, 'SELF_DEACTIVATE');
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError('Usuario no encontrado', 404, 'USER_NOT_FOUND');
  }

  return prisma.user.update({
    where: { id: userId },
    data: { isActive },
    select: {
      id: true,
      fullName: true,
      email: true,
      isActive: true,
      role: { select: { id: true, name: true, displayName: true } },
    },
  });
}
