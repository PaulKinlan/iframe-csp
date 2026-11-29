# CSP iframe Demo (`iframe-csp`)

A test harness demonstrating Content Security Policy (CSP) `frame-src` directive behavior across same-origin iframes, `srcdoc` iframes, and triple-nested `srcdoc` iframes. Migrated from Val Town (`paulkinlan/iframe-csp`) to Cloudflare Workers + Static Assets.

## Test Pages

| Route | Fixture | `Content-Security-Policy` Header | What It Tests |
| :--- | :--- | :--- | :--- |
| `/` | `public/index.html` | *(none)* | Index page with links to all tests |
| `/test1` | `public/test1.html` | `frame-src 'none'` | Blocks all iframes (attempts `https://paul.kinlan.me`) |
| `/test2` | `public/test2.html` | `frame-src 'self'` | Same-origin `/hello` loads; external iframe blocked |
| `/test3` | `public/test3.html` | `frame-src 'self'` | Same-origin `/hello-with-iframe` (no CSP) vs direct external iframe |
| `/test3-srcdoc` | `public/test3-srcdoc.html` | `frame-src 'self'` | `srcdoc` iframe inherits parent `frame-src 'self'` |
| `/test3-nested-srcdoc` | `public/test3-nested-srcdoc.html` | `frame-src 'self'` | Triple-nested `/hello-with-nested-srcdoc` -> `srcdoc` -> external iframe |
| `/hello` | `public/hello.html` | *(none)* | Simple same-origin page (no iframes) |
| `/hello-with-iframe` | `public/hello-with-iframe.html` | *(none)* | Same-origin page containing external iframe (no CSP) |
| `/hello-with-nested-srcdoc` | `public/hello-with-nested-srcdoc.html` | `frame-src 'self'` | Same-origin page containing `srcdoc` with external iframe |
| `/frontend/*` | `public/*` | *(none)* | Raw static fixture access |

## Development & Deployment

```bash
npm install
npm run cf-typegen
npm run typecheck
npm test
npm run dev
npm run deploy
```
