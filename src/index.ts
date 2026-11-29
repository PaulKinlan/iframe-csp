interface RouteSpec {
  readonly assetPath: string;
  readonly csp?: string;
}

const ROUTES: Readonly<Record<string, RouteSpec>> = {
  "/": { assetPath: "/index.html" },
  "/test1": { assetPath: "/test1.html", csp: "frame-src 'none'" },
  "/test2": { assetPath: "/test2.html", csp: "frame-src 'self'" },
  "/test3": { assetPath: "/test3.html", csp: "frame-src 'self'" },
  "/test3-srcdoc": { assetPath: "/test3-srcdoc.html", csp: "frame-src 'self'" },
  "/test3-nested-srcdoc": {
    assetPath: "/test3-nested-srcdoc.html",
    csp: "frame-src 'self'",
  },
  "/hello": { assetPath: "/hello.html" },
  "/hello-with-iframe": { assetPath: "/hello-with-iframe.html" },
  "/hello-with-nested-srcdoc": {
    assetPath: "/hello-with-nested-srcdoc.html",
    csp: "frame-src 'self'",
  },
};

async function serveHtmlAsset(
  request: Request,
  env: Env,
  assetPath: string,
  csp?: string,
): Promise<Response> {
  const assetUrl = new URL(assetPath, request.url);
  const assetResponse = await env.ASSETS.fetch(new Request(assetUrl, { method: request.method }));
  if (!assetResponse.ok) {
    return new Response("Not Found", { status: 404 });
  }

  const headers = new Headers(assetResponse.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.delete("Content-Security-Policy");
  if (csp) {
    headers.set("Content-Security-Policy", csp);
  }

  return new Response(assetResponse.body, {
    status: assetResponse.status,
    statusText: assetResponse.statusText,
    headers,
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === "/health") {
      return Response.json({
        ok: true,
        service: "iframe-csp",
        routes: Object.keys(ROUTES),
      });
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", {
        status: 405,
        headers: { Allow: "GET, HEAD" },
      });
    }

    const normalized = pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;

    const route = ROUTES[normalized];
    if (route) {
      return serveHtmlAsset(request, env, route.assetPath, route.csp);
    }

    if (pathname.startsWith("/frontend/")) {
      const stripped = pathname.slice("/frontend".length);
      if (stripped.includes("..") || stripped === "/") {
        return new Response("Not Found", { status: 404 });
      }
      const assetUrl = new URL(stripped, request.url);
      return env.ASSETS.fetch(new Request(assetUrl, { method: request.method }));
    }

    return new Response("Not Found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
