import 'dotenv/config';
import { PrismaClient, RoleName, TicketPriority, TicketStatus, SlaTimeRule } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando seeder idempotente de V&C Systems - Help Desk...');

  // 1. Roles base (idempotente mediante upsert)
  const rolesData: Array<{ name: RoleName; displayName: string; description: string }> = [
    {
      name: RoleName.CLIENT,
      displayName: 'Cliente',
      description: 'Usuario perteneciente a una empresa cliente que registra y consulta sus incidencias.',
    },
    {
      name: RoleName.TECHNICIAN,
      displayName: 'Técnico de soporte',
      description: 'Especialista responsable de atender y actualizar los tickets asignados.',
    },
    {
      name: RoleName.SUPERVISOR,
      displayName: 'Supervisor',
      description: 'Responsable del área de soporte técnico, asignaciones, usuarios, SLA y reportes.',
    },
  ];

  const rolesMap = new Map<RoleName, string>();
  for (const r of rolesData) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      update: { displayName: r.displayName, description: r.description },
      create: r,
    });
    rolesMap.set(r.name, role.id);
  }

  // 2. Configuraciones de SLA de ejemplo (editables desde el panel de Supervisor)
  // Nota: Los tiempos son ejemplos provisionales documentados; no representan valores obligatorios fijos.
  const slaStandard = await prisma.sLA.upsert({
    where: { name: 'SLA Estándar (Ejemplo configurable)' },
    update: {},
    create: {
      name: 'SLA Estándar (Ejemplo configurable)',
      description:
        'Configuración provisional de ejemplo en horario laboral (L-V 09:00-18:00). Modificable desde el módulo SLA.',
      attentionTimeMinutes: 120,
      resolutionTimeMinutes: 480,
      timeRule: SlaTimeRule.BUSINESS_HOURS,
      businessStartHour: 9,
      businessEndHour: 18,
      businessDays: [1, 2, 3, 4, 5],
      isDefault: true,
      isActive: true,
    },
  });

  const slaPriority24x7 = await prisma.sLA.upsert({
    where: { name: 'SLA Continuo 24/7 (Ejemplo configurable)' },
    update: {},
    create: {
      name: 'SLA Continuo 24/7 (Ejemplo configurable)',
      description:
        'Configuración provisional de ejemplo en horas calendario continuas. Modificable desde el módulo SLA.',
      attentionTimeMinutes: 60,
      resolutionTimeMinutes: 240,
      timeRule: SlaTimeRule.CALENDAR_HOURS,
      businessStartHour: 0,
      businessEndHour: 24,
      businessDays: [0, 1, 2, 3, 4, 5, 6],
      isDefault: false,
      isActive: true,
    },
  });

  // 3. Empresas clientes de prueba
  const companyAndina = await prisma.company.upsert({
    where: { name: 'Corporación Andina S.A.C.' },
    update: {},
    create: {
      name: 'Corporación Andina S.A.C.',
      ruc: '20541234567',
      contactEmail: 'ti@corporacionandina.pe',
      contactPhone: '+51 1 445-8900',
      slaId: slaStandard.id,
      isActive: true,
    },
  });

  const companyLogistica = await prisma.company.upsert({
    where: { name: 'Logística Pacífico E.I.R.L.' },
    update: {},
    create: {
      name: 'Logística Pacífico E.I.R.L.',
      ruc: '20609876543',
      contactEmail: 'sistemas@logisticapacifico.pe',
      contactPhone: '+51 1 320-1120',
      slaId: slaPriority24x7.id,
      isActive: true,
    },
  });

  // 4. Categorías iniciales
  const categoriesData = [
    { name: 'Hardware', description: 'Fallas físicas en equipos de cómputo, laptops, servidores o periféricos.' },
    { name: 'Software', description: 'Errores en aplicaciones, sistemas operativos, ofimática o licencias.' },
    { name: 'Redes', description: 'Problemas de conectividad, Wi-Fi, VPN, cableado o switches.' },
    { name: 'Acceso y cuentas', description: 'Restablecimiento de contraseñas, permisos, Active Directory y correos.' },
    { name: 'Impresoras', description: 'Configuración, atascos, drivers o conectividad de impresoras y escáneres.' },
    { name: 'Otros', description: 'Otras incidencias de soporte técnico no clasificadas en las anteriores.' },
  ];

  const categoriesMap = new Map<string, string>();
  for (const cat of categoriesData) {
    const saved = await prisma.category.upsert({
      where: { name: cat.name },
      update: {},
      create: { ...cat, isActive: true },
    });
    categoriesMap.set(cat.name, saved.id);
  }

  // 5. Usuarios de prueba (contraseña por defecto: VycSystems2026!)
  const defaultPasswordHash = await bcrypt.hash('VycSystems2026!', 10);

  const supervisor = await prisma.user.upsert({
    where: { email: 'supervisor@vcsystems.com' },
    update: {},
    create: {
      fullName: 'Carlos Mendoza (Supervisor)',
      email: 'supervisor@vcsystems.com',
      passwordHash: defaultPasswordHash,
      roleId: rolesMap.get(RoleName.SUPERVISOR)!,
      isActive: true,
    },
  });

  const tech1 = await prisma.user.upsert({
    where: { email: 'tecnico1@vcsystems.com' },
    update: {},
    create: {
      fullName: 'Ana Torres (Técnico N1)',
      email: 'tecnico1@vcsystems.com',
      passwordHash: defaultPasswordHash,
      roleId: rolesMap.get(RoleName.TECHNICIAN)!,
      isActive: true,
    },
  });

  const tech2 = await prisma.user.upsert({
    where: { email: 'tecnico2@vcsystems.com' },
    update: {},
    create: {
      fullName: 'Luis Paredes (Técnico N2)',
      email: 'tecnico2@vcsystems.com',
      passwordHash: defaultPasswordHash,
      roleId: rolesMap.get(RoleName.TECHNICIAN)!,
      isActive: true,
    },
  });

  const client1 = await prisma.user.upsert({
    where: { email: 'cliente1@andina.pe' },
    update: {},
    create: {
      fullName: 'María Elena Quispe',
      email: 'cliente1@andina.pe',
      passwordHash: defaultPasswordHash,
      roleId: rolesMap.get(RoleName.CLIENT)!,
      companyId: companyAndina.id,
      slaId: slaStandard.id,
      isActive: true,
    },
  });

  const client2 = await prisma.user.upsert({
    where: { email: 'cliente2@pacifico.pe' },
    update: {},
    create: {
      fullName: 'Jorge Salazar',
      email: 'cliente2@pacifico.pe',
      passwordHash: defaultPasswordHash,
      roleId: rolesMap.get(RoleName.CLIENT)!,
      companyId: companyLogistica.id,
      slaId: slaPriority24x7.id,
      isActive: true,
    },
  });

  // 6. Tickets de ejemplo (solo se insertan si no existe el código específico, preservando datos reales)
  const now = new Date();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 60 * 60 * 1000);
  const hoursLater = (base: Date, h: number) => new Date(base.getTime() + h * 60 * 60 * 1000);

  const existingTickets = await prisma.ticket.count();
  if (existingTickets === 0) {
    // Ticket 1: Resuelto dentro de SLA
    const t1Created = hoursAgo(10);
    const t1 = await prisma.ticket.create({
      data: {
        code: 'VYC-000001',
        subject: 'Falla de conexión VPN en sucursal norte',
        description:
          'El equipo de contabilidad no logra establecer conexión con la VPN corporativa desde las 08:30 a.m.',
        priority: TicketPriority.HIGH,
        status: TicketStatus.RESOLVED,
        clientId: client1.id,
        companyId: companyAndina.id,
        categoryId: categoriesMap.get('Redes')!,
        assignedTechnicianId: tech1.id,
        slaId: slaStandard.id,
        createdAt: t1Created,
        assignedAt: hoursLater(t1Created, 0.5),
        firstAttentionAt: hoursLater(t1Created, 1),
        resolvedAt: hoursLater(t1Created, 3),
        attentionDueAt: hoursLater(t1Created, 2),
        resolutionDueAt: hoursLater(t1Created, 8),
        slaAttentionMet: true,
        slaResolutionMet: true,
        slaMet: true,
      },
    });

    await prisma.ticketAssignment.create({
      data: {
        ticketId: t1.id,
        technicianId: tech1.id,
        assignedById: supervisor.id,
        assignedAt: hoursLater(t1Created, 0.5),
        isCurrent: true,
        notes: 'Asignado para revisión remota de túnel VPN.',
      },
    });

    await prisma.ticketHistory.createMany({
      data: [
        {
          ticketId: t1.id,
          changedById: client1.id,
          previousStatus: null,
          newStatus: TicketStatus.OPEN,
          action: 'CREATED',
          comment: 'Incidencia registrada por el cliente.',
          createdAt: t1Created,
        },
        {
          ticketId: t1.id,
          changedById: supervisor.id,
          previousStatus: TicketStatus.OPEN,
          newStatus: TicketStatus.OPEN,
          action: 'ASSIGNED',
          comment: `Asignado al técnico ${tech1.fullName}.`,
          createdAt: hoursLater(t1Created, 0.5),
        },
        {
          ticketId: t1.id,
          changedById: tech1.id,
          previousStatus: TicketStatus.OPEN,
          newStatus: TicketStatus.IN_PROGRESS,
          action: 'STATUS_CHANGED',
          comment: 'Se inicia diagnóstico remoto del cliente VPN.',
          createdAt: hoursLater(t1Created, 1),
        },
        {
          ticketId: t1.id,
          changedById: tech1.id,
          previousStatus: TicketStatus.IN_PROGRESS,
          newStatus: TicketStatus.RESOLVED,
          action: 'STATUS_CHANGED',
          comment: 'Certificado renovado y perfil VPN restablecido correctamente.',
          createdAt: hoursLater(t1Created, 3),
        },
      ],
    });

    // Ticket 2: En proceso
    const t2Created = hoursAgo(4);
    const t2 = await prisma.ticket.create({
      data: {
        code: 'VYC-000002',
        subject: 'Impresora de almacén no responde en red',
        description: 'La impresora térmica Zebra aparece sin conexión al enviar etiquetas de despacho.',
        priority: TicketPriority.CRITICAL,
        status: TicketStatus.IN_PROGRESS,
        clientId: client2.id,
        companyId: companyLogistica.id,
        categoryId: categoriesMap.get('Impresoras')!,
        assignedTechnicianId: tech2.id,
        slaId: slaPriority24x7.id,
        createdAt: t2Created,
        assignedAt: hoursLater(t2Created, 0.25),
        firstAttentionAt: hoursLater(t2Created, 0.5),
        attentionDueAt: hoursLater(t2Created, 1),
        resolutionDueAt: hoursLater(t2Created, 4),
        slaAttentionMet: true,
      },
    });

    await prisma.ticketAssignment.create({
      data: {
        ticketId: t2.id,
        technicianId: tech2.id,
        assignedById: supervisor.id,
        assignedAt: hoursLater(t2Created, 0.25),
        isCurrent: true,
        notes: 'Atención prioritaria en sitio/remota.',
      },
    });

    await prisma.ticketHistory.createMany({
      data: [
        {
          ticketId: t2.id,
          changedById: client2.id,
          previousStatus: null,
          newStatus: TicketStatus.OPEN,
          action: 'CREATED',
          comment: 'Incidencia registrada por el cliente.',
          createdAt: t2Created,
        },
        {
          ticketId: t2.id,
          changedById: supervisor.id,
          previousStatus: TicketStatus.OPEN,
          newStatus: TicketStatus.OPEN,
          action: 'ASSIGNED',
          comment: `Asignado al técnico ${tech2.fullName}.`,
          createdAt: hoursLater(t2Created, 0.25),
        },
        {
          ticketId: t2.id,
          changedById: tech2.id,
          previousStatus: TicketStatus.OPEN,
          newStatus: TicketStatus.IN_PROGRESS,
          action: 'STATUS_CHANGED',
          comment: 'Revisando asignación de IP estática en servidor de impresión.',
          createdAt: hoursLater(t2Created, 0.5),
        },
      ],
    });

    // Ticket 3: Abierto sin asignar
    const t3Created = hoursAgo(1);
    const t3 = await prisma.ticket.create({
      data: {
        code: 'VYC-000003',
        subject: 'Solicitud de creación de cuenta corporativa para nuevo ingreso',
        description: 'Se requiere habilitar correo electrónico y acceso a carpeta compartida de Finanzas.',
        priority: TicketPriority.MEDIUM,
        status: TicketStatus.OPEN,
        clientId: client1.id,
        companyId: companyAndina.id,
        categoryId: categoriesMap.get('Acceso y cuentas')!,
        slaId: slaStandard.id,
        createdAt: t3Created,
        attentionDueAt: hoursLater(t3Created, 2),
        resolutionDueAt: hoursLater(t3Created, 8),
      },
    });

    await prisma.ticketHistory.create({
      data: {
        ticketId: t3.id,
        changedById: client1.id,
        previousStatus: null,
        newStatus: TicketStatus.OPEN,
        action: 'CREATED',
        comment: 'Incidencia registrada por el cliente.',
        createdAt: t3Created,
      },
    });

    // Sincronizar la secuencia de PostgreSQL para que los nuevos tickets continúen desde VYC-000004
    await prisma.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('tickets', 'ticketSequence'), COALESCE((SELECT MAX("ticketSequence") FROM tickets), 1), true);`
    );
  }

  console.log('Seeder completado correctamente.');
}

main()
  .catch((error) => {
    console.error('Error ejecutando seeder:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
