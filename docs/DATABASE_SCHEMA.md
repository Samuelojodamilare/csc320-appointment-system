# Database Schema

SQLite is the system of record. The executable schema is `src/lib/schema.ts`; [schema.sql](schema.sql) is the readable copy, and both must stay the same. See also the [ER diagram](diagrams/er-diagram.png); it does not show `appointments.service_name` yet and is updated with the final documentation on Day 13.

## 1. General rules
- Integer auto-increment primary keys, except where stated.
- Booleans are `0` or `1`.
- Appointment times are local wall-clock text (`YYYY-MM-DDTHH:MM`).
- `created_at` and `updated_at` are UTC text from `datetime('now')`; `sessions.expires_at` is an ISO 8601 UTC string.
- Foreign keys are enforced on each connection.
- Tables are created with `CREATE TABLE IF NOT EXISTS`. There is no migration tool, so editing a definition does **not** change an existing database. Any schema change needs approval and a data-preserving upgrade step in `src/lib/upgrade.ts`, which runs on every start and does nothing when the database is up to date.

### Upgrades
| Added | Change | Existing records |
|---|---|---|
| Day 8 | Column `appointments.service_name` | Filled with the service's present name. The application could not rename services before, so this is also the original name. Only a name changed directly in the database file cannot be recovered. No record is removed or otherwise changed, and the previous version can still open the database |

## 2. Tables

### users
| Column | Type | Rules |
|---|---|---|
| id | INTEGER | Primary key |
| full_name | TEXT | Required |
| email | TEXT | Required, unique |
| phone | TEXT | Optional |
| password_hash | TEXT | Required, `salt:hash` (scrypt) |
| role | TEXT | `client`, `provider` or `admin` |
| is_active | INTEGER | Default 1 |
| created_at | TEXT | Default now |

### provider_profiles
One-to-one with provider users.

| Column | Type | Rules |
|---|---|---|
| user_id | INTEGER | Primary key, references users |
| specialty | TEXT | Required |
| bio, location | TEXT | Optional |

### services
| Column | Type | Rules |
|---|---|---|
| id | INTEGER | Primary key |
| provider_id | INTEGER | Required, references users |
| name | TEXT | Required |
| description | TEXT | Optional |
| duration_minutes | INTEGER | 10–240 |
| is_active | INTEGER | Default 1 |

### availability
| Column | Type | Rules |
|---|---|---|
| id | INTEGER | Primary key |
| provider_id | INTEGER | Required, references users |
| day_of_week | INTEGER | 0 (Sunday) to 6 (Saturday) |
| start_time, end_time | TEXT | `HH:MM`, start before end |

### time_off
| Column | Type | Rules |
|---|---|---|
| id | INTEGER | Primary key |
| provider_id | INTEGER | Required, references users |
| off_date | TEXT | `YYYY-MM-DD`, unique per provider |
| reason | TEXT | Optional |

### appointments
| Column | Type | Rules |
|---|---|---|
| id | INTEGER | Primary key |
| reference_code | TEXT | Required, unique (`APT-XXXXXX`) |
| client_id, provider_id | INTEGER | Required, reference users |
| service_id | INTEGER | Required, references services |
| service_name | TEXT | The service's name when it was booked. Set for every new booking; empty only in a record written by an older version, until the next start |
| start_at, end_at | TEXT | Required, start before end |
| status | TEXT | `booked` (default), `completed`, `cancelled` or `no_show` |
| notes | TEXT | Optional client note |
| cancel_reason | TEXT | Set on cancellation |
| cancelled_by | INTEGER | References users |
| created_at, updated_at | TEXT | Default now |

### appointment_events
| Column | Type | Rules |
|---|---|---|
| id | INTEGER | Primary key |
| appointment_id | INTEGER | Required, references appointments |
| actor_id | INTEGER | References users; empty for the system |
| event_type | TEXT | `created`, `rescheduled`, `cancelled`, `completed`, `no_show` or `reminder_sent` |
| details | TEXT | Optional |
| created_at | TEXT | Default now |

### reminders
| Column | Type | Rules |
|---|---|---|
| id | INTEGER | Primary key |
| appointment_id | INTEGER | Required, references appointments |
| hours_before | INTEGER | Required, unique per appointment |
| status | TEXT | `sent` or `skipped` |
| created_at | TEXT | Default now |

### notifications
| Column | Type | Rules |
|---|---|---|
| id | INTEGER | Primary key |
| user_id | INTEGER | Required, references users |
| title, message | TEXT | Required |
| link | TEXT | Optional |
| is_read | INTEGER | Default 0 |
| created_at | TEXT | Default now |

### email_outbox
| Column | Type | Rules |
|---|---|---|
| id | INTEGER | Primary key |
| to_email, subject, body | TEXT | Required |
| status | TEXT | `logged` (default), `sent` or `failed` |
| created_at | TEXT | Default now |

### sessions
| Column | Type | Rules |
|---|---|---|
| token | TEXT | Primary key |
| user_id | INTEGER | Required, references users |
| expires_at | TEXT | Required |
| created_at | TEXT | Default now |

### settings
| Column | Type | Rules |
|---|---|---|
| key | TEXT | Primary key |
| value | TEXT | Required |

## 3. Indexes
- `idx_appt_provider_time` on `appointments(provider_id, start_at)`
- `idx_appt_client_time` on `appointments(client_id, start_at)`
- Automatic indexes for primary keys and unique rules

## 4. Double-booking protection
The slot check and write share one `BEGIN IMMEDIATE` transaction. See [BUSINESS_RULES.md](BUSINESS_RULES.md#overlap-rule).

## 5. Demo data
With `DEMO_MODE=true`, an empty database receives one admin, three providers, two clients, four services, weekly hours, one day off, default settings and sample appointments. Demo accounts use a published password and must not be used in a public deployment.
