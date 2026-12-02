import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { notificationService } from '../../services/endpoints';
import { getErrorMessage } from '../../services/api';
import { NotificationLog, NotificationStatus, PaginationMeta } from '../../types';
import { formatDateTime, STATUS_LABELS } from '../../utils/labels';
import { useToast } from '../../contexts/ToastContext';
import { EmptyState } from '../../components/EmptyState';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { Pagination } from '../../components/Pagination';

export const SupervisorNotificationsPage: React.FC = () => {
  const { showToast } = useToast();

  const [logs, setLogs] = useState<NotificationLog[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [statusFilter, setStatusFilter] = useState<NotificationStatus | ''>('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationService.list({
        page,
        limit: 20,
        status: statusFilter || undefined,
      });
      setLogs(res.items);
      setPagination(res.pagination);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo cargar el registro de notificaciones'), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, showToast]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <div className="space-y-6">
      <div className="page-hero flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Registro de Notificaciones SMTP</h1>
          <p className="mt-1 text-sm text-slate-600">
            Audita los correos enviados automáticamente cuando cambia el estado de un ticket y revisa errores SMTP.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as NotificationStatus | '');
            setPage(1);
          }}
          className="page-hero-control rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        >
          <option value="">Todos los envíos</option>
          <option value="SENT">Enviados</option>
          <option value="FAILED">Fallidos</option>
          <option value="PENDING">Pendientes</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : logs.length === 0 ? (
        <EmptyState
          title="Sin notificaciones registradas"
          description="Las notificaciones se generan automáticamente al actualizar el estado de los tickets."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="content-table divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Ticket</th>
                  <th className="px-4 py-3">Destinatario</th>
                  <th className="px-4 py-3">Cambio de estado</th>
                  <th className="px-4 py-3">Resultado</th>
                  <th className="px-4 py-3">Detalle / Error SMTP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td data-label="Fecha" className="px-2 py-2 text-slate-600 sm:px-4 sm:py-3">{formatDateTime(log.createdAt)}</td>
                    <td data-label="Ticket" className="px-2 py-2 font-semibold sm:px-4 sm:py-3">
                      <Link to={`/tickets/${log.ticket.id}`} className="text-blue-700 hover:underline">
                        {log.ticket.code}
                      </Link>
                    </td>
                    <td data-label="Destinatario" className="px-2 py-2 text-slate-700 sm:px-4 sm:py-3">
                      {log.recipient.fullName} ({log.recipientEmail})
                    </td>
                    <td data-label="Cambio de estado" className="px-2 py-2 text-slate-700 sm:px-4 sm:py-3">
                      {log.previousStatus ? `${STATUS_LABELS[log.previousStatus]} → ` : ''}
                      <span className="font-semibold">{STATUS_LABELS[log.newStatus]}</span>
                    </td>
                    <td data-label="Resultado" className="px-2 py-2 sm:px-4 sm:py-3">
                      {log.status === 'SENT' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Enviado
                        </span>
                      ) : log.status === 'FAILED' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                          <AlertTriangle className="h-3.5 w-3.5" /> Fallido
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                          <Clock className="h-3.5 w-3.5" /> Pendiente
                        </span>
                      )}
                    </td>
                    <td data-label="Detalle / Error SMTP" className="px-2 py-2 text-xs text-slate-600 sm:px-4 sm:py-3">
                      {log.errorMessage || (log.sentAt ? `Enviado el ${formatDateTime(log.sentAt)}` : '—')}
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
