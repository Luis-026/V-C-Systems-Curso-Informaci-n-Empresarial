import { NotificationStatus, TicketStatus } from '@prisma/client';
import { env } from '../config/env';
import { getMailTransporter } from '../config/mailer';
import { prisma } from '../config/prisma';
import { TICKET_STATUS_LABELS } from '../utils/statusTransitions';

interface SendStatusNotificationInput {
  ticketId: string;
  ticketCode: string;
  ticketSubject: string;
  clientId: string;
  clientName: string;
  clientEmail: string;
  previousStatus: TicketStatus;
  newStatus: TicketStatus;
  observation?: string;
}

export async function sendTicketStatusNotification(input: SendStatusNotificationInput) {
  const previousLabel = TICKET_STATUS_LABELS[input.previousStatus];
  const newLabel = TICKET_STATUS_LABELS[input.newStatus];
  const timestamp = new Date();
  const formattedDate = timestamp.toLocaleString('es-PE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const subject = `Actualización de tu ticket #${input.ticketCode} – V&C Systems`;

  const textBody = [
    `Hola ${input.clientName},`,
    '',
    `Te informamos que tu ticket de soporte #${input.ticketCode} ha sido actualizado.`,
    `Asunto: ${input.ticketSubject}`,
    `Estado anterior: ${previousLabel}`,
    `Nuevo estado: ${newLabel}`,
    `Fecha y hora: ${formattedDate}`,
    input.observation ? `Observación del técnico: ${input.observation}` : '',
    '',
    'Puedes ingresar al portal V&C Systems – Help Desk para consultar el historial completo.',
    'Atentamente,',
    'Mesa de Ayuda – V&C Systems',
  ]
    .filter(Boolean)
    .join('\n');

  const htmlBody = `
    <div style="font-family: Inter, Arial, sans-serif; color: #0f172a; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
      <div style="background-color: #0f2942; color: #ffffff; padding: 20px 24px;">
        <h2 style="margin: 0; font-size: 18px;">V&amp;C Systems – Help Desk</h2>
        <p style="margin: 4px 0 0; font-size: 13px; color: #cbd5e1;">Notificación automática de soporte técnico</p>
      </div>
      <div style="padding: 24px; background-color: #ffffff;">
        <p style="margin-top: 0;">Hola <strong>${input.clientName}</strong>,</p>
        <p>Tu incidencia ha cambiado de estado en nuestra plataforma:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
          <tr><td style="padding: 8px; border-bottom: 1px solid #e2e8f0; color: #475569;">Código de ticket</td><td style="padding: 8px; border-bottom: 1px solid #e2e8f0;"><strong>#${input.ticketCode}</strong></td></tr>
          <tr><td style="padding: 8px; border-bottom: 1px solid #e2e8f0; color: #475569;">Asunto</td><td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${input.ticketSubject}</td></tr>
          <tr><td style="padding: 8px; border-bottom: 1px solid #e2e8f0; color: #475569;">Estado anterior</td><td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${previousLabel}</td></tr>
          <tr><td style="padding: 8px; border-bottom: 1px solid #e2e8f0; color: #475569;">Nuevo estado</td><td style="padding: 8px; border-bottom: 1px solid #e2e8f0;"><strong style="color: #1d4ed8;">${newLabel}</strong></td></tr>
          <tr><td style="padding: 8px; border-bottom: 1px solid #e2e8f0; color: #475569;">Fecha y hora</td><td style="padding: 8px; border-bottom: 1px solid #e2e8f0;">${formattedDate}</td></tr>
        </table>
        ${
          input.observation
            ? `<div style="background-color: #f8fafc; border-left: 4px solid #2563eb; padding: 12px 16px; margin: 16px 0; font-size: 14px;"><strong>Observación:</strong><br/>${input.observation}</div>`
            : ''
        }
        <p style="font-size: 13px; color: #475569; margin-bottom: 0;">Ingresa al sistema V&amp;C Systems – Help Desk para revisar el detalle e historial de atención.</p>
      </div>
      <div style="background-color: #f1f5f9; padding: 12px 24px; font-size: 12px; color: #64748b;">
        V&amp;C Systems – Soporte Técnico y Mesa de Ayuda
      </div>
    </div>
  `;

  // 1. Registrar notificación en base de datos antes de intentar el envío SMTP
  const notification = await prisma.notification.create({
    data: {
      ticketId: input.ticketId,
      recipientId: input.clientId,
      recipientEmail: input.clientEmail,
      subject,
      body: textBody,
      previousStatus: input.previousStatus,
      newStatus: input.newStatus,
      status: NotificationStatus.PENDING,
    },
  });

  // 2. Intentar envío SMTP sin revertir el cambio de estado si falla
  try {
    const transporter = getMailTransporter();
    if (!transporter) {
      throw new Error('Servidor SMTP no configurado en las variables de entorno (SMTP_HOST, SMTP_USER, SMTP_PASSWORD).');
    }

    await transporter.sendMail({
      from: env.smtp.from,
      to: input.clientEmail,
      subject,
      text: textBody,
      html: htmlBody,
    });

    return await prisma.notification.update({
      where: { id: notification.id },
      data: {
        status: NotificationStatus.SENT,
        sentAt: new Date(),
      },
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Error desconocido al enviar correo SMTP';
    return await prisma.notification.update({
      where: { id: notification.id },
      data: {
        status: NotificationStatus.FAILED,
        errorMessage,
      },
    });
  }
}

export async function listNotifications(params: {
  page: number;
  limit: number;
  status?: NotificationStatus;
  ticketId?: string;
}) {
  const { page, limit, status, ticketId } = params;
  const where = {
    ...(status ? { status } : {}),
    ...(ticketId ? { ticketId } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.notification.findMany({
      where,
      include: {
        ticket: { select: { id: true, code: true, subject: true } },
        recipient: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.notification.count({ where }),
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
