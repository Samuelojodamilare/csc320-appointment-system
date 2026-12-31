# AI Features Specification

**Status: planned enhancement, not implemented.** OpenAI is the preferred provider, subject to API access and configuration. Work starts only after manual booking is reliable.

## 1. Purpose
The AI assistant reduces friction when clients search for a service and suitable appointment time. It is not the booking database, does not control permissions, and does not independently commit bookings.

## 2. MVP capabilities
### A. Natural-language request understanding
Examples:
- “I need a consultation tomorrow afternoon.”
- “Is anyone available for general support on Friday?”
- “Show me appointments after 3 pm next week.”

The assistant should extract, where possible:
- Service intent
- Preferred date or date range
- Preferred time range
- Preferred provider
- Optional constraints

If required information is missing or ambiguous, ask a concise follow-up question. Interpret relative dates using the organisation's time zone and current date supplied by the server.

### B. Service discovery
The assistant can call a server tool that searches active services. It must use returned service IDs and names, not invent them.

### C. Slot recommendations
The assistant can call a server tool to retrieve available slots. The tool must use `getAvailableSlots` in `src/lib/slots.ts`, as the normal booking page does. Present only returned slots.

### D. Booking hand-off
1. Assistant proposes real slots.
2. Client selects one.
3. The application opens the normal booking review step with service, provider, date, time and duration.
4. Client explicitly confirms with the Confirm booking button.
5. The existing `bookAction` revalidates and creates the appointment.
6. Success is shown only after the booking commits.

## 3. Tool contract (conceptual)
`searchServices(query)`
- Input: search text.
- Output: active service IDs, names, descriptions, and durations.

`findAvailableSlots(serviceId, dateFrom, dateTo)`
- Input: validated service ID and a limited date range. The service determines the provider.
- Output: actual available slots with provider name, start, end and time zone.

There is no booking tool. Appointments are created only by the existing `bookAction` after the client confirms, using the identity in the server session and the same transaction as manual booking.

## 4. Safety and reliability
- Treat user text and model output as untrusted.
- Validate all tool arguments on the server.
- Restrict tool access to the current authenticated user and their permissions.
- Never allow the model to set the client identity, role or appointment status.
- Never expose database queries, credentials, or stack traces.
- Do not send names, email addresses, phone numbers, passwords or appointment notes from the database to OpenAI.
- If AI service is unavailable, show a friendly message and keep manual booking fully functional.
- Limit message length and request frequency to control cost and abuse.
- Do not allow the AI to claim a booking is complete before the booking service confirms it.

## 5. UI behaviour
Follow AI_INTERFACE_SPECIFICATION.md for structured slots, review states and confirmation controls.
- Label the feature clearly as an AI assistant.
- Show that recommendations are based on current availability.
- Display slots as selectable UI options.
- Ask for explicit confirmation before creating a booking.
- Display a link or action to continue with standard manual booking.

## 6. Configuration
Planned server-only variables: `OPENAI_API_KEY` and `OPENAI_MODEL`. Add empty placeholders to `.env.example` when the feature is built, and keep real values in `.env.local`. If the key is missing, hide the assistant or show it as unavailable. Never use `NEXT_PUBLIC_*` for these values.

## 7. Out of scope
- AI diagnosis, legal or financial advice.
- Predictive no-show scoring.
- Automatic cancellation or rescheduling without client approval.
- Training a custom model.
- Voice calling or WhatsApp bot.
