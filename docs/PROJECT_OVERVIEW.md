# Project Overview

## 1. Project title
Temora — Appointment Scheduling and Management System (ASMS), with a planned AI-assisted booking enhancement.

This is a group project: CSC 320 Software Laboratory — Group 10, with a two-week development timeframe.

## 2. Problem statement
Appointment booking handled through phone calls, paper diaries or informal messages can create delays, missed appointments, conflicting bookings and poor visibility of provider availability. Clients may find it difficult to identify a suitable service or time, while staff spend time coordinating schedules manually.

## 3. Solution
A responsive web application in which:
- **Clients** browse services, see available times, and book, reschedule or cancel appointments.
- **Providers** manage their own services, weekly working hours, days off and appointments.
- **Admins** manage users, booking rules, all appointments, usage reports, reminders and the email outbox.

A planned AI assistant will accept natural-language requests and recommend slots using only availability returned by the application.

## 4. Aim
To deliver a secure, easy-to-use appointment scheduling application that reduces manual scheduling effort and prevents conflicting bookings.

## 5. Objectives and status

| Objective | Status |
|---|---|
| Authentication for Client, Provider and Admin | Implemented; security improvements planned |
| Provider-managed services | Partial: add, hide and show; editing planned |
| Provider-managed weekly hours and days off | Implemented |
| Slot search and booking | Implemented |
| Double-booking prevention for provider and client | Implemented |
| Cancel and reschedule within a cutoff | Implemented |
| Appointment history log | Implemented |
| In-app notifications and reminders | Implemented; unattended reminders need an external schedule |
| Email | Partial: recorded in the outbox, not delivered |
| Admin users, settings, reports and appointment list | Implemented; improvements planned |
| Automated tests in the repository | Implemented; extended as features change |
| Vibrant Premium Lavender interface | Tokens applied everywhere; landing and booking redesigned; other pages planned |
| AI booking assistant | Not implemented; planned enhancement |

## 6. Boundaries
Excluded: online payments, insurance claims, multi-branch operations, video calls, native mobile apps, SMS/WhatsApp delivery, subscription billing, workforce optimisation and external calendar synchronisation.

## 7. Success criteria
- A client can complete a booking without staff intervention.
- An unavailable or taken slot cannot be booked, including under simultaneous requests.
- Providers control their own services and availability.
- Status, role and ownership rules are enforced on the server.
- AI recommendations, when implemented, use only real slots and require explicit confirmation.
- Core flows pass the cases in [TESTING_STRATEGY.md](TESTING_STRATEGY.md).
- The application can be demonstrated reliably.

## 8. Assumptions
- One organisation and one configured time zone (default `Africa/Lagos`).
- Each service belongs to one provider and has a fixed duration.
- Providers have recurring weekly hours and whole-day exceptions.
