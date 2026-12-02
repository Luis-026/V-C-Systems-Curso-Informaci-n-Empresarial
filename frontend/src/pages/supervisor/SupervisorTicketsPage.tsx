import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Search, UserPlus, X } from 'lucide-react';
import { categoryService, ticketService, userService } from '../../services/endpoints';
import { getErrorMessage } from '../../services/api';
import { Category, PaginationMeta, Ticket, TicketPriority, TicketStatus } from '../../types';
import { formatDateTime } from '../../utils/labels';
import { useToast } from '../../contexts/ToastContext';
import { PriorityBadge, StatusBadge } from '../../components/Badges';
import { EmptyState } from '../../components/EmptyState';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { Pagination } from '../../components/Pagination';

export const SupervisorTicketsPage: React.FC = () => {
  const { showToast } = useToast();

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [categories, setCategories] = useState<Category[]>([]);
  const [technicians, setTechnicians] = useState<Array<{ id: string; fullName: string; email: string }>>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<TicketStatus | ''>('');
  const [priority, setPriority] = useState<TicketPriority | ''>('');
  const [categoryId, setCategoryId] = useState('');
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [page, setPage] = useState(1);

  // Modal de asignación
  const [assignModalTicket, setAssignModalTicket] = useState<Ticket | null>(null);
  const [selectedTechId, setSelectedTechId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    Promise.all([categoryService.list(false), userService.listTechnicians()])
      .then(([cats, techs]) => {
        setCategories(cats);
        setTechnicians(techs);
      })
      .catch(() => {});
  }, []);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ticketService.listAll({
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: status || undefined,
        priority: priority || undefined,
        categoryId: categoryId || undefined,
        unassignedOnly: unassignedOnly || undefined,
      });
      setTickets(res.items);
      setPagination(res.pagination);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudieron cargar los tickets'), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, status, priority, categoryId, unassignedOnly, showToast]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const openAssignModal = (ticket: Ticket) => {
    setAssignModalTicket(ticket);
    setSelectedTechId(ticket.assignedTechnician?.id || technicians[0]?.id || '');
    setAssignNotes('');
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalTicket || !selectedTechId) return;

    setAssigning(true);
    try {
      const res = await ticketService.assign(assignModalTicket.id, {
        technicianId: selectedTechId,
        notes: assignNotes.trim() || undefined,
      });
      showToast(res.message, 'success');
      setAssignModalTicket(null);
      await fetchTickets();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo asignar el ticket'), 'error');
    } finally {
      setAssigning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="page-hero">
        <h1 className="text-2xl font-bold text-slate-900">Gestión de Tickets</h1>
        <p className="mt-1 text-sm text-slate-600">
          Supervisa todas las incidencias registradas, filtra tickets sin asignar y asígnalos a técnicos disponibles.
        </p>
      </div>

      {/* Filtros */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Código, asunto o cliente..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as TicketStatus | '');
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        >
          <option value="">Todos los estados</option>
          <option value="OPEN">Abierto</option>
          <option value="IN_PROGRESS">En proceso</option>
          <option value="RESOLVED">Resuelto</option>
          <option value="CLOSED">Cerrado</option>
        </select>

        <select
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value as TicketPriority | '');
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        >
          <option value="">Todas las prioridades</option>
          <option value="LOW">Baja</option>
          <option value="MEDIUM">Media</option>
          <option value="HIGH">Alta</option>
          <option value="CRITICAL">Crítica</option>
        </select>

        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        >
          <option value="">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={unassignedOnly}
            onChange={(e) => {
              setUnassignedOnly(e.target.checked);
              setPage(1);
            }}
            className="rounded border-slate-300 text-blue-600"
          />
          Solo sin asignar
        </label>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : tickets.length === 0 ? (
        <EmptyState
          title="No hay tickets que coincidan"
          description="Ajusta los filtros de búsqueda para consultar otras incidencias."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="content-table ticket-table divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Asunto</th>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3">Categoría</th>
                  <th className="px-4 py-3">Prioridad</th>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Técnico asignado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td data-label="Código" className="px-2 py-2 font-semibold text-[#0f2942] sm:px-4 sm:py-3">{t.code}</td>
                    <td data-label="Asunto" className="px-2 py-2 font-medium text-slate-900 sm:px-4 sm:py-3">{t.subject}</td>
                    <td data-label="Cliente" className="px-2 py-2 text-slate-600 sm:px-4 sm:py-3">{t.client.fullName}</td>
                    <td data-label="Categoría" className="px-2 py-2 text-slate-600 sm:px-4 sm:py-3">{t.category.name}</td>
                    <td data-label="Prioridad" className="px-2 py-2 sm:px-4 sm:py-3">
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td data-label="Fecha" className="px-2 py-2 text-slate-600 sm:px-4 sm:py-3">{formatDateTime(t.createdAt)}</td>
                    <td data-label="Estado" className="px-2 py-2 sm:px-4 sm:py-3">
                      <StatusBadge status={t.status} />
                    </td>
                    <td data-label="Técnico asignado" className="px-2 py-2 sm:px-4 sm:py-3">
                      {t.assignedTechnician ? (
                        <span className="font-medium text-slate-800">{t.assignedTechnician.fullName}</span>
                      ) : (
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                          Pendiente
                        </span>
                      )}
                    </td>
                    <td data-label="Acciones" className="px-2 py-2 text-right sm:px-4 sm:py-3">
                      <div className="flex w-full flex-col items-center gap-2">
                        {t.status !== 'CLOSED' && (
                          <button
                            type="button"
                            onClick={() => openAssignModal(t)}
                            className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <UserPlus className="h-3.5 w-3.5" /> {t.assignedTechnician ? 'Reasignar' : 'Asignar'}
                          </button>
                        )}
                        <Link
                          to={`/tickets/${t.id}`}
                          className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                        >
                          <Eye className="h-3.5 w-3.5" /> Ver
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      {/* Modal de asignación */}
      {assignModalTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Asignar ticket {assignModalTicket.code}</h3>
              <button
                type="button"
                onClick={() => setAssignModalTicket(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-sm text-slate-600">{assignModalTicket.subject}</p>

            <form onSubmit={handleAssignSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Técnico responsable</label>
                <select
                  value={selectedTechId}
                  onChange={(e) => setSelectedTechId(e.target.value)}
                  required
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  <option value="">Seleccionar técnico...</option>
                  {technicians.map((tech) => (
                    <option key={tech.id} value={tech.id}>
                      {tech.fullName} ({tech.email})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Nota u observación (opcional)</label>
                <textarea
                  rows={3}
                  value={assignNotes}
                  onChange={(e) => setAssignNotes(e.target.value)}
                  placeholder="Indicaciones iniciales para el técnico..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAssignModalTicket(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={assigning}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {assigning ? 'Guardando...' : 'Confirmar asignación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
