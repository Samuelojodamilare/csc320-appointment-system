# AI Interface Specification

**Status: planned enhancement, not implemented.** The assistant is available to Clients only.

## Presentation
Client-only expanded assistant page or panel, with a compact labelled floating entry point that does not cover primary buttons. On mobile use a full-height view with close/back and accessible composer. Use Vibrant Premium Lavender tokens: white assistant messages, soft lavender user messages, structured cards for actions. Keep manual booking accessible. No fictional live availability or claims of successful bookings.

## Interaction states
| State | Screen response |
|---|---|
| Idle | “How can I help you book an appointment?” and suggested prompts: Show available services; Find the earliest appointment; I need a consultation tomorrow afternoon. |
| Clarifying | Ask one focused question for missing service/date/time; show real services if useful. |
| Checking | Show progress with accessible announcement; avoid duplicate submissions. |
| Options | Up to a small number of actual returned slots; show service, provider, local date/time, duration and Select action. |
| Review | Open the normal booking review step: full details, optional note, Back/change and Confirm booking button. |
| Submitting | Disable duplicate confirmation; show progress. |
| Success | Actual saved appointment reference and View appointment link. |
| Conflict | Explain selected slot was taken; clear the selection and offer refreshed real options; require fresh confirmation. |
| Unavailable | Explain no matching availability or temporary AI service failure; retry/manual booking action. |

## Implementation contract
Use AI_FEATURES.md tool names: searchServices and findAvailableSlots are validated, read-only server tools. Model may interpret intent, not decide permissions or create arbitrary records. Render options from structured backend results rather than relying on model-generated slot text. Do not send unnecessary personal data to AI.

Explicit confirmation is enforced by application state and backend, not by a model prompt. When the client selects a returned slot, open the same review step as manual booking (`/book` with the service, date and time). That page validates the selection on the server for the signed-in client. Confirmation is a dedicated button that calls the existing `bookAction`, which checks the session and availability again. No separate proposal record is needed. A repeated submission cannot create a second appointment, because the first one makes the time unavailable. The model has no unrestricted write tool or database access. Never silently substitute another slot.

Limit request sizes and frequency; protect server-only keys; return user-safe errors. An AI service timeout must not interrupt manual booking. Support clarification, safe context preservation, and sign-in recovery. No automated rescheduling/cancellation, no medical/legal advice, no voice/SMS integrations.

## Acceptance
At desktop and mobile: welcome, clarification, actual slot cards, selected review, explicit submit and saved result are usable with keyboard. No database write before explicit action; invalid or stale selections fail safely; AI service failure links to functional manual booking.
