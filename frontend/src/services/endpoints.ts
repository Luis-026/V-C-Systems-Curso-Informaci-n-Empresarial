import { api } from './api';
import {
  Category,
  Company,
  ManagedUser,
  NotificationLog,
  PaginationMeta,
  ReportsSummary,
  RoleName,
  SLA,
  SlaTimeRule,
  Ticket,
  TicketPriority,
  TicketStatus,
  User,
} from '../types';

export interface TicketListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: TicketStatus | '';
  priority?: TicketPriority | '';
  categoryId?: string;
  technicianId?: string;
  unassignedOnly?: boolean;
  sortOrder?: 'asc' | 'desc';
}

export const authService = {
  async login(email: string, password: string) {
    const { data } = await api.post<{ success: boolean; data: { token: string; user: User } }>('/auth/login', {
      email,
      password,
    });
    return data.data;
  },
  async logout() {
    await api.post('/auth/logout');
  },
  async me() {
    const { data } = await api.get<{ success: boolean; data: User }>('/auth/me');
    return data.data;
  },
};

export const categoryService = {
  async list(onlyActive = false) {
    const { data } = await api.get<{ success: boolean; data: Category[] }>('/categories', {
      params: { onlyActive },
    });
    return data.data;
  },
  async create(payload: { name: string; description?: string }) {
    const { data } = await api.post<{ success: boolean; data: Category; message: string }>('/categories', payload);
    return data;
  },
  async update(id: string, payload: { name?: string; description?: string }) {
    const { data } = await api.put<{ success: boolean; data: Category; message: string }>(`/categories/${id}`, payload);
    return data;
  },
  async toggleStatus(id: string, isActive: boolean) {
    const { data } = await api.patch<{ success: boolean; data: Category; message: string }>(
      `/categories/${id}/status`,
      { isActive }
    );
    return data;
  },
};

export const ticketService = {
  async create(formData: FormData) {
    const { data } = await api.post<{ success: boolean; data: Ticket; message: string }>('/tickets', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async listMyTickets(params: TicketListParams) {
    const { data } = await api.get<{
      success: boolean;
      data: { items: Ticket[]; pagination: PaginationMeta };
    }>('/tickets/my-tickets', { params });
    return data.data;
  },
  async listAssigned(params: TicketListParams) {
    const { data } = await api.get<{
      success: boolean;
      data: { items: Ticket[]; pagination: PaginationMeta };
    }>('/tickets/assigned', { params });
    return data.data;
  },
  async listAll(params: TicketListParams) {
    const { data } = await api.get<{
      success: boolean;
      data: { items: Ticket[]; pagination: PaginationMeta };
    }>('/tickets', { params });
    return data.data;
  },
  async getById(id: string) {
    const { data } = await api.get<{ success: boolean; data: Ticket }>(`/tickets/${id}`);
    return data.data;
  },
  async assign(id: string, payload: { technicianId: string; notes?: string }) {
    const { data } = await api.patch<{ success: boolean; data: Ticket; message: string }>(
      `/tickets/${id}/assign`,
      payload
    );
    return data;
  },
  async updateStatus(id: string, payload: { status: TicketStatus; observation?: string }) {
    const { data } = await api.patch<{
      success: boolean;
      message: string;
      data: {
        ticket: Ticket;
        notification: { id: string; status: string; errorMessage?: string | null };
      };
    }>(`/tickets/${id}/status`, payload);
    return data;
  },
  async addComment(id: string, payload: { content: string; isInternal?: boolean }) {
    const { data } = await api.post<{ success: boolean; message: string }>(`/tickets/${id}/comments`, payload);
    return data;
  },
};

export const userService = {
  async list(params: { page?: number; limit?: number; search?: string; role?: RoleName | '' }) {
    const { data } = await api.get<{
      success: boolean;
      data: { items: ManagedUser[]; pagination: PaginationMeta };
    }>('/users', { params });
    return data.data;
  },
  async listTechnicians() {
    const { data } = await api.get<{
      success: boolean;
      data: Array<{ id: string; fullName: string; email: string; _count: { assignedTickets: number } }>;
    }>('/users/technicians');
    return data.data;
  },
  async create(payload: {
    fullName: string;
    email: string;
    password: string;
    role: RoleName;
    companyId?: string | null;
    slaId?: string | null;
  }) {
    const { data } = await api.post<{ success: boolean; data: ManagedUser; message: string }>('/users', payload);
    return data;
  },
  async update(
    id: string,
    payload: {
      fullName?: string;
      email?: string;
      password?: string;
      role?: RoleName;
      companyId?: string | null;
      slaId?: string | null;
    }
  ) {
    const { data } = await api.put<{ success: boolean; data: ManagedUser; message: string }>(`/users/${id}`, payload);
    return data;
  },
  async toggleStatus(id: string, isActive: boolean) {
    const { data } = await api.patch<{ success: boolean; message: string }>(`/users/${id}/status`, { isActive });
    return data;
  },
};

export const companyService = {
  async list() {
    const { data } = await api.get<{ success: boolean; data: Company[] }>('/companies');
    return data.data;
  },
  async create(payload: {
    name: string;
    ruc?: string;
    contactEmail?: string;
    contactPhone?: string;
    slaId?: string | null;
  }) {
    const { data } = await api.post<{ success: boolean; data: Company; message: string }>('/companies', payload);
    return data;
  },
  async update(
    id: string,
    payload: {
      name?: string;
      ruc?: string;
      contactEmail?: string;
      contactPhone?: string;
      slaId?: string | null;
    }
  ) {
    const { data } = await api.put<{ success: boolean; data: Company; message: string }>(`/companies/${id}`, payload);
    return data;
  },
  async toggleStatus(id: string, isActive: boolean) {
    const { data } = await api.patch<{ success: boolean; message: string }>(`/companies/${id}/status`, { isActive });
    return data;
  },
};

export const slaService = {
  async list() {
    const { data } = await api.get<{ success: boolean; data: SLA[] }>('/slas');
    return data.data;
  },
  async create(payload: {
    name: string;
    description?: string;
    attentionTimeMinutes: number;
    resolutionTimeMinutes: number;
    timeRule: SlaTimeRule;
    businessStartHour: number;
    businessEndHour: number;
    businessDays: number[];
    isDefault?: boolean;
    isActive?: boolean;
  }) {
    const { data } = await api.post<{ success: boolean; data: SLA; message: string }>('/slas', payload);
    return data;
  },
  async update(id: string, payload: Partial<SLA>) {
    const { data } = await api.put<{ success: boolean; data: SLA; message: string }>(`/slas/${id}`, payload);
    return data;
  },
};

export const reportService = {
  async summary(params: {
    startDate?: string;
    endDate?: string;
    categoryId?: string;
    technicianId?: string;
    status?: TicketStatus | '';
  }) {
    const { data } = await api.get<{ success: boolean; data: ReportsSummary }>('/reports/summary', { params });
    return data.data;
  },
};

export const notificationService = {
  async list(params: { page?: number; limit?: number; status?: string }) {
    const { data } = await api.get<{
      success: boolean;
      data: { items: NotificationLog[]; pagination: PaginationMeta };
    }>('/notifications', { params });
    return data.data;
  },
};
