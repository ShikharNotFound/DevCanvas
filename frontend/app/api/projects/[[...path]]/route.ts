import { NextRequest, NextResponse } from "next/server";
import { clearAuthCookies, setAuthCookies } from "@/lib/session";

// Browser -> Next -> FastAPI, so tokens stay in HTTP-only cookies
const ALLOWED = /^(|[0-9a-f-]{36}(\/(generate|log|download))?)$/;

async function handle(req: NextRequest, ctx: { params: Promise<{ path?: string[] }> }) {
  const path = ((await ctx.params).path ?? []).join("/");
  if (!ALLOWED.test(path)) return NextResponse.json({ detail: "Not found" }, { status: 404 });

  const body = req.method === "POST" ? await req.text() : undefined;
  const call = (token?: string) =>
    fetch(`${process.env.API_URL}/projects${path ? `/${path}` : ""}`, {
      method: req.method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: body || undefined,
      cache: "no-store",
    });

  try {
    let res = await call(req.cookies.get("access_token")?.value);
    let tokens;
    const refresh = req.cookies.get("refresh_token")?.value;
    if (res.status === 401 && refresh) {
      const renewed = await fetch(`${process.env.API_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refresh }),
        cache: "no-store",
      });
      if (renewed.ok) {
        tokens = await renewed.json();
        res = await call(tokens.access_token);
      }
    }
    const headers = new Headers();
    for (const name of ["content-type", "content-disposition"]) {
      const value = res.headers.get(name);
      if (value) headers.set(name, value);
    }
    const out = new NextResponse(res.status === 204 ? null : await res.arrayBuffer(), { status: res.status, headers });
    if (tokens) setAuthCookies(out, tokens);
    else if (res.status === 401) clearAuthCookies(out);
    return out;
  } catch {
    return NextResponse.json({ detail: "Cannot reach the server. Try again." }, { status: 502 });
  }
}

export { handle as GET, handle as POST, handle as DELETE };
