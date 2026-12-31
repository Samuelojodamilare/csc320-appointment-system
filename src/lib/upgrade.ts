import type { DatabaseSync } from "node:sqlite";

/**
 * Brings a database made by an earlier version up to date without losing data.
 * Runs on every start and changes nothing when there is nothing to do.
 *
 * appointments.service_name keeps the name a service had when it was booked.
 * Older records get the present name, which is also the original one: services
 * could not be renamed before this column existed.
 */
export function upgradeDatabase(db: DatabaseSync) {
  const hasColumn = () => db.prepare("SELECT 1 FROM pragma_table_info('appointments') WHERE name = 'service_name'").get() !== undefined;
  if (hasColumn() && !db.prepare("SELECT 1 FROM appointments WHERE service_name IS NULL LIMIT 1").get()) return;
  db.exec("BEGIN IMMEDIATE");
  try {
    // Checked again: another process may have finished the upgrade while this one waited.
    if (!hasColumn()) db.exec("ALTER TABLE appointments ADD COLUMN service_name TEXT");
    db.exec("UPDATE appointments SET service_name = (SELECT name FROM services WHERE id = service_id) WHERE service_name IS NULL");
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
