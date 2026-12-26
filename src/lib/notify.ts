import type { DatabaseSync } from "node:sqlite";

/** Creates an in-app notification for a user. */
export function notify(db: DatabaseSync, userId: number, title: string, message: string, link: string | null = null) {
  db.prepare("INSERT INTO notifications(user_id, title, message, link) VALUES (?, ?, ?, ?)").run(userId, title, message, link);
}

/**
 * Queues an email. Without an SMTP provider configured, emails are stored in
 * the outbox with status "logged" so they can be inspected on the Admin >
 * Email outbox page. To send real email, plug a provider (for example
 * Nodemailer with an SMTP account) into this function and set status "sent".
 */
export function queueEmail(db: DatabaseSync, to: string, subject: string, body: string) {
  db.prepare("INSERT INTO email_outbox(to_email, subject, body, status) VALUES (?, ?, ?, 'logged')").run(to, subject, body);
}

export function logEvent(db: DatabaseSync, appointmentId: number, actorId: number | null, type: string, details: string | null = null) {
  db.prepare("INSERT INTO appointment_events(appointment_id, actor_id, event_type, details) VALUES (?, ?, ?, ?)").run(
    appointmentId,
    actorId,
    type,
    details,
  );
}
