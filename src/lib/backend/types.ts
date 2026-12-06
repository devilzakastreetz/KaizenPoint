import type { Feedback, NewTicketInput, Profile, Snapshot, Ticket, TicketPatch } from '../types';
import type { DeviceClaim, DeviceInfo } from '../device';

export interface Backend {
  mode: 'supabase' | 'demo';
  getCurrentProfile(): Promise<Profile | null>;
  signIn(email: string, password: string): Promise<Profile>;
  signUp(email: string, password: string, fullName: string, position: string): Promise<Profile>;
  signOut(): Promise<void>;
  fetchAll(me: Profile): Promise<Snapshot>;
  createTicket(me: Profile, input: NewTicketInput): Promise<Ticket>;
  updateTicket(me: Profile, id: string, patch: TicketPatch): Promise<void>;
  addFeedback(me: Profile, ticketId: string, rating: number, comment: string): Promise<Feedback | void>;
  markNotificationsRead(me: Profile, ids: number[]): Promise<void>;
  updateProfile(me: Profile, id: string, patch: Partial<Pick<Profile, 'full_name' | 'position' | 'department' | 'role'>>): Promise<void>;
  uploadPhoto(me: Profile, file: File): Promise<string>;
  /** Подписка на изменения (Realtime / BroadcastChannel). Возвращает отписку. */
  subscribe(me: Profile, onChange: () => void, onStatus?: (online: boolean) => void): () => void;
  resetDemo?(): void;
  /** Привязка админ-панели к этому устройству (только Supabase) */
  claimAdminDevice?(): Promise<DeviceClaim>;
  releaseAdminDevice?(): Promise<boolean>;
  adminDeviceInfo?(): Promise<DeviceInfo | null>;
}
