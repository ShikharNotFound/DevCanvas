import { NextRequest, NextResponse } from "next/server";
import { clearAuthCookies, setAuthCookies } from "@/lib/session";

export async function GET(req: NextRequest) {
  const next = req.nextUrl.searchParams.get("next") || "/dashboard";
  // Only allow redirects to this site. Compare the parsed origin: "/\\evil.com" also leaves it.
  const target = new URL(next, req.url);
  const safeNext = target.origin === new URL(req.url).origin ? target : new URL("/dashboard", req.url);

  const fail = () => {
    const r = NextResponse.redirect(new URL("/login", req.url));
    clearAuthCookies(r);
    return r;
  };

  const refreshToken = req.cookies.get("refresh_token")?.value;
  if (!refreshToken) return fail();

  try {
    const res = await fetch(`${process.env.API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
      cache: "no-store",
    });
    if (res.status === 401) return fail();
    // A server error is not a bad token: keep the cookies so the user can retry.
    if (!res.ok) return NextResponse.redirect(new URL("/login", req.url));

    const tokens = await res.json();
    const response = NextResponse.redirect(safeNext);
    setAuthCookies(response, tokens);
    return response;
  } catch {
    return NextResponse.redirect(new URL("/login", req.url));
  }
}