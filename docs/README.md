# Jairo — Product & Engineering Documentation (MVP)

This folder contains the complete, build-ready documentation set for the Jairo MVP — a community-driven web app for discovering food experiences in Tehran (restaurants, cafés, fast food, juice/ice-cream shops). The goal of these documents is to let the **Design, Frontend, Backend, Database, Admin Panel, and Product** teams start work directly from them.

> **Starting point for everyone:** Read [`00-shared-conventions.md`](./00-shared-conventions.md) first. It is the canonical Single Source of Truth; every entity name, enum, status, the reputation formula, badge conditions, and the tech-stack decisions are defined there, and all other documents are consistent with it. In case of conflict, this file wins.

---

## Document index

| # | Document | Primary audience | Contents |
|---|---|---|---|
| 00 | [Shared Conventions](./00-shared-conventions.md) | **Everyone** | Canonical reference: names, enums, business rules, reputation formula, stack, tone |
| 01 | [Product Strategy & PRD](./01-product-strategy-prd.md) | Product, Leadership | Vision, personas, scope, user stories, FR/NFR, success metrics, North Star |
| 02 | [User Flows & UX](./02-user-flows-ux.md) | Product, Design, Frontend | Roles/permissions matrix, login-gating, end-to-end flows, state machines |
| 03 | [Wireframes](./03-wireframes.md) | Design, Frontend | Full text wireframes for 22 pages (user + admin) with empty/error/mobile |
| 04 | [Design System](./04-design-system.md) | Design, Frontend | Personality, Persian typography, color palette, component library, RTL, a11y |
| 05 | [Database Schema & ERD](./05-database-schema-erd.md) | Backend, Database | ERD, 25+ tables with type/PK/FK/index/constraint, PostGIS, soft delete, migration |
| 06 | [Backend Architecture](./06-backend-architecture.md) | Backend | NestJS, REST, Auth/OTP, RBAC, moderation, reputation, jobs, full endpoint list |
| 07 | [Frontend Architecture](./07-frontend-architecture.md) | Frontend | Next.js, routing, state, map, SEO, performance, UI states |
| 08 | [Admin Panel](./08-admin-panel.md) | Admin, Frontend, Product | 12 management modules, moderation queues, RBAC, audit, reputation management |
| 09 | [Analytics & Tracking](./09-analytics-tracking.md) | Product, Data, Frontend | Event dictionary, user properties, funnels, dashboards (PostHog) |
| 10 | [Security, Privacy & Moderation](./10-security-privacy-moderation.md) | Backend, Product, Legal | PII, OTP security, RBAC, anti-spam, audit, threat model, go-live checklist |
| 11 | [Roadmap & Release Plan](./11-roadmap-release-plan.md) | Leadership, Product | 3 phases, MVP milestones, seeding, launch checklist, metrics gates |
| 12 | [Open Questions & Decisions Needed](./12-open-questions-decisions.md) | Leadership, Product | Decision Log (decisions awaiting sign-off) + prioritized open questions |

---

## Reading path by role

- **Product / Leadership:** 00 → 01 → 12 → 11 → 02
- **Designer:** 00 → 04 → 03 → 02
- **Backend / Database:** 00 → 05 → 06 → 10 → 08
- **Frontend:** 00 → 07 → 03 → 04 → 02 → 06 (for the API contract)
- **Admin Panel owner:** 00 → 08 → 06 → 10

---

## Status

- Scope: Tehran only. In the MVP the chatbot is **Coming Soon** only (prompt capture).
- Version: `v1.0 (MVP)` — these documents are a "build-ready first draft"; items requiring a decision are collected in [`12-open-questions-decisions.md`](./12-open-questions-decisions.md) and **must be confirmed before development starts**.
- Language note: documentation is in English; the product UI itself remains Persian/RTL. Persian UI strings appear in examples with an English gloss in parentheses.
