# Hotel Offer Orchestrator

Node.js (TypeScript) service that aggregates mocked hotel offers from two suppliers using **Temporal** for orchestration, deduplicates by hotel name (cheapest price wins), persists merged results in **Redis**, and supports **price filtering via Redis sorted sets**.

## Stack

- Express, Zod, Pino
- Temporal (workflow + worker)
- Redis (ioredis)
- Docker / Docker Compose

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/hotels?city=delhi` | Runs Temporal workflow: suppliers A & B in parallel → merge → JSON response; writes merged list to Redis |
| GET | `/api/hotels?city=delhi&minPrice=4000&maxPrice=6000` | Same merge + Redis write, then **`ZRANGEBYSCORE`** on the Redis sorted set |
| GET | `/supplierA/hotels?city=delhi` | Mock supplier A |
| GET | `/supplierB/hotels?city=delhi` | Mock supplier B |
| GET | `/health` | Redis, Temporal, and both supplier HTTP checks |

### Response shape

```json
[
  {
    "name": "Holtin",
    "price": 5340,
    "supplier": "Supplier B",
    "commissionPct": 20
  }
]
```

### Simulate supplier outage

Set `FAIL_SUPPLIER_A=1` or `FAIL_SUPPLIER_B=1` on the **api** service (see `docker-compose.yml`). The mock route returns HTTP 503; workflows fail after retries; `/health` reports degraded.

## Local development

Prerequisites: Node 20+, **Docker Desktop** (for Temporal + Postgres + Redis), or run those services yourself on `7233` / `6380`.

**Without Temporal + Redis running, `/api/hotels` will fail** (the worker also exits if `127.0.0.1:7233` refuses connections).

```bash
cp .env.example .env
npm install

# 1) Start Postgres + Temporal + Redis (wait ~30–60s on first run)
npm run infra

# 2) API + worker (two terminals)
npm run dev:api
npm run dev:worker
```

Equivalent Docker command:

```bash
docker compose up -d postgresql temporal redis
```

Wait until Temporal is ready (first start can take a minute), then run the API and worker.

## Docker Compose (full stack)

```bash
docker compose up --build
```

- API: `http://localhost:3000`
- Temporal gRPC: `localhost:7233`
- Redis: `localhost:6380` (mapped to container `6379`)

On first boot, allow **30–60 seconds** for Temporal and Postgres to finish schema setup before hitting `/api/hotels`.

Requires **Docker Desktop** (or compatible engine) running locally.

### Troubleshooting

- **`Connection refused` / `Failed to connect before the deadline` on `127.0.0.1:7233`:** Run `docker compose ps`. If `temporal` is **Exited**, check `docker compose logs temporal` — the compose file must use **`DB=postgres12`** for `temporalio/auto-setup` (not `postgresql`), and must not point `DYNAMIC_CONFIG_FILE_PATH` at a missing file.
- **`502` / `Hotel orchestration failed` right after `docker compose up`:** Temporal is still starting; wait and retry, or check worker logs (`docker compose logs worker`).
- **Connection errors to `7233`:** Confirm the `temporal` container is **running** (not exited) and port `7233` is published.
- **Redis keys appear empty in container while API returns 200:** your app may be writing to a different local Redis. Use `REDIS_URL=redis://127.0.0.1:6380` and run `docker compose up -d redis` to force the app to target the compose Redis container.

## Postman

Import `postman/Hotel-Offer-Orchestrator.postman_collection.json`.

## Environment

See `.env.example` for variables (`TEMPORAL_ADDRESS`, `REDIS_URL`, `APP_BASE_URL`, etc.). In Docker, `APP_BASE_URL` must be reachable from the **worker** (default `http://api:3000`).

## Project layout

- `src/domain` — pure merge logic (workflow-safe)
- `src/temporal/workflows` — Temporal workflow definitions
- `src/temporal/activities.ts` — Supplier HTTP calls + structured logging
- `src/services/redisStore.ts` — Cache + Redis range queries
- `src/routes` — Express routers

## License

MIT
