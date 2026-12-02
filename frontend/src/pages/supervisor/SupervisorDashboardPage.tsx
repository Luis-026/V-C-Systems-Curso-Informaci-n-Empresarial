import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Clock, Filter, RotateCcw, ShieldAlert, Ticket as TicketIcon } from 'lucide-react';
import { categoryService, reportService, userService } from '../../services/endpoints';
import { getErrorMessage } from '../../services/api';
import { Category, ReportsSummary, TicketStatus } from '../../types';
import { formatMinutesHuman } from '../../utils/labels';
import { useToast } from '../../contexts/ToastContext';
import { LoadingSpinner } from '../../components/LoadingSpinner';

const STATUS_COLORS: Record<TicketStatus, string> = {
  OPEN: '#2563eb',
  IN_PROGRESS: '#f59e0b',
  RESOLVED: '#10b981',
  CLOSED: '#64748b',
};

export const SupervisorDashboardPage: React.FC = () => {
  const { showToast } = useToast();

  const [summary, setSummary] = useState<ReportsSummary | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [technicians, setTechnicians] = useState<Array<{ id: string; fullName: string }>>([]);
  const [loading, setLoading] = useState(true);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [technicianId, setTechnicianId] = useState('');
  const [status, setStatus] = useState<TicketStatus | ''>('');

  useEffect(() => {
    Promise.all([categoryService.list(false), userService.listTechnicians()])
      .then(([cats, techs]) => {
        setCategories(cats);
        setTechnicians(techs);
      })
      .catch(() => {});
  }, []);

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    try {
      const data = await reportService.summary({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        categoryId: categoryId || undefined,
        technicianId: technicianId || undefined,
        status: status || undefined,
      });
      setSummary(data);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo cargar el panel de reportes'), 'error');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, categoryId, technicianId, status, showToast]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const clearFilters = () => {
    setStartDate('');
    setEndDate('');
    setCategoryId('');
    setTechnicianId('');
    setStatus('');
  };

  return (
    <div className="space-y-6">
      <div className="page-hero">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard de Supervisión</h1>
        <p className="mt-1 text-sm text-slate-600">
          Indicadores en tiempo real calculados desde la base de datos PostgreSQL en Supabase.
        </p>
      </div>

      {/* Filtros */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Filter className="h-4 w-4 text-blue-600" />
            <span>Filtros del reporte</span>
          </div>
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Limpiar filtros
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="block text-xs font-medium text-slate-500">Fecha inicio</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Fecha fin</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Categoría</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="">Todas</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Técnico</label>
            <select
              value={technicianId}
              onChange={(e) => setTechnicianId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="">Todos</option>
              {technicians.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Estado</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TicketStatus | '')}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="">Todos</option>
              <option value="OPEN">Abierto</option>
              <option value="IN_PROGRESS">En proceso</option>
              <option value="RESOLVED">Resuelto</option>
              <option value="CLOSED">Cerrado</option>
            </select>
          </div>
        </div>
      </div>

      {loading || !summary ? (
        <LoadingSpinner message="Calculando indicadores..." />
      ) : (
        <>
          {/* KPIs principales */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">Total de tickets</p>
                <TicketIcon className="h-5 w-5 text-blue-600" />
              </div>
              <p className="mt-2 text-3xl font-bold text-[#0f2942]">{summary.totalTickets}</p>
              <p className="mt-1 text-xs text-slate-500">
                Pendientes de asignación: <span className="font-semibold text-amber-600">{summary.unassignedTickets}</span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">Tiempo promedio de atención</p>
                <Clock className="h-5 w-5 text-blue-600" />
              </div>
              <p className="mt-2 text-3xl font-bold text-[#0f2942]">
                {formatMinutesHuman(summary.averageAttentionTime.averageResolutionMinutes)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Base: {summary.averageAttentionTime.resolvedCount} tickets resueltos
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">Cumplimiento de SLA</p>
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              </div>
              <p className="mt-2 text-3xl font-bold text-emerald-600">
                {summary.slaCompliance.compliancePercentage}%
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {summary.slaCompliance.compliantCount} de {summary.slaCompliance.evaluableCount} evaluables
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">Incumplimientos SLA</p>
                <ShieldAlert className="h-5 w-5 text-red-600" />
              </div>
              <p className="mt-2 text-3xl font-bold text-red-600">{summary.slaCompliance.nonCompliantCount}</p>
              <p className="mt-1 text-xs text-slate-500">Tickets resueltos fuera de plazo</p>
            </div>
          </div>

          {/* Tarjetas por estado */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {summary.ticketsByStatus.map((item) => (
              <div key={item.status} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{item.label}</p>
                <p className="mt-1 text-2xl font-bold" style={{ color: STATUS_COLORS[item.status] }}>
                  {item.count}
                </p>
              </div>
            ))}
          </div>

          {/* Gráficos */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Tickets por estado */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-base font-bold text-slate-900">Tickets por estado</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={summary.ticketsByStatus}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label
                    >
                      {summary.ticketsByStatus.map((entry) => (
                        <Cell key={entry.status} fill={STATUS_COLORS[entry.status]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Tickets por categoría */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-base font-bold text-slate-900">Tickets por categoría</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.ticketsByCategory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="categoryName" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" name="Incidencias" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Tickets por técnico */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-bold text-slate-900">Tickets atendidos por técnico</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.ticketsByTechnician}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="technicianName" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="open" name="Abierto" stackId="a" fill="#2563eb" />
                  <Bar dataKey="inProgress" name="En proceso" stackId="a" fill="#f59e0b" />
                  <Bar dataKey="resolved" name="Resuelto" stackId="a" fill="#10b981" />
                  <Bar dataKey="closed" name="Cerrado" stackId="a" fill="#64748b" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
