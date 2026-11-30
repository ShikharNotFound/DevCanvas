import { NextRequest, NextResponse } from "next/server";
import { clearAuthCookies, setAuthCookies } from "@/lib/session";

export async function GET(req: NextRequest) {
  const next = req.nextUrl.searchParams.get("next") || "/dashboard";
  // Only allow redirects to paths on this site
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";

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
    if (!res.ok) return fail();

    const tokens = await res.json();
    const response = NextResponse.redirect(new URL(safeNext, req.url));
    setAuthCookies(response, tokens);
    return response;
  } catch {
    return fail();
  }
}