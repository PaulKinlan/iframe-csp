# CSP iframe Demo (`iframe-csp`)

An interactive browser test harness demonstrating **Content Security Policy (CSP) `frame-src`** behavior across same-origin iframes, `srcdoc` iframes, and triple-nested `srcdoc` iframes — running on **Cloudflare Workers** and **Workers Static Assets**.

**Live:** [https://iframe-csp.kinlan-test.workers.dev](https://iframe-csp.kinlan-test.workers.dev)

## Features

- **Per-Route CSP Header Injection:** Intercepts static HTML fixtures in a Worker (`run_worker_first: true`) to attach exact `Content-Security-Policy` headers (`frame-src 'none'`, `frame-src 'self'`, or omitted) without modifying underlying HTML files.
- **Same-Origin vs. Cross-Origin Framing Tests:** Compare blocking all frames (`/test1`), allowing only same-origin frames (`/test2`), and embedding an unrestricted same-origin child page that itself embeds a cross-origin frame (`/test3`).
- **`srcdoc` CSP Inheritance Tests:** Verify how browsers inherit parent `frame-src 'self'` policies inside direct `srcdoc` iframes (`/test3-srcdoc`) and triple-nested `/hello-with-nested-srcdoc` -> `srcdoc` -> external iframe hierarchies (`/test3-nested-srcdoc`).
- **Raw Fixture Access & Health Check:** Exposes raw static fixtures under `/frontend/*` (with path-traversal protection) and a JSON `/health` endpoint.

## Architecture & Cloudflare Bindings

The Worker (`src/index.ts`) runs before static assets (`run_worker_first: true`, `html_handling: "none"`), loads each HTML fixture from the `ASSETS` binding, enforces `GET`/`HEAD` methods, normalizes trailing slashes, and applies route-specific `Content-Security-Policy` headers.

| Resource | Binding | Configuration | Purpose |
| --- | --- | --- | --- |
| **Static Assets** | `ASSETS` | `directory: "./public"`, `run_worker_first: true`, `html_handling: "none"`, `not_found_handling: "none"` | Stores HTML test fixtures served through the Worker's CSP header injector |
| **Observability** | — | `observability.logs` & `observability.traces` | Request logs and traces |

### Project Structure

```text
├── public/                     # Static HTML test fixtures (index, test1..test3*, hello*)
├── src/index.ts                # Worker router injecting per-route CSP headers
└── test/worker.test.ts         # Cloudflare Vitest pool-workers route & header tests
```

## Routes Reference

| Method | Route | Fixture | `Content-Security-Policy` Header | What It Tests |
| --- | --- | --- | --- | --- |
| `GET`/`HEAD` | `/` | `public/index.html` | *(none)* | Index page linking to all test cases |
| `GET`/`HEAD` | `/test1` | `public/test1.html` | `frame-src 'none'` | Blocks all iframes (attempts to frame `https://paul.kinlan.me`) |
| `GET`/`HEAD` | `/test2` | `public/test2.html` | `frame-src 'self'` | Same-origin `/hello` loads; external iframe is blocked |
| `GET`/`HEAD` | `/test3` | `public/test3.html` | `frame-src 'self'` | Same-origin `/hello-with-iframe` (no CSP) vs. direct external iframe |
| `GET`/`HEAD` | `/test3-srcdoc` | `public/test3-srcdoc.html` | `frame-src 'self'` | `srcdoc` iframe inherits parent `frame-src 'self'` |
| `GET`/`HEAD` | `/test3-nested-srcdoc` | `public/test3-nested-srcdoc.html` | `frame-src 'self'` | Triple-nested `/hello-with-nested-srcdoc` -> `srcdoc` -> external iframe |
| `GET`/`HEAD` | `/hello` | `public/hello.html` | *(none)* | Simple same-origin page (no iframes) |
| `GET`/`HEAD` | `/hello-with-iframe` | `public/hello-with-iframe.html` | *(none)* | Same-origin page containing an external iframe (no CSP) |
| `GET`/`HEAD` | `/hello-with-nested-srcdoc` | `public/hello-with-nested-srcdoc.html` | `frame-src 'self'` | Same-origin page containing a `srcdoc` iframe with an external iframe |
| `GET`/`HEAD` | `/frontend/*` | `public/*` | *(none)* | Raw static fixture passthrough |
| `GET` | `/health` | — | *(none)* | Returns `{ ok: true, service: "iframe-csp", routes: [...] }` |

### Examples

```bash
# Health check and route inventory
curl https://iframe-csp.kinlan-test.workers.dev/health

# Inspect the CSP header on /test1
curl -sI https://iframe-csp.kinlan-test.workers.dev/test1 | grep -i content-security-policy
# content-security-policy: frame-src 'none'

# Inspect the CSP header on /test3-nested-srcdoc
curl -sI https://iframe-csp.kinlan-test.workers.dev/test3-nested-srcdoc | grep -i content-security-policy
# content-security-policy: frame-src 'self'
```

## Configuration

`iframe-csp` requires **no secrets or environment variables**.

## Local Development, Testing & Deployment

```bash
npm install

# Local Wrangler dev server
npm run dev

# Verification
npm run cf-typegen   # Generate worker-configuration.d.ts
npm run typecheck    # TypeScript check (tsc --noEmit)
npm test             # Run Vitest + @cloudflare/vitest-pool-workers tests
```

### Deployment

```bash
npm run deploy
```
