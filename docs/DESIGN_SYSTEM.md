# Design System — Premium Lavender

## Approved direction
A premium, light, modern scheduling product for general-purpose services. Use lavender and deep plum with warm, near-white surfaces. Make it original, restrained, calm and professional; do not copy proprietary interfaces or fall back to generic blue-and-white dashboards.

## Status
The foundation was built on Day 4 with the existing plain CSS architecture; Tailwind CSS is not used. The owner's review of the landing page (Checkpoint 1) is pending.

| Part | Where |
|---|---|
| Tokens and shared classes | `src/app/globals.css` |
| Landing page layout | `src/app/landing.css`, `src/app/page.tsx` |
| Header, navigation, footer | `src/components/Shell.tsx`, `SiteMenu.tsx` |
| Alert, badge, table, calendar tile | `src/components/ui.tsx` |
| Button with loading state | `src/components/SubmitButton.tsx` |
| Inter (Latin, self-hosted, SIL Open Font License) | `src/app/fonts/` |

All pages use the new colours, type and shared components. Only the landing page has a new layout; the others follow at their checkpoints. Until Day 7, Provider and Admin keep a top navigation instead of the planned sidebar.

## 1. Semantic colour tokens
Define CSS variables centrally in `src/app/globals.css`, replacing the existing values. Keep existing class names where practical so working pages are not broken. Components must use semantic tokens rather than arbitrary hex values.

| Token | Hex | Use |
|---|---|---|
| primary | #7661A8 | Primary actions, links, selected controls |
| primary-hover | #66518F | Hover/pressed actions |
| plum | #49375F | Headings and strong emphasis |
| accent | #EAE3F5 | Selected backgrounds and subtle highlights |
| background | #F6F3FA | Application canvas |
| surface | #FFFFFF | Cards, dialogs, inputs |
| text | #302B35 | Main copy |
| muted | #716B78 | Secondary copy |
| border | #E7E1ED | Decorative dividers |
| control-border | #8A7F98 | Input and interactive boundaries when needed |
| focus | #7661A8 | Visible keyboard focus ring |
| success-bg | #E5F3EB | Confirmed status |
| success-text | #276749 | Confirmed text |
| warning-bg | #FFF2DE | Warnings and no-show status |
| warning-text | #875A16 | Warning text |
| danger-bg | #FCE9EA | Cancelled and error states |
| danger-text | #A33B45 | Error text |
| neutral-bg | #EFEAF5 | Completed status |
| neutral-text | #49375F | Completed text |

Primary buttons use white text; headings use plum or charcoal. Use accent for selected date/slot backgrounds with dark text and a clear border. Use non-colour cues (labels, checkmarks, icons) for state. Do not invent a pending status; the stored value `booked` is displayed as Confirmed. Check text contrast (WCAG AA: 4.5:1 normal, 3:1 large) and meaningful control/focus contrast (3:1); adjust tokens centrally if needed. Do not use pale lavender for readable text. On `accent` backgrounds use `plum` or `text`: `primary` (4.15:1) and `muted` (4.12:1) fall below 4.5:1 there.

## 2. Type and spacing
Inter with system sans-serif fallback. Use 32/40px semibold page titles on desktop, 24/32px on mobile; 20/28px section titles; 16/24px card titles; 14–16px body; 12–14px metadata; 14px medium labels/buttons. Use tabular numerals for time and counts. Landing hero may use 44/52px desktop, 32/40px mobile. Avoid all-caps paragraphs and excessive weight changes.

4px spacing scale: 4, 8, 12, 16, 24, 32, 40, 48, 64px. Standard page padding 32px desktop, 24px tablet, 16px mobile. Cards 16–24px padding, 12–16px radius; inputs 10–12px radius; subtle 1px borders and optional low-opacity shadow. Dialogs up to 480px, forms up to 640px. Avoid nested cards and redundant headings.

## 3. Layout system
- Client and public content max width 1120px; public top navigation approximately 64px tall.
- Provider and Admin desktop sidebar 240px with text and Lucide icons, white surface, current item tinted lavender. Top bar 64px, main content flexible.
- Below 1024px sidebar becomes labelled menu/drawer; below 768px booking grid and dashboard sections stack. Desktop booking: selection column plus 320px summary; on mobile summary follows inputs.
- Service grid: three columns desktop, two tablet, one mobile. Admin metrics: four, two, then one or two according to readable width. Tables may scroll within a labelled region or become cards. No page-level horizontal overflow at 360px.
- Use images selectively for landing/service discovery only if useful. Prefer original or licensed realistic professional-service imagery; never add fabricated endorsements or decorative photos to admin screens.

## 4. Component contract
| Component | Appearance and behaviour |
|---|---|
| Button | Primary filled, secondary outlined, ghost, destructive; 40–44px tall, at least 44px touch targets where practical; hover/pressed/focus/disabled/loading. Loading preserves width and disables duplicate submit. |
| Field | Visible label, required indicator where needed, 44px control, helper/error linked to input; preserve typed values on recoverable failure. |
| Card | White surface, light border; use heading, essentials and one main action; no fake links. |
| Badge | Confirmed green, Completed neutral/plum, Cancelled red, No show amber; always text. |
| Date picker | Current day outline, selected day solid/tint with check or explicit selection; past days disabled; keyboard operable; don't claim future dates unavailable until checked. |
| Slot selector | Group by morning/afternoon when useful; show actual server-returned slots, explicit selected state, provider/time zone visible. On conflict remove stale slot and return to selection. |
| Step indicator | Service → Date & time → Review; highlight current step with text and accessible label. Back preserves input; changing service/date invalidates stale slots. |
| Dialog/drawer | Labelled title, Escape, visible close, focus trap/return; cancellation confirms consequences. On phone use full-width panel if needed. |
| Table | Clear headers, 14px text, status label, explicit row actions, filters, loading/empty/error; no fake sorting/pagination. |
| Skeleton | Match final layout; show state without shifting controls; honour reduced motion. |
| Toast/alert | Success only after backend result. Critical errors inline with retry/recovery; announce updates accessibly. |
| AI slot card | Service, provider, local date/time, duration, select action; backed by server results only. |

Use Lucide icons (16–20px; consistent stroke) with accessible labels for icon-only controls. They come from `lucide-react`. Extend the existing `src/components/ui.tsx` and `Shell.tsx`; split them into smaller files only when useful.

## 5. Quality gates
At 360, 768 and 1280px, check overflow, readable typography, menu, date/slot controls, tables and dialog. Test keyboard-only tab/enter/escape, visible focus, labelled inputs, reduced motion, screen-reader status announcements and contrast. Avoid arbitrary colours, heavy shadows, excessive gradients, decoration, filler badges, fake data and dead controls. Dark mode is out of scope.
