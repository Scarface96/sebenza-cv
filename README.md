<img src="docs/app-icon.png" alt="Sebenza CV app icon" width="96">

# Sebenza CV

An AI-assisted CV and job application service for South African job seekers.

**Live app:** https://sebenzacv.floot.app

Clients order a CV, cover letter or Z83 government application form, pay a deposit by EFT, send their details and follow the order online. The owner runs the whole job from an admin dashboard: AI models write first drafts, a person checks and edits them, and the client approves them or asks for changes.

## What it does

**For clients**

- **Landing page** with five packages, prices, answers to common questions, and approved reviews.
- **Order form** that works out the total and the 50% deposit on the server, including add-ons and referral discounts, and gives each order a reference such as `SCV-7K4P2`.
- **Details form** for education, work history and references, with uploads of PDF, Word or photo files up to 10 MB each.
- **Order tracking** with the order number and cellphone number together. Clients can read their drafts here, approve them, ask for changes and answer the Z83 questions that only they can answer.
- **Privacy notice** written for POPIA, South Africa's data protection law.

**For the owner** (sign-in required)

- **Orders:** search and filter, update the status, record payments, keep notes and see income figures.
- **AI Studio:** write a document with Claude, ChatGPT or Gemini, or compare drafts side by side, then edit it or tell the AI what to change.
- **Exports:** Word and PDF, plus the official Z83 form filled in as a PDF.
- **Reviews and before-and-after examples** that show on the site only once they are approved.
- **Erase client data** for one order at a time.

## How it is built

| Part | Built with |
| --- | --- |
| Front end | React 19, TypeScript, React Router, TanStack Query, CSS Modules |
| Interface parts | Radix UI, Lucide icons |
| Back end | TypeScript endpoints, checked with Zod |
| Database | Postgres through Kysely |
| Sign-in | Email and password: bcrypt hashes, a signed HttpOnly cookie, a lockout after repeated failures |
| Documents | `docx` for Word, `pdf-lib` for PDF and the Z83 |
| Platform | [Floot](https://floot.com): hosting, file storage, email and AI access |

```
pages/        One file per screen, with its stylesheet and layout
components/   Interface parts (*.example.tsx files are demos)
endpoints/    The API: each route has a handler and a .schema.ts with its input and output types
helpers/      Shared logic: pricing, AI prompts, Z83 data, document export, sessions
database/     The table structure as SQL, with no rows
static/       Manifest, robots.txt and sitemap, plus app and platform settings in __dev/
base.css      Colours, type and spacing
```

Good places to start reading:

- [`helpers/pricing.tsx`](helpers/pricing.tsx) is the one place that sets packages and prices. The server always works out the total again itself.
- [`helpers/aiWriter.tsx`](helpers/aiWriter.tsx) holds the prompts and the rule that the AI may only use facts the client gave. It marks gaps as `[ASK CLIENT]` instead of filling them in.
- [`helpers/z83.tsx`](helpers/z83.tsx) describes the Z83 form and which questions the client must answer personally.
- [`helpers/documentExport.tsx`](helpers/documentExport.tsx) makes the Word and PDF files.

## Running it

This is a Floot project, so it does not start with `npm install` and `npm start`. Floot supplies the router, the build and the server. `package.json` is here to list the packages and versions the app uses.

To run it somewhere else, these parts need replacing:

| Floot part | Used for | Where |
| --- | --- | --- |
| `@floot/ai` | Calls to Claude, ChatGPT and Gemini, billed as Floot credits | `helpers/aiWriter.tsx` |
| `@floot/storage` | Client uploads and finished documents | `endpoints/intake/`, `endpoints/admin/`, `helpers/` |
| `@floot/email` | Emails to the owner and password reset codes | `helpers/notifyOwner.tsx`, `endpoints/auth/` |
| `@floot/examples` | Component demos only | `components/*.example.tsx` |
| Page and API routing | Turns files into pages and `/_api/...` routes | `pages/`, `endpoints/` |
| `x-floot-client-ip` header | Limit on orders from one connection | `endpoints/orders/create_POST.ts` |

It also needs a Postgres database, which [`database/schema.sql`](database/schema.sql) sets up, and the two settings in [`.env.example`](.env.example).

## What is not in this repository

- Client orders, uploads, reviews and accounts. They live in the app's database and storage.
- Bank details and contact details. The owner enters them on the admin page and they are kept in the database.
- Keys and passwords.
- Two values in the code are placeholders: the WhatsApp number in the social media artwork (`components/SocialArt.tsx`) and the Floot database id (`helpers/_publicConfigs.tsx`).
