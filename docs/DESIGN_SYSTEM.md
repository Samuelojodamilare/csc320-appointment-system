# Design System — Vibrant Premium Lavender

## Approved direction
A premium, light, modern scheduling product for general-purpose services. Use rich purple, lavender and deep plum on white and near-white surfaces, with restrained peach, mint and periwinkle accents that carry meaning. Make it original, restrained, calm and professional; do not copy proprietary interfaces or fall back to generic blue-and-white dashboards.

### Brand
| Item | Value |
|---|---|
| Product name | Temora, written "temora." in lowercase only in the wordmark (`Wordmark.tsx`); the dot is `rich` |
| Tagline | Make time for what matters. |
| Academic title | Appointment Scheduling and Management System (ASMS) |
| Course | CSC 320 Software Laboratory — Group 10 |

These names live in `src/lib/brand.ts`; interface code reads them from there. The organisation name beside the wordmark is a setting an administrator controls. The database, cookies, environment variables, package and repository keep their existing names.

### Layout patterns
The owner's reference images guided these patterns. They show other companies' products, so they are kept out of the repository (`docs/design-references/` is ignored by Git) and are never to be reproduced.

| Pattern | In Temora |
|---|---|
| Very large, tight, centred heading | Hero heading in two tones: charcoal, then primary |
| Pill buttons, filled beside outlined | All `.btn` buttons |
| Coloured panels with the product running off the edge | `.panel` and `.step-panel`: tonal gradient, 28px radius, white product surface cut off at the bottom |
| Booking card beside a month calendar | `SchedulePreview.tsx`, fed by live availability |
| White page, wide margins, few borders | White sections 112px apart; one tinted section |
| Service card | Icon disc in a softly lit area, large title, quiet description |
| Calendar | Large bold dates, tinted open days, a legend in words, roomy time buttons |
| Phone layout | Compact cards and tighter vertical rhythm |

## Status
The foundation was built on Day 4 with the existing plain CSS architecture; Tailwind CSS is not used. The landing page (Checkpoint 1, Revision 2 with minor refinements) is approved. **It is the standard for every later page**: two-tone headings, Vibrant Premium Lavender palette, product-led panels, the tinted calendar, pill buttons and the motion rules below. New pages reuse its classes and components instead of inventing variants.

| Part | Where |
|---|---|
| Brand names and wordmark | `src/lib/brand.ts`, `src/components/Wordmark.tsx`, `src/app/icon.svg` |
| Tokens and shared classes | `src/app/globals.css` |
| Landing page layout | `src/app/landing.css`, `src/app/page.tsx` |
| Header, navigation, footer | `src/components/Shell.tsx`, `SiteMenu.tsx`, `AccountMenu.tsx`; Provider and Admin sidebar and drawer: `StaffNav.tsx`, `staff-nav.css` |
| Alert, badge, table, calendar tile | `src/components/ui.tsx` |
| Loading states for buttons and links | `src/components/SubmitButton.tsx`, `LinkLabel.tsx` |
| Booking steps, calendar, times and confirmation | `src/app/book/`, `BookingSteps.tsx`, `BookingCalendar.tsx`, `TimePicker.tsx`, `BookingConfirmed.tsx` |
| Dashboard parts shared by roles | `src/components/Tally.tsx`, `src/app/dashboard/dashboard.css` |
| Admin overview | `src/app/admin/page.tsx`, `AdminCharts.tsx`, `admin.css`, `src/lib/admin-dashboard.ts` |
| Client dashboard | `src/app/dashboard/ClientDashboard.tsx`, `dashboard.css`, `src/lib/client-dashboard.ts` |
| Provider dashboard | `src/app/dashboard/ProviderDashboard.tsx`, `provider.css`, `src/lib/provider-dashboard.ts` |
| Availability and Services pages | `src/app/provider/`, `provider-pages.css` |
| Shared pieces | `VisitRow.tsx` (appointment row), `OutcomeButton.tsx` and `ConfirmClosing.tsx` (confirmation dialogs), `ScrollRow.tsx` (row that scrolls sideways), `Pager.tsx`, `LiveRefresh.tsx`, all in `src/components/` |
| Profile | `src/app/profile/` |
| Loading and failure of one section | `src/components/SectionBoundary.tsx` |
| Interactive schedule preview | `src/components/SchedulePreview.tsx` |
| Service card and calendar styles, shared by landing and booking | `src/app/scheduling.css`, `src/components/ServiceCard.tsx`, `calendar.tsx` |
| Service icons and colours, chosen from the provider's own words | `src/lib/service-icons.ts`, `src/components/ServiceIcon.tsx` |
| Scroll reveal | `src/components/Reveal.tsx` |
| Inter (Latin, self-hosted, SIL Open Font License) | `src/app/fonts/` |

All pages use the new colours, type and shared components. Only the landing page has a new layout; the others follow at their checkpoints. The booking pages (Day 5) follow it. Their layout, colours and branding are approved. Provider and Admin share a sidebar; Client uses the top navigation.

## 1. Semantic colour tokens
Define CSS variables centrally in `src/app/globals.css`, replacing the existing values. Keep existing class names where practical so working pages are not broken. Components must use semantic tokens rather than arbitrary hex values.

| Token | Hex | Use |
|---|---|---|
| primary | #7546C9 | Primary actions, links, selected controls |
| primary-hover | #5F34AD | Hover/pressed actions, active navigation text |
| plum | #36204F | Headings and strong emphasis |
| rich | #A278E8 | Decoration, borders of tinted items. Never text or white text on it |
| accent | #E7DAFC | Selected backgrounds and subtle highlights |
| accent-hover | #D9C6F9 | Hover on accent; borders of accent areas |
| background | #F8F5FF | Application canvas |
| surface | #FFFFFF | Cards, dialogs, inputs |
| text | #2A1F38 | Main copy |
| muted | #66597A | Secondary copy |
| border | #E5DBF6 | Decorative dividers |
| control-border | #8872A8 | Input and interactive boundaries when needed |
| focus | #7546C9 | Visible keyboard focus ring |
| success-bg / success-text | #D5F4E4 / #12633F | Confirmed status |
| warning-bg / warning-text | #FFEACB / #7D4A08 | Warnings and no-show status |
| danger-bg / danger-text | #FFE2E6 / #AD2840 | Cancelled and error states |
| neutral-bg / neutral-text | #ECE2FC / #36204F | Completed status |

### Accents
Each accent has a tint (`-bg`), a middle tone that holds a white icon (`-mid`) and an ink that is readable on the tint and on white (`-ink`).

| Accent | bg | mid | ink | Meaning |
|---|---|---|---|---|
| Lavender | #E7DAFC | #8B5BE0 | #5F34AD | General, today, health services |
| Peach | #FFE4D6 | #D9652F | #9C4115 | Reminders, cancelled counts, fitness and hands-on services |
| Mint | #D5F4E8 | #179070 | #0D6650 | Done, confirmed, counselling and finance services |
| Periwinkle | #DFE5FF | #6072E4 | #3A4CB4 | Upcoming and schedule, advising, legal and computer services |

Add `hue-peach`, `hue-mint`, `hue-periwinkle` or `hue-lavender` to an element and use `--hue-bg`, `--hue-mid` and `--hue-ink` inside it. A service gets its icon and colour together from `service-icons.ts`, so it looks the same everywhere.

- Accents mark icons, service cards, dashboard counts and small highlights. Buttons, links, selected states and navigation stay purple. Counts with no such meaning stay white.
- Colour never carries meaning alone; a label or icon is always present.
- No more than one strong purple area per view section, and no solid dark plum panels. The booking summary is a white card with a purple header.

### Chart colours
Status keeps one colour and one order in every chart: Confirmed #179070, Completed `primary` #7546C9, Cancelled #C93A55, No-show #C78210. The set was checked for three kinds of colour blindness and has at least 3:1 contrast on white. Charts always print the counts and status names beside the colours, use 2px gaps between parts, and have a text description. Text in charts uses text colours, never the chart colour. Do not add trends, percentages or comparisons the database cannot support.

### Gradients
Tonal only (within one colour, or lavender into periwinkle), and always over a solid fallback colour: `--strong` for headers and strong panels, `--sheen` over `primary` for buttons and selected states.

### Measured contrast
| Pair | Ratio |
|---|---|
| White on primary; on the lightest part of a button; of a strong panel | 6.04; 4.92; 5.62 |
| Primary on background; on accent | 5.61; 4.55 |
| Muted on white; background; accent | 6.41; 5.95; 4.83 |
| Accent inks on their tints: peach, mint, periwinkle | 5.45; 5.91; 5.84 |
| White icon on accent middle tones (lowest, peach) | 3.59 (icons need 3) |
| Status text on its background (lowest, danger) | 5.48 |
| Control border on white; on background; on accent | 4.18; 3.88; 3.15 (controls need 3) |
| Rich on white | 3.29, so decoration only |

Primary buttons use white text; headings use plum or charcoal. Use accent for selected date/slot backgrounds with dark text and a clear border. Use non-colour cues (labels, checkmarks, icons) for state. Do not invent a pending status; the stored value `booked` is displayed as Confirmed. Check text contrast (WCAG AA: 4.5:1 normal, 3:1 large) and meaningful control/focus contrast (3:1); adjust tokens centrally if needed. Do not use pale lavender for readable text. On `accent`, prefer `plum`, `text` or `primary-hover`; `primary` (4.55:1) passes narrowly.

## 2. Type and spacing
Inter with system sans-serif fallback. Use 32/40px semibold page titles on desktop, 24/32px on mobile; 20/28px section titles; 16/24px card titles; 14–16px body; 12–14px metadata; 14px medium labels/buttons. Use tabular numerals for time and counts. The landing hero scales from 42px on phones to 84px on desktop, line height 1.02, letter spacing -0.05em; landing section headings scale from 30px to 48px. Two-tone headings use `text` and `primary`, on white or `background` only. Avoid all-caps paragraphs and excessive weight changes.

4px spacing scale: 4, 8, 12, 16, 24, 32, 40, 48, 64px; landing sections use 48px on phones, 80px on tablets and 112px on desktop. Standard page padding 32px desktop, 24px tablet, 16px mobile. Cards 16–24px padding, 12–16px radius (landing cards 24px, panels 28px); inputs 12px radius; buttons are pills; subtle 1px borders and optional low-opacity shadow. Dialogs up to 480px, forms up to 640px. Avoid nested cards and redundant headings.

## 3. Layout system
- Client and public content max width 1120px; public top navigation 80px tall with 16px links; signed-in navigation 72px with 15px links.
- Signed-in header from 1024px: logo and organisation left, links centred, account menu right. The links move slightly right of centre only when the organisation name would otherwise be cut off; the name is hidden below 1240px. Below 1024px the labelled menu lists the same actions, so the account menu is hidden.
- Provider and Admin sidebar: 248px, or 76px when folded to icons; white surface, Lucide icons, current item tinted lavender with a `rich` outline and `primary-hover` text. The 44px fold control is beside the logo, or below it when folded. Folded items show their name on hover and focus. Staff page layouts respond to the room beside the sidebar (`@container page`), not to the window. Client uses the top navigation.
- Below 1024px the navigation becomes a labelled menu (a drawer for Provider and Admin); below 768px booking grid and dashboard sections stack. Desktop booking: selection column plus 320px summary; on mobile summary follows inputs.
- Service grid: three columns desktop, two tablet, one mobile. Admin metrics: four, two, then one or two according to readable width. Tables may scroll within a labelled region or become cards. No page-level horizontal overflow at 360px.
- Use images selectively for landing/service discovery only if useful. Prefer original or licensed realistic professional-service imagery; never add fabricated endorsements or decorative photos to admin screens.

## 4. Component contract
| Component | Appearance and behaviour |
|---|---|
| Button | Primary filled, secondary outlined, ghost, destructive; 44px tall, 54px for the main action, at least 44px touch targets where practical; hover/pressed/focus/disabled/loading. Loading preserves width and disables duplicate submit. |
| Field | Visible label, required indicator where needed, 44px control, helper/error linked to input; preserve typed values on recoverable failure. |
| Card | White surface, light border; use heading, essentials and one main action; no fake links. |
| Service card | Icon disc in an area of the service's colour (a side strip on phones), 20px name, provider, duration and place, next free time in 16px; the whole card is one link. |
| Badge | Confirmed green, Completed neutral/plum, Cancelled red, No show amber; always text. |
| Calendar | 18px semibold dates and 14px counts. Open days are tinted with the number of free times; the selected day is solid primary with white text; closed days are plain and muted; today is underlined. A legend explains this in words. On phones cells are 56px tall and show only the number; past days disabled; keyboard operable; don't claim future dates unavailable until checked. |
| Slot selector | Group by morning/afternoon when useful; show actual server-returned slots, explicit selected state, provider/time zone visible. On conflict remove stale slot and return to selection. |
| Step indicator | Service → Date and time → Review; finished steps show a check and link back; highlight current step with text and accessible label. Back preserves input; changing service/date invalidates stale slots. |
| Dashboard count | Tinted card in its accent colour, 56px icon, 36px number, label; the whole card opens the matching list. Real counts only |
| Next appointment | The page's one strong purple panel: 104px date tile, service, time, provider, place, how soon, two actions. Reschedule shows only while the rules allow it |
| Appointment row | Date tile and icon in the service's colour, provider, time, status, actions. On phones it becomes a stacked card, never a scrolling table |
| Day schedule | Rows in time order: time, service, client, status, View. One purple row marks the appointment in progress, or else the next one. A dashed line marks the present time. Cancelled ones stay, struck through |
| Day card | Weekday, date, bookings and hours. Lavender when booked, peach on a day off, dashed when closed, solid purple when chosen. On small screens the row scrolls, with faded edges, arrow buttons and a hint |
| Outcome dialog | Names client, service, time and reference and says the choice is final. Focus starts on Go back; Escape and a click outside close it |
| Closing warning | Same dialog style. Says how many confirmed appointments are affected and that they stay booked, lists up to five and counts the rest. Focus starts on Go back |
| Pages of a list | "Showing 21 to 40 of 230", Previous, the page number, Next |
| Notification | 40px icon by kind (booked and completed mint, rescheduled periwinkle, reminder and cancelled peach), two lines, time. Unread: tint, bolder title, dot and spoken "unread" |
| Section states | Empty: icon, one sentence, one action. Loading: tinted blocks the size of the content. Error: message and Try again inside the section |
| Account menu | One component for all roles. 38px avatar with initials (titles left out), name, chevron; a red dot means unread. Panel 288px, 20px radius, raised shadow: identity, then 44px items; Log out last, after a divider, in `danger-text`. Uses the menu button pattern: arrows, Home, End, Escape; focus returns to the button. |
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
| Account menu | Fades and slides 6px, scale 0.98 to 1, 0.2s, both ways; the chevron turns. A closed menu cannot be reached by keyboard |
| Mobile menu | Fades and slides 8px; a closed menu cannot be reached by keyboard |
| Loading | Spinner replaces the arrow or label, and "Loading" or "Please wait" is announced |
| Booking steps | Each step rises in over 0.45s and the progress line fills; the new title takes keyboard focus |
| Charts | The ring draws in once over 0.8s and bars grow from the left over 0.7s |
| Dashboard entrance | Sections rise in once over 0.45s, 50ms apart; count cards lift 3px on hover |
| Booking choices | Times fade in for a new day; the summary value pops when it changes |
| Booking confirmation | One check mark draws itself, once |

Animate `transform` and `opacity`; use `--ease` for movement. Nothing loops except loading indicators. With `prefers-reduced-motion`, entrances, reveals and lifts are off and loading becomes a slow fade. Without JavaScript all content is visible.

## 6. Quality gates
At 360, 768 and 1280px, check overflow, readable typography, menu, date/slot controls, tables and dialog. Test keyboard-only tab/enter/escape, visible focus, labelled inputs, reduced motion, screen-reader status announcements and contrast. Avoid arbitrary colours, heavy shadows, excessive gradients, decoration, filler badges, fake data and dead controls. Dark mode is out of scope.
