# Miraj Gajera Portfolio

Personal portfolio built with Next.js, TypeScript, Tailwind CSS, and Framer Motion.

## Features

- Portfolio home, about, logs, and project pages
- Admin login for managing project records
- Project CRUD API routes
- Local JSON-backed project storage in `data/projects.json`
- Uploaded project images stored in `public/uploads/projects`

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- Framer Motion
- Lucide React

## Getting Started

Install dependencies:

```bash
npm install
```

Create a local environment file:

```bash
cp .env.example .env.local
```

Set secure values in `.env.local`, then run the development server:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Scripts

```bash
npm run dev
npm run lint
npm run build
npm run start
```

## Required Environment Variables

`ADMIN_PASSWORD` is the password used to access admin project management routes. Changing it invalidates all existing admin sessions when the server restarts with the new value.

`ADMIN_SESSION_SECRET` is used to derive the admin session signing key. It must be at least 32 characters in production. Changing it invalidates all existing admin sessions when the server restarts with the new value.

Admin sessions expire after 24 hours. Logout adds the current session to `data/revoked-sessions.json`, so that file must be on persistent, writable storage shared by every app instance. On read-only or serverless filesystems, use shared storage such as Redis or a database for revocations; otherwise a copied token remains valid until its 24-hour expiry or until the password/secret is rotated.

Never commit `.env.local`, `data/revoked-sessions.json`, or real credential values.

## Project Storage and Concurrency

The repository currently targets a single persistent `next start` process on a VPS or persistent container. There is no Vercel/serverless, database, object-storage, or multi-instance configuration in this repository. Runtime writes therefore require a persistent writable volume; a serverless function filesystem is not supported.

Project records live in `data/projects.json` by default. The last known good copy is kept in `data/projects.json.backup`. Uploaded images live in `public/uploads/projects` by default. Configure alternate persistent locations with:

- `DATA_DIR`: directory containing `projects.json` and `projects.json.backup`.
- `UPLOAD_DIR`: directory containing uploaded project images.

Relative values are resolved from the application working directory. The defaults preserve the existing layout and existing project/image URLs. The application creates both directories at startup and checks read, write, and execute permissions, including a temporary write probe. A failed check prevents storage initialization rather than silently losing writes.

Writes go to a uniquely named temporary file in `DATA_DIR`, are flushed with `fsync`, and are then atomically renamed over `DATA_DIR/projects.json`. A failed write removes its temporary file and leaves the previous JSON untouched. Stale `projects.json.*.tmp` files left by a crash are removed when the storage layer initializes.

Reads and mutations are serialized through one in-process queue, so a complete read-modify-write cannot interleave with another operation in that process. If the primary JSON is invalid, the app validates and restores the backup atomically. If both files are invalid, storage operations fail closed with a clear error instead of silently replacing the data; restore the file from an external backup before restarting.

This queue is **not** a distributed lock. It only coordinates one Node.js process. The current deployment is a single `next start` process using local disk. Do not run multiple app instances, containers, or serverless functions against the same JSON file: they can overwrite each other's records. For a multi-instance or serverless deployment, replace this store with a transactional database (for example PostgreSQL with transactions or optimistic concurrency) and move uploads to shared object storage.

The authenticated `GET /api/admin/storage` endpoint reports whether the configured data and upload directories are currently writable. It returns `200` when healthy and `503` otherwise; the response is never cached. Use it from a deployment health check only after providing the admin session cookie.

### Persistent volume migration

The default paths are already compatible with the checked-in project data. To move them to a mounted volume without deleting the originals:

1. Stop the application or put the admin in maintenance mode.
2. Create the target directories and copy the existing contents, preserving file names and permissions:

   ```bash
   mkdir -p /var/lib/miraj-portfolio/data /var/lib/miraj-portfolio/uploads/projects
   cp -a data/. /var/lib/miraj-portfolio/data/
   cp -a public/uploads/projects/. /var/lib/miraj-portfolio/uploads/projects/
   ```

3. Set `DATA_DIR=/var/lib/miraj-portfolio/data` and `UPLOAD_DIR=/var/lib/miraj-portfolio/uploads/projects` in the process environment, then restart.
4. Verify `/api/admin/storage` and public project pages before removing the original directories.

Rollback is non-destructive: stop the process, remove the two new environment variables, and restart with the original `data/` and `public/uploads/projects/` directories. Keep both copies until the new location has been verified and backed up.

Back up the entire configured data directory and upload directory together. The JSON backup protects the previous record set during the next write, but it does not replace an external volume backup and it does not restore deleted image files by itself.

## Project Image Uploads

Each project can have at most **8 images**, and each new image can be at most **5 MB**. The whole multipart request is capped at `8 × 5 MB + 1 MB` before it is parsed.

New uploads must be actual **JPEG, PNG, or WebP** images. The declared `Content-Type`, filename, and extension are not trusted: Sharp decodes the bytes, rejects unsupported or malformed content, and re-encodes the image. Re-encoding strips EXIF and other metadata. Stored files use random UUID filenames with the extension of the detected format, so client filenames cannot cause path traversal.

Project text fields are validated before any image is written. If a later image or project write fails, files saved for that request are removed. Existing GIF image URLs continue to be served, but GIF uploads are rejected.

On update, new files are appended to the existing gallery by default, preserving the original admin behavior. To replace or remove images, send an `existingImages` form field containing a JSON array of the current image URLs to keep. Only URLs already attached to that project are accepted. New files are added to that retained set.

After a project update or delete succeeds, images that are no longer referenced are deleted from `public/uploads/projects`. A file is never deleted while any other project still references it. Placeholder, external, and malformed URLs are never removed.

## Admin Login Rate Limiting

The login endpoint allows five failed or rejected attempts per client IP in a rolling 15-minute window. The sixth request returns `429 Too Many Requests` with a `Retry-After` header, and every incorrect password waits 400 ms before responding. While an IP is limited, requests are rejected before password verification, so even a correct password receives `429` until a slot frees up. Failed, rejected, rate-limited, and successful attempts are logged as JSON lines with a timestamp, event, and resolved client IP. Passwords, cookies, session tokens, and secrets are never logged.

Request bodies are capped at 8 KB before parsing. Only `application/x-www-form-urlencoded` and `multipart/form-data` are accepted.

### Single-process scope

The built-in limiter lives in process memory. It coordinates concurrent requests handled by one persistent Node.js process (`next start`), which matches the current local JSON deployment. It is **not** shared between multiple processes, containers, or serverless invocations, and its state resets when the server restarts. Do not treat it as production-safe for those architectures.

For serverless or multi-instance hosting, use a shared store so every instance sees the same counters. That requires adding a Redis/Upstash client, for example with `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, and replacing the in-memory store in `lib/rate-limit.ts` with atomic Redis commands. This repository does not currently include that client or infrastructure.

### Trusted proxy configuration

Forwarding headers are ignored by default. Without trusted proxy configuration, every request shares one `unknown` bucket, so header spoofing cannot bypass the limit, but the limit is shared across all clients.

When the app runs behind a reverse proxy or CDN, set:

- `TRUST_PROXY_HEADERS=true` only if the proxy overwrites the client-IP headers.
- `TRUSTED_PROXY_HOPS` to the number of trusted proxies (default `1`). The client IP is selected that many entries from the right of `X-Forwarded-For`, so client-supplied leftmost entries are ignored.
- `CLIENT_IP_HEADER` only if the proxy provides a single trusted header such as `x-real-ip`; otherwise `X-Forwarded-For` is used.

On Vercel, the app trusts Vercel's `x-real-ip` automatically. Enabling `TRUST_PROXY_HEADERS` while the app is directly exposed lets clients spoof their IP and must be avoided.

## Admin Routes

- `/admin/login`
- `/admin/projects`

Admin routes are preserved and require the environment variables above for production use.
