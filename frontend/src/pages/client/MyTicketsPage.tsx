import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpDown, Eye, PlusCircle, Search } from 'lucide-react';
import { ticketService } from '../../services/endpoints';
import { getErrorMessage } from '../../services/api';
import { PaginationMeta, Ticket, TicketPriority, TicketStatus } from '../../types';
import { formatDateTime } from '../../utils/labels';
import { useToast } from '../../contexts/ToastContext';
import { PriorityBadge, StatusBadge } from '../../components/Badges';
import { EmptyState } from '../../components/EmptyState';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { Pagination } from '../../components/Pagination';

export const MyTicketsPage: React.FC = () => {
  const { showToast } = useToast();

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<TicketStatus | ''>('');
  const [priority, setPriority] = useState<TicketPriority | ''>('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ticketService.listMyTickets({
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: status || undefined,
        priority: priority || undefined,
        sortOrder,
      });
      setTickets(res.items);
      setPagination(res.pagination);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudieron cargar tus tickets'), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, status, priority, sortOrder, showToast]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  return (
    <div className="space-y-6">
      <div className="page-hero flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Mis Tickets</h1>
          <p className="mt-1 text-sm text-slate-600">
            Consulta el estado actual, técnico asignado e historial de tus incidencias reportadas.
          </p>
        </div>
        <Link
          to="/client/new-ticket"
          className="page-hero-action inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold"
        >
          <PlusCircle className="h-4 w-4" /> Registrar incidencia
        </Link>
      </div>

      {/* Filtros */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar por código o asunto..."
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

        <button
          type="button"
          onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          <ArrowUpDown className="h-4 w-4" />
          Fecha: {sortOrder === 'desc' ? 'Más recientes' : 'Más antiguos'}
        </button>
      </div>

      {/* Tabla */}
      {loading ? (
        <LoadingSpinner />
      ) : tickets.length === 0 ? (
        <EmptyState
          title="No se encontraron tickets"
          description="Aún no tienes incidencias registradas o ninguna coincide con los filtros seleccionados."
          action={
            <Link
              to="/client/new-ticket"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <PlusCircle className="h-4 w-4" /> Registrar mi primer ticket
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="content-table divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Asunto</th>
                  <th className="px-4 py-3">Categoría</th>
                  <th className="px-4 py-3">Prioridad</th>
                  <th className="px-4 py-3">Fecha de registro</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Técnico asignado</th>
                  <th className="px-4 py-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td data-label="Código" className="px-2 py-2 font-semibold text-[#0f2942] sm:px-4 sm:py-3">{t.code}</td>
                    <td data-label="Asunto" className="px-2 py-2 font-medium text-slate-900 sm:px-4 sm:py-3">{t.subject}</td>
                    <td data-label="Categoría" className="px-2 py-2 text-slate-600 sm:px-4 sm:py-3">{t.category.name}</td>
                    <td data-label="Prioridad" className="px-2 py-2 sm:px-4 sm:py-3">
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td data-label="Fecha de registro" className="px-2 py-2 text-slate-600 sm:px-4 sm:py-3">{formatDateTime(t.createdAt)}</td>
                    <td data-label="Estado" className="px-2 py-2 sm:px-4 sm:py-3">
                      <StatusBadge status={t.status} />
                    </td>
                    <td data-label="Técnico asignado" className="px-2 py-2 text-slate-600 sm:px-4 sm:py-3">
                      {t.assignedTechnician ? t.assignedTechnician.fullName : 'Pendiente de asignación'}
                    </td>
                    <td data-label="Acción" className="px-2 py-2 text-right sm:px-4 sm:py-3">
                      <Link
                        to={`/tickets/${t.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        <Eye className="h-3.5 w-3.5" /> Visualizar
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
};
