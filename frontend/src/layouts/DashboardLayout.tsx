import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  ChevronDown,
  ClipboardList,
  Clock,
  FolderKanban,
  Headset,
  LogOut,
  Menu,
  PlusCircle,
  Ticket,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ROLE_LABELS } from '../utils/labels';

interface NavItem {
  to: string;
  label: string;
  icon: React.FC<{ className?: string }>;
}

export const DashboardLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  if (!user) return null;

  const navByRole: Record<typeof user.role, NavItem[]> = {
    CLIENT: [
      { to: '/client/tickets', label: 'Mis Tickets', icon: Ticket },
      { to: '/client/new-ticket', label: 'Registrar Incidencia', icon: PlusCircle },
    ],
    TECHNICIAN: [{ to: '/technician/tickets', label: 'Mis Tickets Asignados', icon: ClipboardList }],
    SUPERVISOR: [
      { to: '/supervisor/dashboard', label: 'Dashboard y Reportes', icon: BarChart3 },
      { to: '/supervisor/tickets', label: 'Gestión de Tickets', icon: Ticket },
      { to: '/supervisor/users', label: 'Usuarios y Empresas', icon: Users },
      { to: '/supervisor/categories', label: 'Categorías', icon: FolderKanban },
      { to: '/supervisor/slas', label: 'Configuración SLA', icon: Clock },
      { to: '/supervisor/notifications', label: 'Notificaciones SMTP', icon: Bell },
    ],
  };

  const navItems = navByRole[user.role];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderLinks = (onClick?: () => void) => (
    <nav className="mt-6 space-y-1 px-3">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onClick}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-white text-[#0f2942] shadow-md'
                    : 'text-blue-50 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="h-5 w-5 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar Desktop */}
      <aside className="sticky top-4 m-4 hidden h-[calc(100vh-2rem)] w-64 shrink-0 flex-col rounded-2xl bg-gradient-to-br from-[#0f2942] via-[#174a74] to-[#2563eb] text-white shadow-xl lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-white/15 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600">
            <Headset className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight text-white">V&amp;C Systems</p>
            <p className="text-xs text-blue-200">Help Desk</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">{renderLinks()}</div>
        <div className="border-t border-white/15 p-4">
          <p className="text-xs text-blue-100/75">Mesa de Ayuda Corporativa</p>
          <p className="mt-0.5 text-xs font-medium text-blue-50">{ROLE_LABELS[user.role]}</p>
        </div>
      </aside>

      {/* Sidebar Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/60" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-50 my-3 ml-3 flex h-[calc(100vh-1.5rem)] w-64 flex-col rounded-2xl bg-gradient-to-br from-[#0f2942] via-[#174a74] to-[#2563eb] text-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-white/15 px-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
                  <Headset className="h-4 w-4 text-white" />
                </div>
                <span className="text-sm font-bold">V&amp;C Systems</span>
              </div>
              <button onClick={() => setSidebarOpen(false)} className="rounded p-1 text-blue-100 hover:bg-white/10 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderLinks(() => setSidebarOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-3 z-20 mx-3 mt-3 flex h-16 items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 shadow-lg sm:top-4 sm:mx-4 sm:mt-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/" className="text-base font-bold text-[#0f2942] sm:text-lg">
              V&amp;C Systems – Help Desk
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-left hover:bg-slate-100"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0f2942] text-white">
                  <UserIcon className="h-4 w-4" />
                </div>
                <div className="hidden sm:block">
                  <p className="text-sm font-semibold leading-tight text-slate-900">{user.fullName}</p>
                  <p className="text-xs text-blue-700">{user.roleDisplayName || ROLE_LABELS[user.role]}</p>
                </div>
                <ChevronDown className="h-4 w-4 text-slate-500" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                  <div className="border-b border-slate-100 pb-2.5">
                    <p className="text-sm font-semibold text-slate-900">{user.fullName}</p>
                    <p className="text-xs text-slate-500">{user.email}</p>
                    <span className="mt-1.5 inline-block rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                      {ROLE_LABELS[user.role]}
                    </span>
                    {user.company && (
                      <p className="mt-1 text-xs text-slate-500">Empresa: {user.company.name}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-2 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" /> Cerrar sesión
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="hidden items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 md:inline-flex"
              title="Cerrar sesión"
            >
              <LogOut className="h-4 w-4" /> Salir
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
