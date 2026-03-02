# Energy Monitoring Platform

A simplified energy monitoring backend and dashboard for enterprise customers. Organizations have users and energy meters. Meters send index (reading) data; the system computes consumption from successive readings.

## Tech Stack

- **Backend**: Express + routing-controllers + Prisma + PostgreSQL + TypeScript
- **Frontend**: TanStack React Start + shadcn/ui + Tailwind CSS
- **Validation**: Zod schemas on all endpoints
- **Auth**: JWT-based with role-based access (ADMIN / USER)
- **Infra**: Docker Compose (Postgres + Backend + Frontend)

## Quick Start

### With Docker (recommended)

```bash
chmod +x run.sh
./run.sh
```

This starts Postgres, the backend (with auto-migration & seed), and the frontend.

- **Frontend**: http://localhost:3000
- **Default admin**: `admin@example.com` / `admin123`

### Local Development

```bash
# Backend
cd backend
cp .env.example .env  # set DATABASE_URL
npm install
npx prisma migrate deploy
npm run prisma:seed
npm run dev

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

## API Documentation

All endpoints return JSON. Auth endpoints require `Authorization: Bearer <token>` header.

### Authentication

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/login` | — | Login, returns JWT token |

**Body**: `{ "email": "string", "password": "string" }`

### Organizations (Admin only)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/organizations` | Create organization |
| DELETE | `/organizations/:id` | Delete organization |

**Body (POST)**: `{ "name": "string" }`

### Users (Admin only)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/users` | Create user |
| DELETE | `/users/:id` | Delete user |

**Body (POST)**: `{ "email": "string", "password": "string", "role": "ADMIN|USER", "organizationId?": "uuid" }`

### Meters (Admin only)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/meters` | Create meter |
| DELETE | `/meters/:id` | Delete meter |

**Body (POST)**: `{ "name": "string", "organizationId": "uuid" }`

### Meter Readings (Authenticated)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/meter-readings` | Submit a meter reading |

**Body**: `{ "meterId": "uuid", "timestamp": "ISO 8601", "index_kwh": number }`

- Computes consumption from the difference between current and previous index
- Rejects readings where `index_kwh` < previous reading
- Rate-limited: 100 requests/minute

### Report (Authenticated)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/report?meterIds=id1,id2` | Consumption per meter/org (last 24h) |

- Users see only their organization's data
- Admins see all organizations
- Filter by meter IDs via query param

### Meter Assignments — Bonus (Admin only)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/meter-assignments` | Assign meter to user |
| DELETE | `/meter-assignments/:meterId/:userId` | Remove assignment |

**Body (POST)**: `{ "meterId": "uuid", "userId": "uuid" }`

When a user has meter assignments, they can only see/interact with those specific meters.

## Error Handling

All errors return structured responses:

```json
{
  "error": "Human-readable message",
  "code": "ERROR_CODE"
}
```

Error codes are defined in `backend/src/errors.ts`.

## Bonus Features Implemented

- **Rate limiting** on `/meter-readings` (100 req/min)
- **Meter-level access control**: Admins can assign specific meters to users via `/meter-assignments`
- **Unit tests**: `cd backend && npm test`

## Assumptions & Trade-offs

- UUIDs used for all primary keys
- Passwords hashed with bcrypt (10 rounds)
- JWT tokens expire after 24 hours
- Cascade deletes: deleting an org removes its users, meters, and readings
- The frontend is a simple SPA dashboard — no fancy design, focused on structure and clarity
- `vite preview` is used to serve the frontend in Docker (suitable for demo; use a proper server in production)

## Project Structure

```
├── backend/
│   ├── src/
│   │   ├── controllers/     # REST endpoints
│   │   ├── middlewares/      # Auth checkers
│   │   ├── types/            # TypeScript interfaces
│   │   ├── __tests__/        # Unit tests
│   │   ├── errors.ts         # Error codes & AppException
│   │   ├── schemas.ts        # Zod validation schemas
│   │   ├── prisma.ts         # Prisma client singleton
│   │   └── index.ts          # Express bootstrap
│   ├── prisma/
│   │   ├── schema.prisma     # Data model
│   │   ├── migrations/       # SQL migrations
│   │   └── seed.ts           # Default admin seed
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── routes/           # TanStack file-based routes
│   │   ├── components/ui/    # shadcn components
│   │   └── utils/            # API client & auth helpers
│   └── Dockerfile
├── docker-compose.yml
├── run.sh
└── README.md
```
