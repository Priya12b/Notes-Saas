# Multi-Tenant SaaS Notes Application

This repository contains a full-stack SaaS Notes application built with **Next.js (API routes + frontend)**, **MongoDB** and **Mongoose**.  
It implements **multi-tenancy**, **role-based access control** and **subscription feature gating** as required in the assignment.

---

## 1. Multi-Tenancy

### Approach  
We use a **shared-schema, single database** approach. All tenants (companies) share the same MongoDB database and the same Mongoose models, but every document has a **`tenant` (slug)** field:

- `Tenant` model: stores metadata for each tenant (slug, name, plan).
- `User` model: includes `tenant` to link each user to exactly one tenant.
- `Note` model: includes `tenant` to link each note to exactly one tenant.

Example `Note` document:

```json
{
  "_id": "650ad1…",
  "title": "Meeting notes",
  "content": "…",
  "tenant": "acme",
  "authorEmail": "admin@acme.test",
  "authorId": "64f…",
  "createdAt": "2025-09-14T10:00:00Z"
}


Why this approach

Simplicity: only one database connection and one set of models to maintain.

Resource efficiency: no need to provision separate schemas/databases for each tenant during tests.

Meets assignment: still enforces isolation at the application layer.

How we ensure data isolation

All API handlers run behind an authentication middleware (requireAuth / requireRole).

The middleware decodes the JWT, loads the user and tenant from the database and attaches them to req.ctx.

Every CRUD operation explicitly filters by tenant:

await Note.find({ tenant: req.ctx.tenant.slug });


This guarantees that:

Users can never access notes of another tenant.

Admin actions like upgrade apply only to the tenant matching the user’s tenant.

Automated tests can verify this by logging in as different tenant users and ensuring they see only their own data.

2. Authentication & Authorization

JWT-based login implemented in /pages/api/auth/login.js.

Roles:

Admin: can invite users (future feature) and upgrade subscription.

Member: can create, view, edit and delete notes, but cannot upgrade or invite.

Mandatory test accounts (password: password):

Email	Role	Tenant
admin@acme.test
	Admin	Acme
user@acme.test
	Member	Acme
admin@globex.test
	Admin	Globex
user@globex.test
	Member	Globex
3. Subscription Feature Gating

Each tenant has a plan field in the Tenant model:

plan: { type: String, enum: ['free','pro'], default: 'free' }


Free plan: tenant limited to maximum 3 notes (enforced in pages/api/notes/index.js before creating a note).

Pro plan: unlimited notes.

Upgrade endpoint:

POST /api/tenants/:slug/upgrade


Accessible only by an Admin belonging to that tenant.

Sets plan to "pro" in the database.

The limit is lifted immediately for all users of that tenant.

4. Notes API (CRUD)

All endpoints require authentication. All responses are tenant-scoped:

Method	Endpoint	Description
POST	/api/notes	Create a note (checks plan limit)
GET	/api/notes	List notes for the current tenant
GET	/api/notes/:id	Retrieve a specific note (isolated)
PUT	/api/notes/:id	Update a note
DELETE	/api/notes/:id	Delete a note
5. Deployment

Backend + frontend hosted on Vercel.

CORS enabled via utils/cors.js so automated scripts and dashboards can access the API.

Health endpoint:

GET /api/health → { "status": "ok" }

6. Frontend

Minimal React/Next frontend with:

Login page using the predefined accounts.

Notes page for listing/creating/deleting notes.

UpgradeCard component shows current plan and “Upgrade to Pro” button when on Free plan.

Plan status is fetched from the API so that browser changes do not reset it.

7. Running Locally
# 1. Clone
git clone <repo-url>
cd project

# 2. Install
npm install

# 3. Environment variables
cp .env.example .env   # and set MONGODB_URI, JWT_SECRET, etc.

# 4. Seed test data
npm run seed   # calls /api/seed.js to insert tenants and test users

# 5. Start dev server
npm run dev


Then visit http://localhost:3000
 and log in using one of the test accounts.

8. Security Notes

All sensitive operations are wrapped with requireRole('Admin').

All CRUD endpoints always filter by tenant.

JWT tokens are signed with JWT_SECRET from .env.

9. Folder Structure
lib/
  db.js           # MongoDB connection
  auth.js         # JWT auth + role helpers
models/
  Tenant.js
  User.js
  Note.js
pages/api/
  auth/login.js
  tenants/[slug]/upgrade.js
  notes/index.js
  notes/[id].js
  health.js
utils/
  cors.js
  response.js
  validation.js
pages/
  index.js        # Login page
  notes.js        # Notes UI
components/
  UpgradeCard.js
README.md         # This file

10. License

MIT (for assignment/demo use)