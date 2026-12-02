export type RoleName = 'CLIENT' | 'TECHNICIAN' | 'SUPERVISOR';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
export type SlaTimeRule = 'CALENDAR_HOURS' | 'BUSINESS_HOURS';
export type NotificationStatus = 'PENDING' | 'SENT' | 'FAILED';

export interface Company {
  id: string;
  name: string;
  ruc?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  slaId?: string | null;
  sla?: { id: string; name: string } | null;
  isActive: boolean;
  _count?: { users: number; tickets: number };
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: RoleName;
  roleDisplayName: string;
  company?: { id: string; name: string } | null;
  sla?: { id: string; name: string } | null;
  isActive: boolean;
  createdAt?: string;
}

export interface ManagedUser {
  id: string;
  fullName: string;
  email: string;
  isActive: boolean;
  createdAt: string;
  role: { id: string; name: RoleName; displayName: string };
  company?: { id: string; name: string } | null;
  sla?: { id: string; name: string } | null;
}

export interface Category {
  id: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  _count?: { tickets: number };
}

export interface SLA {
  id: string;
  name: string;
  description?: string | null;
  attentionTimeMinutes: number;
  resolutionTimeMinutes: number;
  timeRule: SlaTimeRule;
  businessStartHour: number;
  businessEndHour: number;
  businessDays: number[];
  isDefault: boolean;
  isActive: boolean;
  _count?: { companies: number; tickets: number };
}

export interface TicketHistoryItem {
  id: string;
  ticketId: string;
  previousStatus: TicketStatus | null;
  newStatus: TicketStatus;
  action: string;
  comment?: string | null;
  createdAt: string;
  changedBy: {
    id: string;
    fullName: string;
    role: { name: RoleName; displayName: string };
  };
}

export interface TicketCommentItem {
  id: string;
  ticketId: string;
  content: string;
  isInternal: boolean;
  createdAt: string;
  author: {
    id: string;
    fullName: string;
    role: { name: RoleName; displayName: string };
  };
}

export interface TicketAssignmentItem {
  id: string;
  assignedAt: string;
  unassignedAt?: string | null;
  isCurrent: boolean;
  notes?: string | null;
  technician: { id: string; fullName: string; email: string };
  assignedBy: { id: string; fullName: string };
}

export interface Ticket {
  id: string;
  code: string;
  subject: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
  createdAt: string;
  updatedAt: string;
  assignedAt?: string | null;
  firstAttentionAt?: string | null;
  resolvedAt?: string | null;
  closedAt?: string | null;
  attentionDueAt?: string | null;
  resolutionDueAt?: string | null;
  slaAttentionMet?: boolean | null;
  slaResolutionMet?: boolean | null;
  slaMet?: boolean | null;
  category: { id: string; name: string };
  client: {
    id: string;
    fullName: string;
    email: string;
    company?: { id: string; name: string; contactEmail?: string | null; contactPhone?: string | null } | null;
  };
  company?: { id: string; name: string; contactEmail?: string | null; contactPhone?: string | null } | null;
  assignedTechnician?: { id: string; fullName: string; email: string } | null;
  sla?: SLA | null;
  history?: TicketHistoryItem[];
  comments?: TicketCommentItem[];
  assignments?: TicketAssignmentItem[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ReportsSummary {
  totalTickets: number;
  unassignedTickets: number;
  ticketsByStatus: Array<{ status: TicketStatus; label: string; count: number }>;
  ticketsByTechnician: Array<{
    technicianId: string;
    technicianName: string;
    email: string;
    isActive: boolean;
    total: number;
    open: number;
    inProgress: number;
    resolved: number;
    closed: number;
  }>;
  ticketsByCategory: Array<{
    categoryId: string;
    categoryName: string;
    isActive: boolean;
    count: number;
  }>;
  averageAttentionTime: {
    resolvedCount: number;
    averageResolutionMinutes: number;
    averageResolutionHours: number;
    averageFirstAttentionMinutes: number;
  };
  slaCompliance: {
    evaluableCount: number;
    compliantCount: number;
    nonCompliantCount: number;
    compliancePercentage: number;
  };
}

export interface NotificationLog {
  id: string;
  recipientEmail: string;
  subject: string;
  body: string;
  previousStatus?: TicketStatus | null;
  newStatus: TicketStatus;
  status: NotificationStatus;
  errorMessage?: string | null;
  sentAt?: string | null;
  createdAt: string;
  ticket: { id: string; code: string; subject: string };
  recipient: { id: string; fullName: string; email: string };
}
