# Design System — Premium Lavender

## Approved direction
A premium, light, modern scheduling product for general-purpose services. Use lavender and deep plum with warm, near-white surfaces. Make it original, restrained, calm and professional; do not copy proprietary interfaces or fall back to generic blue-and-white dashboards.

### Visual reference
![Landing page reference](design-references/landing-page-reference.png)

[The reference image](design-references/landing-page-reference.png) was supplied by the owner and guides every page. Take its composition, scale, spacing and depth; take colour from the tokens below. Its brand, sample text, dates, people and events are not OASMS content and must never appear in the application.

| In the reference | In OASMS |
|---|---|
| Very large, tight, centred heading | Hero heading in two tones: charcoal, then primary |
| Pill buttons, filled beside outlined | All `.btn` buttons |
| Coloured panels with the product running off the edge | `.panel` and `.step-panel`: plum, lavender or mist, 28px radius, white product surface cut off at the bottom |
| Booking card beside a month calendar | `SchedulePreview.tsx`, fed by live availability |
| White page, wide margins, few borders | White sections 112px apart; one mist section |
| Peach panel | Not used; the approved palette stays lavender and plum |

### Supplementary references
These refine single components. They do not replace the approved landing page, and none is to be reproduced.

| Image | Taken from it | Left out |
|---|---|---|
| [Navigation](design-references/navigation-reference.png) | Larger, darker links and a stronger brand | Announcement bar, square buttons |
| [Service card](design-references/service-card-reference.png) | Icon disc in a softly lit area, large title, quiet description | Charts, thick gradient borders |
| [Calendar](design-references/calendar-reference.png) | Large bold dates, tinted open days, a legend in words, roomy time buttons | Peach tones, waitlist, provider photos |
| [Mobile](design-references/mobile-reference.png) | Compact cards and tighter vertical rhythm | Phone frames, ratings, dark navy |

## Status
The foundation was built on Day 4 with the existing plain CSS architecture; Tailwind CSS is not used. The landing page (Checkpoint 1, Revision 2 with minor refinements) is approved. **It is the standard for every later page**: two-tone headings, Premium Lavender palette, product-led panels, the tinted calendar, pill buttons and the motion rules below. New pages reuse its classes and components instead of inventing variants.

| Part | Where |
|---|---|
| Tokens and shared classes | `src/app/globals.css` |
| Landing page layout | `src/app/landing.css`, `src/app/page.tsx` |
| Header, navigation, footer | `src/components/Shell.tsx`, `SiteMenu.tsx` |
| Alert, badge, table, calendar tile | `src/components/ui.tsx` |
| Loading states for buttons and links | `src/components/SubmitButton.tsx`, `LinkLabel.tsx` |
| Interactive schedule preview | `src/components/SchedulePreview.tsx` |
| Service card and calendar styles, shared by landing and booking | `src/app/scheduling.css`, `src/components/ServiceCard.tsx`, `calendar.tsx` |
| Service icons, chosen from the provider's own words | `src/lib/service-icons.ts`, `src/components/ServiceIcon.tsx` |
| Scroll reveal | `src/components/Reveal.tsx` |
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
Inter with system sans-serif fallback. Use 32/40px semibold page titles on desktop, 24/32px on mobile; 20/28px section titles; 16/24px card titles; 14–16px body; 12–14px metadata; 14px medium labels/buttons. Use tabular numerals for time and counts. The landing hero scales from 42px on phones to 84px on desktop, line height 1.02, letter spacing -0.05em; landing section headings scale from 30px to 48px. Two-tone headings use `text` and `primary`, on white or `background` only. Avoid all-caps paragraphs and excessive weight changes.

4px spacing scale: 4, 8, 12, 16, 24, 32, 40, 48, 64px; landing sections use 48px on phones, 80px on tablets and 112px on desktop. Standard page padding 32px desktop, 24px tablet, 16px mobile. Cards 16–24px padding, 12–16px radius (landing cards 24px, panels 28px); inputs 12px radius; buttons are pills; subtle 1px borders and optional low-opacity shadow. Dialogs up to 480px, forms up to 640px. Avoid nested cards and redundant headings.

## 3. Layout system
- Client and public content max width 1120px; public top navigation 80px tall with 16px links; signed-in navigation 72px with 15px links.
- Provider and Admin desktop sidebar 240px with text and Lucide icons, white surface, current item tinted lavender. Top bar 64px, main content flexible.
- Below 1024px sidebar becomes labelled menu/drawer; below 768px booking grid and dashboard sections stack. Desktop booking: selection column plus 320px summary; on mobile summary follows inputs.
- Service grid: three columns desktop, two tablet, one mobile. Admin metrics: four, two, then one or two according to readable width. Tables may scroll within a labelled region or become cards. No page-level horizontal overflow at 360px.
- Use images selectively for landing/service discovery only if useful. Prefer original or licensed realistic professional-service imagery; never add fabricated endorsements or decorative photos to admin screens.

## 4. Component contract
| Component | Appearance and behaviour |
|---|---|
| Button | Primary filled, secondary outlined, ghost, destructive; 44px tall, 54px for the main action, at least 44px touch targets where practical; hover/pressed/focus/disabled/loading. Loading preserves width and disables duplicate submit. |
| Field | Visible label, required indicator where needed, 44px control, helper/error linked to input; preserve typed values on recoverable failure. |
| Card | White surface, light border; use heading, essentials and one main action; no fake links. |
| Service card | Icon disc in a lavender area (a side strip on phones), 20px name, provider, duration and place, next free time in 16px; the whole card is one link. |
| Badge | Confirmed green, Completed neutral/plum, Cancelled red, No show amber; always text. |
| Calendar | 18px semibold dates and 14px counts. Open days are tinted with the number of free times; the selected day is solid primary with white text; closed days are plain and muted; today is underlined. A legend explains this in words. On phones cells are 56px tall and show only the number; past days disabled; keyboard operable; don't claim future dates unavailable until checked. |
| Slot selector | Group by morning/afternoon when useful; show actual server-returned slots, explicit selected state, provider/time zone visible. On conflict remove stale slot and return to selection. |
| Step indicator | Service → Date & time → Review; highlight current step with text and accessible label. Back preserves input; changing service/date invalidates stale slots. |
| Dialog/drawer | Labelled title, Escape, visible close, focus trap/return; cancellation confirms consequences. On phone use full-width panel if needed. |
| Table | Clear headers, 14px text, status label, explicit row actions, filters, loading/empty/error; no fake sorting/pagination. |
| Skeleton | Match final layout; show state without shifting controls; honour reduced motion. |
| Toast/alert | Success only after backend result. Critical errors inline with retry/recovery; announce updates accessibly. |
| AI slot card | Service, provider, local date/time, duration, select action; backed by server results only. |

Use Lucide icons (16–20px; consistent stroke) with accessible labels for icon-only controls. They come from `lucide-react`. Extend the existing `src/components/ui.tsx` and `Shell.tsx`; split them into smaller files only when useful.

## 5. Motion
Motion shows where things come from and what changed. It uses CSS only, with `IntersectionObserver` for scroll reveals; no animation library.

| Motion | Rule |
|---|---|
| Page entrance | `.rise`: 20px up and fade, 0.7s, 80ms between items. Landing hero only |
| Calendar entrance | Days fade in one after another, 14ms apart |
| Scroll reveal | `Reveal`: once per group, 0.6s. Content already on screen is never hidden |
| Card hover | Lift 4px with a raised shadow; rings around the icon widen slightly |
| Button | Colour 0.2s, arrow moves 4px, press scales to 0.97 |
| Mobile menu | Fades and slides 8px; a closed menu cannot be reached by keyboard |
| Loading | Spinner replaces the arrow or label, and "Loading" or "Please wait" is announced |
| Booking steps and confirmation | To be built with those screens on Day 5: short fade between steps, one check mark on success |

Animate `transform` and `opacity`; use `--ease` for movement. Nothing loops except loading indicators. With `prefers-reduced-motion`, entrances, reveals and lifts are off and loading becomes a slow fade. Without JavaScript all content is visible.

## 6. Quality gates
At 360, 768 and 1280px, check overflow, readable typography, menu, date/slot controls, tables and dialog. Test keyboard-only tab/enter/escape, visible focus, labelled inputs, reduced motion, screen-reader status announcements and contrast. Avoid arbitrary colours, heavy shadows, excessive gradients, decoration, filler badges, fake data and dead controls. Dark mode is out of scope.
