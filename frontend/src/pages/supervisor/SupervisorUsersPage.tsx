import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Edit2, Plus, Search, UserCheck, UserX, Users, X } from 'lucide-react';
import { companyService, slaService, userService } from '../../services/endpoints';
import { getErrorMessage } from '../../services/api';
import { Company, ManagedUser, PaginationMeta, RoleName, SLA } from '../../types';
import { ROLE_LABELS } from '../../utils/labels';
import { useToast } from '../../contexts/ToastContext';
import { ConfirmModal } from '../../components/ConfirmModal';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { Pagination } from '../../components/Pagination';

export const SupervisorUsersPage: React.FC = () => {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'users' | 'companies'>('users');

  // Usuarios
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleName | ''>('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // Empresas & SLAs
  const [companies, setCompanies] = useState<Company[]>([]);
  const [slas, setSlas] = useState<SLA[]>([]);

  // Modal Usuario
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<RoleName>('CLIENT');
  const [companyId, setCompanyId] = useState('');
  const [slaId, setSlaId] = useState('');
  const [savingUser, setSavingUser] = useState(false);

  // Confirmar activar/desactivar usuario
  const [toggleTarget, setToggleTarget] = useState<ManagedUser | null>(null);
  const [toggling, setToggling] = useState(false);

  // Modal Empresa
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [compName, setCompName] = useState('');
  const [compRuc, setCompRuc] = useState('');
  const [compEmail, setCompEmail] = useState('');
  const [compPhone, setCompPhone] = useState('');
  const [compSlaId, setCompSlaId] = useState('');
  const [savingCompany, setSavingCompany] = useState(false);

  const loadCompaniesAndSlas = useCallback(async () => {
    try {
      const [comps, slaList] = await Promise.all([companyService.list(), slaService.list()]);
      setCompanies(comps);
      setSlas(slaList);
    } catch {
      // ignorar
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userService.list({
        page,
        limit: 10,
        search: search.trim() || undefined,
        role: roleFilter || undefined,
      });
      setUsers(res.items);
      setPagination(res.pagination);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudieron cargar los usuarios'), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, showToast]);

  useEffect(() => {
    loadCompaniesAndSlas();
  }, [loadCompaniesAndSlas]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const openCreateUser = () => {
    setEditingUser(null);
    setFullName('');
    setEmail('');
    setPassword('');
    setRole('CLIENT');
    setCompanyId('');
    setSlaId('');
    setUserModalOpen(true);
  };

  const openEditUser = (u: ManagedUser) => {
    setEditingUser(u);
    setFullName(u.fullName);
    setEmail(u.email);
    setPassword('');
    setRole(u.role.name);
    setCompanyId(u.company?.id || '');
    setSlaId(u.sla?.id || '');
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingUser(true);
    try {
      if (editingUser) {
        await userService.update(editingUser.id, {
          fullName: fullName.trim(),
          email: email.trim(),
          ...(password.trim() ? { password: password.trim() } : {}),
          role,
          companyId: role === 'CLIENT' ? companyId || null : null,
          slaId: role === 'CLIENT' ? slaId || null : null,
        });
        showToast('Usuario actualizado correctamente', 'success');
      } else {
        await userService.create({
          fullName: fullName.trim(),
          email: email.trim(),
          password: password.trim(),
          role,
          companyId: role === 'CLIENT' ? companyId || null : null,
          slaId: role === 'CLIENT' ? slaId || null : null,
        });
        showToast('Usuario registrado correctamente', 'success');
      }
      setUserModalOpen(false);
      await fetchUsers();
    } catch (err) {
      showToast(getErrorMessage(err, 'Error guardando el usuario'), 'error');
    } finally {
      setSavingUser(false);
    }
  };

  const handleConfirmToggleUser = async () => {
    if (!toggleTarget) return;
    setToggling(true);
    try {
      const res = await userService.toggleStatus(toggleTarget.id, !toggleTarget.isActive);
      showToast(res.message, 'success');
      setToggleTarget(null);
      await fetchUsers();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo cambiar el estado del usuario'), 'error');
    } finally {
      setToggling(false);
    }
  };

  const openCreateCompany = () => {
    setEditingCompany(null);
    setCompName('');
    setCompRuc('');
    setCompEmail('');
    setCompPhone('');
    setCompSlaId('');
    setCompanyModalOpen(true);
  };

  const openEditCompany = (c: Company) => {
    setEditingCompany(c);
    setCompName(c.name);
    setCompRuc(c.ruc || '');
    setCompEmail(c.contactEmail || '');
    setCompPhone(c.contactPhone || '');
    setCompSlaId(c.slaId || '');
    setCompanyModalOpen(true);
  };

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCompany(true);
    try {
      const payload = {
        name: compName.trim(),
        ruc: compRuc.trim() || undefined,
        contactEmail: compEmail.trim() || undefined,
        contactPhone: compPhone.trim() || undefined,
        slaId: compSlaId || null,
      };
      if (editingCompany) {
        await companyService.update(editingCompany.id, payload);
        showToast('Empresa actualizada correctamente', 'success');
      } else {
        await companyService.create(payload);
        showToast('Empresa creada correctamente', 'success');
      }
      setCompanyModalOpen(false);
      await loadCompaniesAndSlas();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo guardar la empresa'), 'error');
    } finally {
      setSavingCompany(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="page-hero flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Usuarios y Empresas Clientes</h1>
          <p className="mt-1 text-sm text-slate-600">
            Administra cuentas de clientes, técnicos y supervisores, así como las empresas cliente y su SLA asignado.
          </p>
        </div>

        {tab === 'users' ? (
          <button
            type="button"
            onClick={openCreateUser}
            className="page-hero-action inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" /> Nuevo usuario
          </button>
        ) : (
          <button
            type="button"
            onClick={openCreateCompany}
            className="page-hero-action inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" /> Nueva empresa
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setTab('users')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold ${
            tab === 'users'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="h-4 w-4" /> Usuarios
        </button>
        <button
          type="button"
          onClick={() => setTab('companies')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold ${
            tab === 'companies'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="h-4 w-4" /> Empresas clientes
        </button>
      </div>

      {tab === 'users' ? (
        <>
          <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar por nombre o correo..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as RoleName | '');
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="">Todos los roles</option>
              <option value="CLIENT">Cliente</option>
              <option value="TECHNICIAN">Técnico de soporte</option>
              <option value="SUPERVISOR">Supervisor</option>
            </select>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="content-table divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Nombre</th>
                      <th className="px-4 py-3">Correo</th>
                      <th className="px-4 py-3">Rol</th>
                      <th className="px-4 py-3">Empresa / SLA</th>
                      <th className="px-4 py-3">Estado</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td data-label="Nombre" className="px-2 py-2 font-medium text-slate-900 sm:px-4 sm:py-3">{u.fullName}</td>
                        <td data-label="Correo" className="px-2 py-2 text-slate-600 sm:px-4 sm:py-3">{u.email}</td>
                        <td data-label="Rol" className="px-2 py-2 sm:px-4 sm:py-3">
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                            {ROLE_LABELS[u.role.name]}
                          </span>
                        </td>
                        <td data-label="Empresa / SLA" className="px-2 py-2 text-slate-600 sm:px-4 sm:py-3">
                          {u.company?.name || '—'}
                          {u.sla ? ` (${u.sla.name})` : ''}
                        </td>
                        <td data-label="Estado" className="px-2 py-2 sm:px-4 sm:py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {u.isActive ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td data-label="Acciones" className="px-2 py-2 text-right sm:px-4 sm:py-3">
                          <div className="inline-flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditUser(u)}
                              className="inline-flex w-28 items-center justify-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Edit2 className="h-3.5 w-3.5" /> Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => setToggleTarget(u)}
                              className={`inline-flex w-28 items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                                u.isActive
                                  ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                                  : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              {u.isActive ? (
                                <>
                                  <UserX className="h-3.5 w-3.5" /> Desactivar
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-3.5 w-3.5" /> Activar
                                </>
                              )}
                            </button>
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
        </>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="content-table divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">Empresa</th>
                  <th className="px-4 py-3">RUC</th>
                  <th className="px-4 py-3">Contacto</th>
                  <th className="px-4 py-3">SLA asignado</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {companies.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td data-label="Empresa" className="px-2 py-2 font-medium text-slate-900 sm:px-4 sm:py-3">{c.name}</td>
                    <td data-label="RUC" className="px-2 py-2 text-slate-600 sm:px-4 sm:py-3">{c.ruc || '—'}</td>
                    <td data-label="Contacto" className="px-2 py-2 text-slate-600 sm:px-4 sm:py-3">
                      {c.contactEmail || c.contactPhone || '—'}
                    </td>
                    <td data-label="SLA asignado" className="px-2 py-2 text-slate-700 sm:px-4 sm:py-3">{c.sla?.name || 'SLA por defecto'}</td>
                    <td data-label="Estado" className="px-2 py-2 sm:px-4 sm:py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {c.isActive ? 'Activa' : 'Inactiva'}
                      </span>
                    </td>
                    <td data-label="Acciones" className="px-2 py-2 text-right sm:px-4 sm:py-3">
                      <button
                        type="button"
                        onClick={() => openEditCompany(c)}
                        className="inline-flex w-28 items-center justify-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Edit2 className="h-3.5 w-3.5" /> Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Usuario */}
      {userModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingUser ? 'Editar usuario' : 'Registrar nuevo usuario'}
              </h3>
              <button onClick={() => setUserModalOpen(false)} className="rounded p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Nombre completo</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Correo electrónico</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  {editingUser ? 'Nueva contraseña (opcional)' : 'Contraseña inicial'}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required={!editingUser}
                  minLength={6}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Rol</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as RoleName)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  <option value="CLIENT">Cliente</option>
                  <option value="TECHNICIAN">Técnico de soporte</option>
                  <option value="SUPERVISOR">Supervisor</option>
                </select>
              </div>

              {role === 'CLIENT' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Empresa asociada</label>
                    <select
                      value={companyId}
                      onChange={(e) => setCompanyId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    >
                      <option value="">Sin empresa</option>
                      {companies.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700">SLA específico (opcional)</label>
                    <select
                      value={slaId}
                      onChange={(e) => setSlaId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    >
                      <option value="">Heredar de empresa / defecto</option>
                      {slas.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingUser}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {savingUser ? 'Guardando...' : 'Guardar usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Empresa */}
      {companyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingCompany ? 'Editar empresa' : 'Registrar empresa cliente'}
              </h3>
              <button
                onClick={() => setCompanyModalOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCompany} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Razón social / Nombre</label>
                <input
                  type="text"
                  value={compName}
                  onChange={(e) => setCompName(e.target.value)}
                  required
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">RUC</label>
                  <input
                    type="text"
                    value={compRuc}
                    onChange={(e) => setCompRuc(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Teléfono</label>
                  <input
                    type="text"
                    value={compPhone}
                    onChange={(e) => setCompPhone(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Correo de contacto</label>
                <input
                  type="email"
                  value={compEmail}
                  onChange={(e) => setCompEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">SLA asociado</label>
                <select
                  value={compSlaId}
                  onChange={(e) => setCompSlaId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  <option value="">Usar SLA por defecto</option>
                  {slas.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCompanyModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingCompany}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {savingCompany ? 'Guardando...' : 'Guardar empresa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(toggleTarget)}
        title={toggleTarget?.isActive ? 'Desactivar usuario' : 'Activar usuario'}
        message={`¿Confirmas que deseas ${toggleTarget?.isActive ? 'desactivar' : 'activar'} a ${
          toggleTarget?.fullName
        }?`}
        variant={toggleTarget?.isActive ? 'danger' : 'primary'}
        loading={toggling}
        onConfirm={handleConfirmToggleUser}
        onCancel={() => setToggleTarget(null)}
      />
    </div>
  );
};
