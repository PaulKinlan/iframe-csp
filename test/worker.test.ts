import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

describe("iframe-csp Worker", () => {
  it("serves /health", async () => {
    const res = await SELF.fetch("https://example.com/health");
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; service: string; routes: string[] };
    expect(body.ok).toBe(true);
    expect(body.service).toBe("iframe-csp");
    expect(body.routes).toContain("/test1");
    expect(body.routes).toContain("/test3-nested-srcdoc");
  });

  it("serves index and unconstrained helper pages without CSP", async () => {
    for (const path of ["/", "/hello", "/hello-with-iframe"]) {
      const res = await SELF.fetch(`https://example.com${path}`);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-type")).toContain("text/html");
      expect(res.headers.get("content-security-policy")).toBeNull();
    }
  });

  it("sets frame-src 'none' on /test1", async () => {
    const res = await SELF.fetch("https://example.com/test1");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-security-policy")).toBe("frame-src 'none'");
    expect(await res.text()).toContain("https://paul.kinlan.me");
  });

  it("sets frame-src 'self' on /test2, /test3, /test3-srcdoc, /test3-nested-srcdoc, and /hello-with-nested-srcdoc", async () => {
    for (const path of [
      "/test2",
      "/test3",
      "/test3-srcdoc",
      "/test3-nested-srcdoc",
      "/hello-with-nested-srcdoc",
    ]) {
      const res = await SELF.fetch(`https://example.com${path}`);
      expect(res.status).toBe(200);
      expect(res.headers.get("content-security-policy")).toBe("frame-src 'self'");
    }
  });

  it("serves /frontend/* static fixtures and rejects unknown paths/methods", async () => {
    const raw = await SELF.fetch("https://example.com/frontend/hello.html");
    expect(raw.status).toBe(200);
    expect(await raw.text()).toContain("Hello World");

    const notFound = await SELF.fetch("https://example.com/does-not-exist");
    expect(notFound.status).toBe(404);

    const methodNotAllowed = await SELF.fetch("https://example.com/test1", { method: "POST" });
    expect(methodNotAllowed.status).toBe(405);
  });
});
