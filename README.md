## Go DNS Resolver Backend

This project includes a small Go backend that resolves hostnames to IPs.

- Endpoint: `GET /resolve?host=<domain>` returns JSON `{ host, ipv4[], ipv6[], count, duration_ms, error? }`

### Run the backend

Requirements: Go 1.22+

```bash
# from repo root
cd backend
go test ./...   # optional: run unit tests
go run .        # starts on http://localhost:8080
```

### Use from Next.js

The app proxies via `/api/resolve`. When developing locally, start the Go server, then run Next.js normally:

```bash
npm run dev
```

If your Go backend is not on `http://localhost:8080`, set `BACKEND_URL` for Next.js:

```bash
BACKEND_URL=http://localhost:8081 npm run dev
```

Open the homepage and use the "Resolve domain to IP" form.
