import { beforeEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { RoleName, SlaTimeRule, TicketPriority, TicketStatus } from '@prisma/client';

const mockPrisma = vi.hoisted(() => ({
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
  user: {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    count: vi.fn(),
  },
  role: {
    findUnique: vi.fn(),
  },
  category: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
  sLA: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
  },
  ticket: {
    create: vi.fn(),
    update: vi.fn(),
    findUnique: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
    groupBy: vi.fn(),
  },
  ticketAssignment: {
    updateMany: vi.fn(),
    create: vi.fn(),
  },
  ticketHistory: {
    create: vi.fn(),
    findMany: vi.fn(),
  },
  ticketComment: {
    create: vi.fn(),
  },
  notification: {
    create: vi.fn(),
    update: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
  },
}));

const mockSendMail = vi.hoisted(() => vi.fn());

vi.mock('../config/prisma', () => ({
  prisma: mockPrisma,
}));

vi.mock('../config/mailer', () => ({
  getMailTransporter: () => ({
    sendMail: mockSendMail,
  }),
}));

import app from '../app';
import { env } from '../config/env';

function makeToken(id: string, email: string, role: RoleName) {
  return jwt.sign({ sub: id, email, role }, env.jwtSecret, { expiresIn: '1h' });
}

const clientUser = {
  id: '11111111-1111-4111-8111-111111111111',
  fullName: 'Cliente Demo',
  email: 'cliente@andina.pe',
  companyId: 'comp-1',
  slaId: null,
  isActive: true,
  role: { name: RoleName.CLIENT, displayName: 'Cliente' },
  company: {
    id: 'comp-1',
    name: 'Andina',
    sla: {
      id: 'sla-1',
      name: 'SLA Base',
      attentionTimeMinutes: 60,
      resolutionTimeMinutes: 240,
      timeRule: SlaTimeRule.CALENDAR_HOURS,
      businessStartHour: 9,
      businessEndHour: 18,
      businessDays: [1, 2, 3, 4, 5],
      isActive: true,
    },
  },
  sla: null,
};

const techUser = {
  id: '22222222-2222-4222-8222-222222222222',
  fullName: 'Técnico Demo',
  email: 'tecnico@vcsystems.com',
  companyId: null,
  slaId: null,
  isActive: true,
  role: { name: RoleName.TECHNICIAN, displayName: 'Técnico de soporte' },
};

const supervisorUser = {
  id: '33333333-3333-4333-8333-333333333333',
  fullName: 'Supervisor Demo',
  email: 'supervisor@vcsystems.com',
  companyId: null,
  slaId: null,
  isActive: true,
  role: { name: RoleName.SUPERVISOR, displayName: 'Supervisor' },
};

describe('API REST - Casos de prueba funcionales y de seguridad', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(async (fn: (tx: typeof mockPrisma) => Promise<unknown>) =>
      fn(mockPrisma)
    );
  });

  it('CN-SEG-009: rechaza peticiones sin token con 401 y bloquea reportes para Cliente con 403', async () => {
    const unauth = await request(app).get('/api/tickets/my-tickets');
    expect(unauth.status).toBe(401);

    mockPrisma.user.findUnique.mockResolvedValueOnce(clientUser);
    const clientToken = makeToken(clientUser.id, clientUser.email, RoleName.CLIENT);

    const forbidden = await request(app)
      .get('/api/reports/summary')
      .set('Authorization', `Bearer ${clientToken}`);
    expect(forbidden.status).toBe(403);
  });

  it('CN-TICKET-002: rechaza creación de ticket sin asunto o descripción obligatorios', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce(clientUser);
    const clientToken = makeToken(clientUser.id, clientUser.email, RoleName.CLIENT);

    const res = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        subject: '',
        description: '',
        categoryId: '44444444-4444-4444-8444-444444444444',
      });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('CN-TICKET-001: cliente autenticado registra incidencia válida y recibe código VYC-000001', async () => {
    const catId = '44444444-4444-4444-8444-444444444444';
    mockPrisma.user.findUnique
      .mockResolvedValueOnce(clientUser) // authenticate
      .mockResolvedValueOnce(clientUser); // resolveApplicableSla
    mockPrisma.category.findUnique.mockResolvedValueOnce({ id: catId, name: 'Hardware', isActive: true });
    mockPrisma.ticket.create.mockResolvedValueOnce({
      id: 'ticket-1',
      ticketSequence: 1,
      code: 'TEMP-1',
    });
    mockPrisma.ticket.update.mockResolvedValueOnce({
      id: 'ticket-1',
      ticketSequence: 1,
      code: 'VYC-000001',
      subject: 'Equipo no enciende',
      description: 'El equipo no inicia.',
      priority: TicketPriority.HIGH,
      status: TicketStatus.OPEN,
    });
    mockPrisma.ticketHistory.create.mockResolvedValueOnce({ id: 'hist-1' });

    const clientToken = makeToken(clientUser.id, clientUser.email, RoleName.CLIENT);
    const res = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        subject: 'Equipo no enciende',
        description: 'El equipo no inicia.',
        categoryId: catId,
        priority: TicketPriority.HIGH,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.code).toBe('VYC-000001');
    expect(res.body.data.status).toBe(TicketStatus.OPEN);
  });

  it('CN-CONSULTA-003: cliente no puede consultar el ticket de otro cliente', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce(clientUser);
    mockPrisma.ticket.findUnique.mockResolvedValueOnce({
      id: 'ticket-other',
      clientId: '99999999-9999-4999-8999-999999999999',
      assignedTechnicianId: null,
    });

    const clientToken = makeToken(clientUser.id, clientUser.email, RoleName.CLIENT);
    const res = await request(app)
      .get('/api/tickets/ticket-other')
      .set('Authorization', `Bearer ${clientToken}`);

    expect(res.status).toBe(403);
  });

  it('CN-ASIG-004: rechaza asignación a un usuario que no tiene rol Técnico', async () => {
    mockPrisma.user.findUnique
      .mockResolvedValueOnce(supervisorUser) // authenticate
      .mockResolvedValueOnce(clientUser); // target user is CLIENT, not TECHNICIAN
    mockPrisma.ticket.findUnique.mockResolvedValueOnce({
      id: 'ticket-1',
      status: TicketStatus.OPEN,
      assignedTechnicianId: null,
    });

    const supToken = makeToken(supervisorUser.id, supervisorUser.email, RoleName.SUPERVISOR);
    const res = await request(app)
      .patch('/api/tickets/ticket-1/assign')
      .set('Authorization', `Bearer ${supToken}`)
      .send({ technicianId: clientUser.id });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('USER_NOT_TECHNICIAN');
  });

  it('CN-ESTADO-005 y CN-CORREO-006: actualiza estado aunque SMTP falle sin revertir la transición', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce(techUser);
    mockPrisma.ticket.findUnique.mockResolvedValueOnce({
      id: 'ticket-1',
      code: 'VYC-000001',
      subject: 'Equipo no enciende',
      status: TicketStatus.OPEN,
      assignedTechnicianId: techUser.id,
      createdAt: new Date('2026-11-10T10:00:00Z'),
      firstAttentionAt: null,
      resolvedAt: null,
      closedAt: null,
      client: { id: clientUser.id, fullName: clientUser.fullName, email: clientUser.email },
      sla: null,
    });
    mockPrisma.ticket.update.mockResolvedValueOnce({
      id: 'ticket-1',
      code: 'VYC-000001',
      subject: 'Equipo no enciende',
      status: TicketStatus.IN_PROGRESS,
    });
    mockPrisma.ticketHistory.create.mockResolvedValueOnce({ id: 'hist-2' });
    mockPrisma.notification.create.mockResolvedValueOnce({ id: 'notif-1' });
    mockSendMail.mockRejectedValueOnce(new Error('SMTP connection timeout'));
    mockPrisma.notification.update.mockResolvedValueOnce({
      id: 'notif-1',
      status: 'FAILED',
      errorMessage: 'SMTP connection timeout',
    });

    const techToken = makeToken(techUser.id, techUser.email, RoleName.TECHNICIAN);
    const res = await request(app)
      .patch('/api/tickets/ticket-1/status')
      .set('Authorization', `Bearer ${techToken}`)
      .send({ status: TicketStatus.IN_PROGRESS, observation: 'Iniciando diagnóstico' });

    expect(res.status).toBe(200);
    expect(res.body.data.ticket.status).toBe(TicketStatus.IN_PROGRESS);
    expect(res.body.data.notification.status).toBe('FAILED');
    expect(res.body.data.notification.errorMessage).toBe('SMTP connection timeout');
  });

  it('CN-REPORTE-007 y CN-SLA-008: calcula resumen sin divisiones entre cero cuando hay 0 tickets', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce(supervisorUser);
    mockPrisma.ticket.count.mockResolvedValue(0);
    mockPrisma.ticket.groupBy.mockResolvedValue([]);
    mockPrisma.user.findMany.mockResolvedValue([]);
    mockPrisma.category.findMany.mockResolvedValue([]);
    mockPrisma.ticket.findMany.mockResolvedValue([]);

    const supToken = makeToken(supervisorUser.id, supervisorUser.email, RoleName.SUPERVISOR);
    const res = await request(app)
      .get('/api/reports/summary')
      .set('Authorization', `Bearer ${supToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.totalTickets).toBe(0);
    expect(res.body.data.slaCompliance.compliancePercentage).toBe(0);
    expect(res.body.data.averageAttentionTime.averageResolutionMinutes).toBe(0);
  });

  it('rechaza inicio de sesión con credenciales incorrectas (401)', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce(null);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'noexiste@vcsystems.com', password: 'wrong' });

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('INVALID_CREDENTIALS');
  });

  it('rechaza creación de usuario con correo duplicado (409)', async () => {
    mockPrisma.user.findUnique
      .mockResolvedValueOnce(supervisorUser) // authenticate
      .mockResolvedValueOnce(clientUser); // duplicate check

    const supToken = makeToken(supervisorUser.id, supervisorUser.email, RoleName.SUPERVISOR);
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${supToken}`)
      .send({
        fullName: 'Otro Usuario',
        email: clientUser.email,
        password: 'Password123!',
        role: RoleName.CLIENT,
      });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('DUPLICATE_EMAIL');
  });

  it('retorna 404 al consultar un ticket inexistente y 403 si técnico intenta actualizar ticket no asignado', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce(supervisorUser);
    mockPrisma.ticket.findUnique.mockResolvedValueOnce(null);

    const supToken = makeToken(supervisorUser.id, supervisorUser.email, RoleName.SUPERVISOR);
    const notFoundRes = await request(app)
      .get('/api/tickets/no-existe')
      .set('Authorization', `Bearer ${supToken}`);
    expect(notFoundRes.status).toBe(404);

    mockPrisma.user.findUnique.mockResolvedValueOnce(techUser);
    mockPrisma.ticket.findUnique.mockResolvedValueOnce({
      id: 'ticket-2',
      status: TicketStatus.OPEN,
      assignedTechnicianId: 'other-tech-id',
      client: clientUser,
      sla: null,
    });

    const techToken = makeToken(techUser.id, techUser.email, RoleName.TECHNICIAN);
    const forbiddenRes = await request(app)
      .patch('/api/tickets/ticket-2/status')
      .set('Authorization', `Bearer ${techToken}`)
      .send({ status: TicketStatus.IN_PROGRESS });
    expect(forbiddenRes.status).toBe(403);
  });

  it('reporta 503 en /api/health cuando la conexión a Supabase falla', async () => {
    mockPrisma.$queryRaw.mockRejectedValueOnce(new Error('Connection refused'));
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(503);
    expect(res.body.database).toBe('disconnected');
  });
});
