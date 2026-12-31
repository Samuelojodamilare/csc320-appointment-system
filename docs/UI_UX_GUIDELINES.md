# UI/UX Guidelines

The approved identity is **Premium Lavender**: light, premium, minimal, modern, lavender/plum, warm near-white surfaces, Inter and Lucide icons. The owner's [visual reference](design-references/landing-page-reference.png) guides composition, scale and depth on every page, and the approved landing page is the standard that later pages follow. DESIGN_SYSTEM.md explains how it is applied and defines tokens, motion and component contracts; PAGE_SPECIFICATIONS.md defines screens; USER_FLOWS.md defines journeys; AI_INTERFACE_SPECIFICATION.md defines the assistant.

## Experience priorities
1. Make service discovery and booking straightforward; retain clear service/date/time/provider context.
2. Provide distinct Client, Provider and Admin layouts using shared visual tokens.
3. Show statuses and actions clearly; no decorative text, fabricated statistics or unimplemented buttons.
4. Keep every layout responsive; test at 360, 768 and 1280px.
5. Integrate AI as an alternative booking entry, not a replacement for the scheduling engine.

## Interactions
Provide labelled fields, inline validation, loading, empty, retry, success, disabled and permission states. Preserve valid inputs after recoverable errors. Confirm destructive actions. Prevent duplicate submissions. Show actual backend result. Use accessible semantic markup, visible focus, keyboard navigation and reduced motion. Do not rely on colour alone.

Never choose a booking time for the client: a time is selected only after they pick it. If a time they chose is no longer free, say so and leave the choice open. Previews on public pages must use live services, providers and availability, and every control in them must work.

## Motion
Use motion to introduce a page, confirm a choice or show progress, following the rules in DESIGN_SYSTEM.md. Signed-in screens are working tools: keep to transitions, loading states and step changes there, without scroll reveals.

## Implementation
Use reusable components and semantic tokens in the existing plain CSS architecture; do not add Tailwind CSS. Preserve working behaviour while restyling.

Present the landing page, booking interface, Client dashboard and Admin dashboard for review as each is completed. Apply the patterns to the remaining screens, including all Provider screens, only after approval. Do not spend the two-week window on dark mode, animation beyond the rules above or drag-and-drop calendars. Rescheduling already works and must be kept. A calendar view and profile page are optional; omit their links unless functional.
