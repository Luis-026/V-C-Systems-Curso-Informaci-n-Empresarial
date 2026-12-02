import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';

export async function loginUser(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: {
      role: true,
      company: {
        select: { id: true, name: true },
      },
    },
  });

  if (!user) {
    throw new AppError('Credenciales inválidas', 401, 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new AppError('Tu cuenta se encuentra desactivada. Contacta al supervisor.', 403, 'USER_INACTIVE');
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Credenciales inválidas', 401, 'INVALID_CREDENTIALS');
  }

  const token = jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role.name,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn } as SignOptions
  );

  return {
    token,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role.name,
      roleDisplayName: user.role.displayName,
      company: user.company,
      isActive: user.isActive,
    },
  };
}

export async function getCurrentUserProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      role: true,
      company: { select: { id: true, name: true } },
      sla: { select: { id: true, name: true } },
    },
  });

  if (!user) {
    throw new AppError('Usuario no encontrado', 404, 'USER_NOT_FOUND');
  }

  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role.name,
    roleDisplayName: user.role.displayName,
    company: user.company,
    sla: user.sla,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}
