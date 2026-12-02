import React, { useCallback, useEffect, useState } from 'react';
import { Clock, Edit2, Info, Plus, X } from 'lucide-react';
import { slaService } from '../../services/endpoints';
import { getErrorMessage } from '../../services/api';
import { SLA, SlaTimeRule } from '../../types';
import { SLA_RULE_LABELS, formatMinutesHuman } from '../../utils/labels';
import { useToast } from '../../contexts/ToastContext';
import { LoadingSpinner } from '../../components/LoadingSpinner';

const DAYS_OF_WEEK = [
  { value: 1, label: 'Lun' },
  { value: 2, label: 'Mar' },
  { value: 3, label: 'Mié' },
  { value: 4, label: 'Jue' },
  { value: 5, label: 'Vie' },
  { value: 6, label: 'Sáb' },
  { value: 0, label: 'Dom' },
];

export const SupervisorSlasPage: React.FC = () => {
  const { showToast } = useToast();

  const [slas, setSlas] = useState<SLA[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SLA | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [attentionTimeMinutes, setAttentionTimeMinutes] = useState(120);
  const [resolutionTimeMinutes, setResolutionTimeMinutes] = useState(480);
  const [timeRule, setTimeRule] = useState<SlaTimeRule>('BUSINESS_HOURS');
  const [businessStartHour, setBusinessStartHour] = useState(9);
  const [businessEndHour, setBusinessEndHour] = useState(18);
  const [businessDays, setBusinessDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [isDefault, setIsDefault] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchSlas = useCallback(async () => {
    setLoading(true);
    try {
      const data = await slaService.list();
      setSlas(data);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudieron cargar las configuraciones de SLA'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchSlas();
  }, [fetchSlas]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setAttentionTimeMinutes(60);
    setResolutionTimeMinutes(240);
    setTimeRule('BUSINESS_HOURS');
    setBusinessStartHour(9);
    setBusinessEndHour(18);
    setBusinessDays([1, 2, 3, 4, 5]);
    setIsDefault(false);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (s: SLA) => {
    setEditing(s);
    setName(s.name);
    setDescription(s.description || '');
    setAttentionTimeMinutes(s.attentionTimeMinutes);
    setResolutionTimeMinutes(s.resolutionTimeMinutes);
    setTimeRule(s.timeRule);
    setBusinessStartHour(s.businessStartHour);
    setBusinessEndHour(s.businessEndHour);
    setBusinessDays(s.businessDays);
    setIsDefault(s.isDefault);
    setIsActive(s.isActive);
    setModalOpen(true);
  };

  const toggleDay = (day: number) => {
    setBusinessDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (businessDays.length === 0) {
      showToast('Debes seleccionar al menos un día laboral.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || undefined,
        attentionTimeMinutes: Number(attentionTimeMinutes),
        resolutionTimeMinutes: Number(resolutionTimeMinutes),
        timeRule,
        businessStartHour: Number(businessStartHour),
        businessEndHour: Number(businessEndHour),
        businessDays,
        isDefault,
        isActive,
      };
      if (editing) {
        await slaService.update(editing.id, payload);
        showToast('Configuración SLA actualizada correctamente', 'success');
      } else {
        await slaService.create(payload);
        showToast('Configuración SLA creada correctamente', 'success');
      }
      setModalOpen(false);
      await fetchSlas();
    } catch (err) {
      showToast(getErrorMessage(err, 'Error guardando configuración de SLA'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="page-hero flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Configuración de SLA</h1>
          <p className="mt-1 text-sm text-slate-600">
            Define los tiempos objetivo de atención y resolución, y elige entre horas calendario u horario laboral.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="page-hero-action inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" /> Nuevo SLA
        </button>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
        <div>
          <p className="font-semibold">Tiempos de SLA totalmente configurables</p>
          <p className="mt-0.5 text-xs text-blue-800">
            Los valores iniciales sembrados son ejemplos provisionales. Ajusta los minutos objetivo y la regla temporal
            (horas calendario o horario laboral) según los acuerdos aprobados con cada empresa cliente.
          </p>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {slas.map((s) => (
            <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0f2942] text-white">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">{s.name}</h3>
                    <p className="text-xs text-blue-700">{SLA_RULE_LABELS[s.timeRule]}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {s.isDefault && (
                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                      Por defecto
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      s.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {s.isActive ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
              </div>

              {s.description && <p className="mt-3 text-sm text-slate-600">{s.description}</p>}

              <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Objetivo de atención</p>
                  <p className="font-bold text-slate-900">
                    {s.attentionTimeMinutes} min ({formatMinutesHuman(s.attentionTimeMinutes)})
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Objetivo de resolución</p>
                  <p className="font-bold text-slate-900">
                    {s.resolutionTimeMinutes} min ({formatMinutesHuman(s.resolutionTimeMinutes)})
                  </p>
                </div>
              </div>

              {s.timeRule === 'BUSINESS_HOURS' && (
                <p className="mt-3 text-xs text-slate-500">
                  Horario laboral: {String(s.businessStartHour).padStart(2, '0')}:00 a{' '}
                  {String(s.businessEndHour).padStart(2, '0')}:00 | Días:{' '}
                  {DAYS_OF_WEEK.filter((d) => s.businessDays.includes(d.value))
                    .map((d) => d.label)
                    .join(', ')}
                </p>
              )}

              <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => openEdit(s)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Edit2 className="h-3.5 w-3.5" /> Configurar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">{editing ? 'Editar SLA' : 'Nuevo SLA'}</h3>
              <button onClick={() => setModalOpen(false)} className="rounded p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Nombre del acuerdo</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Descripción</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Atención objetivo (minutos)</label>
                  <input
                    type="number"
                    min={1}
                    value={attentionTimeMinutes}
                    onChange={(e) => setAttentionTimeMinutes(Number(e.target.value))}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Resolución objetivo (minutos)</label>
                  <input
                    type="number"
                    min={1}
                    value={resolutionTimeMinutes}
                    onChange={(e) => setResolutionTimeMinutes(Number(e.target.value))}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Regla temporal de cálculo</label>
                <select
                  value={timeRule}
                  onChange={(e) => setTimeRule(e.target.value as SlaTimeRule)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  <option value="BUSINESS_HOURS">Horario laboral</option>
                  <option value="CALENDAR_HOURS">Horas calendario (24/7)</option>
                </select>
              </div>

              {timeRule === 'BUSINESS_HOURS' && (
                <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-600">Hora inicio (0-23)</label>
                      <input
                        type="number"
                        min={0}
                        max={23}
                        value={businessStartHour}
                        onChange={(e) => setBusinessStartHour(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600">Hora fin (1-24)</label>
                      <input
                        type="number"
                        min={1}
                        max={24}
                        value={businessEndHour}
                        onChange={(e) => setBusinessEndHour(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600">Días laborales</label>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {DAYS_OF_WEEK.map((d) => (
                        <button
                          key={d.value}
                          type="button"
                          onClick={() => toggleDay(d.value)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                            businessDays.includes(d.value)
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-300 bg-white text-slate-700'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-4">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  Establecer como SLA por defecto
                </label>
                <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  Activo
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? 'Guardando...' : 'Guardar SLA'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
