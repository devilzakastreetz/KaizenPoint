export type Role = 'user' | 'staff' | 'admin';
export type TicketType = 'problem' | 'kaizen';
export type Priority = 'low' | 'medium' | 'high' | 'critical';

export type Status =
  | 'Новая'
  | 'На рассмотрении'
  | 'Назначен исполнитель'
  | 'Принята в работу'
  | 'Одобрено'
  | 'Отклонено'
  | 'Запланировано'
  | 'На этапе внедрения'
  | 'На проверке'
  | 'Выполнена'
  | 'Внедрено'
  | 'Закрыта'
  | 'Возвращена на доработку';

export interface Profile {
  id: string;
  full_name: string;
  email: string | null;
  role: Role;
  position: string | null;
  department: string | null;
  created_at: string;
}

export interface Ticket {
  id: string;
  number: string;
  type: TicketType;
  title: string;
  category: string;
  description: string;
  location: string | null;
  solution: string | null;
  expected_effect: string | null;
  priority: Priority;
  status: Status;
  author_id: string;
  assignee_id: string | null;
  deadline: string | null;
  photo_before_url: string | null;
  photo_after_url: string | null;
  report_comment: string | null;
  delay_reason: string | null;
  feasibility: string | null;
  resources: string | null;
  risks: string | null;
  admin_comment: string | null;
  rejection_reason: string | null;
  return_reason: string | null;
  status_comment: string | null;
  is_repeat: boolean;
  created_at: string;
  updated_at: string;
  first_reaction_at: string | null;
  assigned_at: string | null;
  accepted_at: string | null;
  completed_at: string | null;
  closed_at: string | null;
}

export interface HistoryEntry {
  id: number;
  ticket_id: string;
  actor_id: string | null;
  old_status: Status | null;
  new_status: Status;
  comment: string | null;
  created_at: string;
}

export interface AppNotification {
  id: number;
  user_id: string;
  ticket_id: string | null;
  title: string;
  body: string | null;
  is_read: boolean;
  created_at: string;
}

export interface Feedback {
  id: number;
  ticket_id: string;
  author_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface Snapshot {
  profiles: Profile[];
  tickets: Ticket[];
  history: HistoryEntry[];
  notifications: AppNotification[];
  feedback: Feedback[];
}

export interface NewTicketInput {
  type: TicketType;
  title: string;
  category: string;
  description: string;
  location?: string | null;
  solution?: string | null;
  expected_effect?: string | null;
  photo_before_url?: string | null;
}

export type TicketPatch = Partial<
  Omit<Ticket, 'id' | 'number' | 'type' | 'author_id' | 'created_at' | 'updated_at'>
>;
