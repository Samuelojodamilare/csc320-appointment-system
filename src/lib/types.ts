export type Role = "client" | "provider" | "admin";
export type AppointmentStatus = "booked" | "completed" | "cancelled" | "no_show";

export interface User {
  id: number;
  full_name: string;
  email: string;
  phone: string | null;
  role: Role;
  is_active: number;
  created_at: string;
}

export interface Service {
  id: number;
  provider_id: number;
  name: string;
  description: string | null;
  duration_minutes: number;
  is_active: number;
}

export interface AppointmentRow {
  id: number;
  reference_code: string;
  client_id: number;
  provider_id: number;
  service_id: number;
  start_at: string;
  end_at: string;
  status: AppointmentStatus;
  notes: string | null;
  cancel_reason: string | null;
  cancelled_by: number | null;
  created_at: string;
  updated_at: string;
  client_name: string;
  client_email: string;
  provider_name: string;
  provider_email: string;
  service_name: string;
  duration_minutes: number;
  specialty: string | null;
  location: string | null;
}

/** Error with a message that is safe to show to the user. */
export class AppError extends Error {}
