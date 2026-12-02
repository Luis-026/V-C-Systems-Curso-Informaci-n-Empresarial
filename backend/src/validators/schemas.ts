import { z } from 'zod';
import { RoleName, SlaTimeRule, TicketPriority, TicketStatus } from '@prisma/client';

export const loginSchema = z.object({
  email: z.string().trim().email('Debe ingresar un correo electrónico válido'),
  password: z.string().min(1, 'La contraseña es requerida'),
});

export const createUserSchema = z.object({
  fullName: z.string().trim().min(3, 'El nombre completo debe tener al menos 3 caracteres').max(120),
  email: z.string().trim().email('Correo electrónico inválido').toLowerCase(),
  password: z.string().min(6, 'La contraseña inicial debe tener al menos 6 caracteres').max(100),
  role: z.nativeEnum(RoleName, { errorMap: () => ({ message: 'Rol inválido' }) }),
  companyId: z.string().uuid('Empresa inválida').nullable().optional(),
  slaId: z.string().uuid('SLA inválido').nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

export const updateUserSchema = z.object({
  fullName: z.string().trim().min(3, 'El nombre completo debe tener al menos 3 caracteres').max(120).optional(),
  email: z.string().trim().email('Correo electrónico inválido').toLowerCase().optional(),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres').max(100).optional(),
  role: z.nativeEnum(RoleName, { errorMap: () => ({ message: 'Rol inválido' }) }).optional(),
  companyId: z.string().uuid('Empresa inválida').nullable().optional(),
  slaId: z.string().uuid('SLA inválido').nullable().optional(),
  isActive: z.boolean().optional(),
});

export const toggleStatusSchema = z.object({
  isActive: z.boolean(),
});

export const createCompanySchema = z.object({
  name: z.string().trim().min(2, 'El nombre de la empresa es obligatorio').max(150),
  ruc: z.string().trim().max(30).nullable().optional(),
  contactEmail: z.string().trim().email('Correo de contacto inválido').nullable().optional().or(z.literal('')),
  contactPhone: z.string().trim().max(40).nullable().optional(),
  slaId: z.string().uuid('SLA inválido').nullable().optional(),
});

export const updateCompanySchema = createCompanySchema.partial();

export const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'El nombre de la categoría es obligatorio').max(80),
  description: z.string().trim().max(300).nullable().optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

export const createTicketSchema = z.object({
  subject: z.string().trim().min(3, 'El asunto es obligatorio y debe tener al menos 3 caracteres').max(180),
  description: z.string().trim().min(5, 'La descripción es obligatoria').max(5000),
  categoryId: z.string().uuid('Debe seleccionar una categoría válida'),
  priority: z.nativeEnum(TicketPriority).optional().default(TicketPriority.MEDIUM),
});

export const updateTicketSchema = z.object({
  subject: z.string().trim().min(3).max(180).optional(),
  description: z.string().trim().min(5).max(5000).optional(),
  categoryId: z.string().uuid().optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
});

export const assignTicketSchema = z.object({
  technicianId: z.string().uuid('Debe seleccionar un técnico válido'),
  notes: z.string().trim().max(500).optional(),
});

export const updateTicketStatusSchema = z.object({
  status: z.nativeEnum(TicketStatus, { errorMap: () => ({ message: 'Estado de ticket inválido' }) }),
  observation: z.string().trim().max(2000).optional(),
});

export const createCommentSchema = z.object({
  content: z.string().trim().min(1, 'El comentario no puede estar vacío').max(3000),
  isInternal: z.boolean().optional().default(false),
});

export const slaSchema = z
  .object({
    name: z.string().trim().min(2, 'El nombre del SLA es obligatorio').max(120),
    description: z.string().trim().max(400).nullable().optional(),
    attentionTimeMinutes: z.coerce.number().int().positive('El tiempo objetivo de atención debe ser mayor a 0'),
    resolutionTimeMinutes: z.coerce.number().int().positive('El tiempo objetivo de resolución debe ser mayor a 0'),
    timeRule: z.nativeEnum(SlaTimeRule),
    businessStartHour: z.coerce.number().int().min(0).max(23).default(9),
    businessEndHour: z.coerce.number().int().min(1).max(24).default(18),
    businessDays: z.array(z.coerce.number().int().min(0).max(6)).min(1).default([1, 2, 3, 4, 5]),
    isDefault: z.boolean().optional().default(false),
    isActive: z.boolean().optional().default(true),
  })
  .refine((data) => data.resolutionTimeMinutes >= data.attentionTimeMinutes, {
    message: 'El tiempo de resolución debe ser mayor o igual al tiempo de atención',
    path: ['resolutionTimeMinutes'],
  })
  .refine((data) => data.businessEndHour > data.businessStartHour, {
    message: 'La hora de fin laboral debe ser posterior a la hora de inicio',
    path: ['businessEndHour'],
  });

export const updateSlaSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(400).nullable().optional(),
  attentionTimeMinutes: z.coerce.number().int().positive().optional(),
  resolutionTimeMinutes: z.coerce.number().int().positive().optional(),
  timeRule: z.nativeEnum(SlaTimeRule).optional(),
  businessStartHour: z.coerce.number().int().min(0).max(23).optional(),
  businessEndHour: z.coerce.number().int().min(1).max(24).optional(),
  businessDays: z.array(z.coerce.number().int().min(0).max(6)).min(1).optional(),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional(),
});
