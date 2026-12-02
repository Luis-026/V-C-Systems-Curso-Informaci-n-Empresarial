import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Paperclip, Send } from 'lucide-react';
import { categoryService, ticketService } from '../../services/endpoints';
import { getErrorMessage } from '../../services/api';
import { Category, Ticket, TicketPriority } from '../../types';
import { useToast } from '../../contexts/ToastContext';
import { LoadingSpinner } from '../../components/LoadingSpinner';

export const NewTicketPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [subject, setSubject] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('MEDIUM');
  const [description, setDescription] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdTicket, setCreatedTicket] = useState<Ticket | null>(null);

  useEffect(() => {
    categoryService
      .list(true)
      .then((data) => {
        setCategories(data);
        if (data.length > 0) setCategoryId(data[0].id);
      })
      .catch((err) => showToast(getErrorMessage(err, 'No se pudieron cargar las categorías'), 'error'))
      .finally(() => setLoadingCats(false));
  }, [showToast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim() || !categoryId) {
      showToast('Completa todos los campos obligatorios: asunto, categoría y descripción.', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('subject', subject.trim());
    formData.append('categoryId', categoryId);
    formData.append('priority', priority);
    formData.append('description', description.trim());
    if (attachment) {
      formData.append('attachment', attachment);
    }

    setSubmitting(true);
    try {
      const res = await ticketService.create(formData);
      setCreatedTicket(res.data);
      showToast(res.message, 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo registrar la incidencia'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingCats) return <LoadingSpinner message="Cargando formulario de registro..." />;

  if (createdTicket) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-slate-900">Incidencia registrada exitosamente</h2>
        <p className="mt-2 text-sm text-slate-600">
          Tu solicitud fue almacenada con estado <span className="font-semibold text-blue-700">Abierto</span>.
        </p>
        <div className="mt-5 inline-block rounded-lg border border-blue-200 bg-blue-50 px-6 py-3">
          <p className="text-xs uppercase tracking-wider text-blue-700">Código único asignado</p>
          <p className="mt-0.5 text-2xl font-bold text-[#0f2942]">{createdTicket.code}</p>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(`/tickets/${createdTicket.id}`)}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Ver detalle del ticket
          </button>
          <button
            type="button"
            onClick={() => {
              setCreatedTicket(null);
              setSubject('');
              setDescription('');
              setAttachment(null);
            }}
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Registrar otro ticket
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="page-hero mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Registrar incidencia</h1>
        <p className="mt-1 text-sm text-slate-600">
          Completa los detalles de tu solicitud para que el equipo de soporte técnico de V&amp;C Systems la atienda.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <label htmlFor="subject" className="block text-sm font-medium text-slate-700">
            Asunto <span className="text-red-600">*</span>
          </label>
          <input
            id="subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Ej. El equipo no enciende o falla de acceso VPN"
            maxLength={180}
            required
            className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="category" className="block text-sm font-medium text-slate-700">
              Categoría <span className="text-red-600">*</span>
            </label>
            <select
              id="category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="priority" className="block text-sm font-medium text-slate-700">
              Prioridad <span className="text-red-600">*</span>
            </label>
            <select
              id="priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TicketPriority)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              <option value="LOW">Baja</option>
              <option value="MEDIUM">Media</option>
              <option value="HIGH">Alta</option>
              <option value="CRITICAL">Crítica</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-medium text-slate-700">
            Descripción detallada <span className="text-red-600">*</span>
          </label>
          <textarea
            id="description"
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe el problema, mensajes de error, equipo afectado y desde cuándo ocurre..."
            required
            className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>

        <div>
          <label htmlFor="attachment" className="block text-sm font-medium text-slate-700">
            Archivo adjunto (opcional, máx. 5 MB)
          </label>
          <div className="mt-1 flex items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
              <Paperclip className="h-4 w-4" />
              <span>Seleccionar archivo</span>
              <input
                id="attachment"
                type="file"
                onChange={(e) => setAttachment(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
            {attachment && (
              <span className="text-sm text-slate-600">
                {attachment.name}{' '}
                <button
                  type="button"
                  onClick={() => setAttachment(null)}
                  className="ml-2 text-xs font-medium text-red-600 hover:underline"
                >
                  Quitar
                </button>
              </span>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => navigate('/client/tickets')}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {submitting ? 'Registrando...' : 'Registrar ticket'}
          </button>
        </div>
      </form>
    </div>
  );
};
