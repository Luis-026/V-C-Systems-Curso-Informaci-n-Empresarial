import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Clock,
  FileText,
  History,
  MessageSquare,
  Send,
  ShieldCheck,
  UserCheck,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../contexts/ToastContext';
import { getErrorMessage } from '../services/api';
import { ticketService, userService } from '../services/endpoints';
import { Ticket, TicketStatus } from '../types';
import { ALLOWED_TRANSITIONS, formatDateTime, STATUS_LABELS } from '../utils/labels';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { ConfirmModal } from '../components/ConfirmModal';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const TicketDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);

  // Cambio de estado
  const [nextStatus, setNextStatus] = useState<TicketStatus | ''>('');
  const [observation, setObservation] = useState('');
  const [confirmStatusOpen, setConfirmStatusOpen] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Asignación (Supervisor)
  const [technicians, setTechnicians] = useState<Array<{ id: string; fullName: string; email: string }>>([]);
  const [selectedTechId, setSelectedTechId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [assigning, setAssigning] = useState(false);

  // Comentarios
  const [commentText, setCommentText] = useState('');
  const [isInternalComment, setIsInternalComment] = useState(false);
  const [sendingComment, setSendingComment] = useState(false);

  const loadTicket = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await ticketService.getById(id);
      setTicket(data);
      const allowed = ALLOWED_TRANSITIONS[data.status];
      setNextStatus(allowed[0] || '');
      if (data.assignedTechnician) setSelectedTechId(data.assignedTechnician.id);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo cargar el detalle del ticket'), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  useEffect(() => {
    if (user?.role === 'SUPERVISOR') {
      userService
        .listTechnicians()
        .then(setTechnicians)
        .catch(() => {});
    }
  }, [user?.role]);

  const handleConfirmStatusChange = async () => {
    if (!ticket || !nextStatus) return;
    setUpdatingStatus(true);
    try {
      const res = await ticketService.updateStatus(ticket.id, {
        status: nextStatus,
        observation: observation.trim() || undefined,
      });
      showToast(res.message, 'success');
      if (res.data.notification.status === 'FAILED') {
        showToast(
          `Estado guardado, pero el envío de correo SMTP falló: ${res.data.notification.errorMessage || 'Revisar configuración SMTP'}`,
          'info'
        );
      }
      setObservation('');
      setConfirmStatusOpen(false);
      await loadTicket();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo actualizar el estado'), 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAssignTechnician = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket || !selectedTechId) {
      showToast('Selecciona un técnico para asignar.', 'error');
      return;
    }
    setAssigning(true);
    try {
      const res = await ticketService.assign(ticket.id, {
        technicianId: selectedTechId,
        notes: assignNotes.trim() || undefined,
      });
      showToast(res.message, 'success');
      setAssignNotes('');
      await loadTicket();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo asignar el ticket'), 'error');
    } finally {
      setAssigning(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket || !commentText.trim()) return;
    setSendingComment(true);
    try {
      await ticketService.addComment(ticket.id, {
        content: commentText.trim(),
        isInternal: user?.role === 'CLIENT' ? false : isInternalComment,
      });
      showToast('Comentario agregado', 'success');
      setCommentText('');
      setIsInternalComment(false);
      await loadTicket();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo registrar el comentario'), 'error');
    } finally {
      setSendingComment(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!ticket) return null;

  const canUpdateStatus =
    (user?.role === 'TECHNICIAN' && ticket.assignedTechnician?.id === user.id) || user?.role === 'SUPERVISOR';
  const availableTransitions = ALLOWED_TRANSITIONS[ticket.status];
  const backendOrigin = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/api$/, '');

  return (
    <div className="space-y-6">
      <div className="page-hero flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="page-hero-secondary inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium"
          >
            <ArrowLeft className="h-4 w-4" /> Volver
          </button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold text-[#0f2942] sm:text-2xl">{ticket.code}</h1>
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
            </div>
            <p className="mt-0.5 text-sm text-slate-500">Registrado el {formatDateTime(ticket.createdAt)}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Columna principal */}
        <div className="space-y-6 lg:col-span-2">
          {/* Detalle de la incidencia */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">{ticket.subject}</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{ticket.description}</p>

            {ticket.attachmentUrl && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm">
                <FileText className="h-4 w-4 text-blue-600" />
                <a
                  href={`${backendOrigin}${ticket.attachmentUrl}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-blue-700 hover:underline"
                >
                  {ticket.attachmentName || 'Ver archivo adjunto'}
                </a>
              </div>
            )}
          </div>

          {/* Línea de tiempo / Historial de seguimiento */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <History className="h-5 w-5 text-[#0f2942]" />
              <h3 className="text-base font-bold text-slate-900">Historial de atención</h3>
            </div>

            <div className="relative space-y-5 border-l-2 border-blue-100 pl-5">
              {(ticket.history || []).map((item) => (
                <div key={item.id} className="relative">
                  <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white bg-blue-600 ring-2 ring-blue-100" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
                      <span>{item.changedBy.fullName}</span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                        {item.changedBy.role.displayName}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500">{formatDateTime(item.createdAt)}</span>
                  </div>

                  <p className="mt-1 text-xs font-medium text-blue-700">
                    {item.previousStatus
                      ? `Estado: ${STATUS_LABELS[item.previousStatus]} → ${STATUS_LABELS[item.newStatus]}`
                      : `Estado inicial: ${STATUS_LABELS[item.newStatus]}`}
                  </p>
                  {item.comment && <p className="mt-1 text-sm text-slate-600">{item.comment}</p>}
                </div>
              ))}
            </div>
          </div>

          {/* Comentarios */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-[#0f2942]" />
              <h3 className="text-base font-bold text-slate-900">Comentarios y seguimiento</h3>
            </div>

            <div className="space-y-3">
              {(ticket.comments || []).length === 0 ? (
                <p className="text-sm text-slate-500">No hay comentarios registrados todavía.</p>
              ) : (
                ticket.comments!.map((c) => (
                  <div
                    key={c.id}
                    className={`rounded-lg border p-3.5 ${
                      c.isInternal ? 'border-amber-200 bg-amber-50/70' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <span>{c.author.fullName}</span>
                        {c.isInternal && (
                          <span className="rounded bg-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-900">
                            Nota interna
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-500">{formatDateTime(c.createdAt)}</span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-700">{c.content}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddComment} className="mt-4 space-y-3 border-t border-slate-100 pt-4">
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Escribe una actualización o comentario..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                {user?.role !== 'CLIENT' ? (
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
                    <input
                      type="checkbox"
                      checked={isInternalComment}
                      onChange={(e) => setIsInternalComment(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    Marcar como nota interna (no visible para el cliente)
                  </label>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  disabled={sendingComment || !commentText.trim()}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0f2942] px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" /> Enviar comentario
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Columna lateral */}
        <div className="space-y-6">
          {/* Información general y SLA */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Información del Ticket</h3>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Categoría:</dt>
                <dd className="font-medium text-slate-900">{ticket.category.name}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Técnico asignado:</dt>
                <dd className="font-medium text-slate-900">
                  {ticket.assignedTechnician?.fullName || 'Sin asignar'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Fecha asignación:</dt>
                <dd className="text-slate-700">{formatDateTime(ticket.assignedAt)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Inicio atención:</dt>
                <dd className="text-slate-700">{formatDateTime(ticket.firstAttentionAt)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Resolución:</dt>
                <dd className="text-slate-700">{formatDateTime(ticket.resolvedAt)}</dd>
              </div>
            </dl>
          </div>

          {/* Datos del cliente (visible para Técnico y Supervisor) */}
          {user?.role !== 'CLIENT' && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <UserIcon className="h-4 w-4 text-[#0f2942]" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Datos del Cliente</h3>
              </div>
              <div className="mt-3 space-y-1.5 text-sm">
                <p className="font-semibold text-slate-900">{ticket.client.fullName}</p>
                <p className="text-slate-600">{ticket.client.email}</p>
                {(ticket.company || ticket.client.company) && (
                  <p className="flex items-center gap-1.5 text-slate-600">
                    <Building2 className="h-4 w-4 text-slate-400" />
                    {(ticket.company || ticket.client.company)?.name}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* SLA */}
          {ticket.sla && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#0f2942]" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Seguimiento SLA</h3>
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-900">{ticket.sla.name}</p>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Límite atención:</dt>
                  <dd className="font-medium text-slate-800">{formatDateTime(ticket.attentionDueAt)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Límite resolución:</dt>
                  <dd className="font-medium text-slate-800">{formatDateTime(ticket.resolutionDueAt)}</dd>
                </div>
                {ticket.slaMet !== null && ticket.slaMet !== undefined && (
                  <div className="flex justify-between pt-1">
                    <dt className="text-slate-500">Cumplimiento:</dt>
                    <dd>
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold ${
                          ticket.slaMet ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {ticket.slaMet ? 'Cumplido' : 'Incumplido'}
                      </span>
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          )}

          {/* Panel de asignación (Supervisor) */}
          {user?.role === 'SUPERVISOR' && ticket.status !== 'CLOSED' && (
            <form
              onSubmit={handleAssignTechnician}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Asignar Técnico</h3>
              </div>
              <div className="mt-3 space-y-3">
                <select
                  value={selectedTechId}
                  onChange={(e) => setSelectedTechId(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  <option value="">Seleccionar técnico...</option>
                  {technicians.map((tech) => (
                    <option key={tech.id} value={tech.id}>
                      {tech.fullName}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={assignNotes}
                  onChange={(e) => setAssignNotes(e.target.value)}
                  placeholder="Nota de asignación (opcional)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={assigning}
                  className="w-full rounded-lg bg-[#0f2942] py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {assigning ? 'Asignando...' : ticket.assignedTechnician ? 'Reasignar técnico' : 'Asignar técnico'}
                </button>
              </div>
            </form>
          )}

          {/* Panel de atención / cambio de estado (Técnico asignado o Supervisor) */}
          {canUpdateStatus && availableTransitions.length > 0 && (
            <div className="rounded-xl border border-blue-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">Actualizar Estado</h3>
              </div>
              <div className="mt-3 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600">Nuevo estado</label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as TicketStatus)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {availableTransitions.map((st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">Observación de atención</label>
                  <textarea
                    rows={3}
                    value={observation}
                    onChange={(e) => setObservation(e.target.value)}
                    placeholder="Describe las acciones realizadas..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={!nextStatus}
                  onClick={() => setConfirmStatusOpen(true)}
                  className="w-full rounded-lg bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  Guardar cambio de estado
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={confirmStatusOpen}
        title="Confirmar cambio de estado"
        message={`¿Deseas cambiar el ticket ${ticket.code} de "${STATUS_LABELS[ticket.status]}" a "${
          nextStatus ? STATUS_LABELS[nextStatus] : ''
        }"? Se enviará una notificación por correo al cliente.`}
        confirmLabel="Confirmar cambio"
        loading={updatingStatus}
        onConfirm={handleConfirmStatusChange}
        onCancel={() => setConfirmStatusOpen(false)}
      />
    </div>
  );
};
