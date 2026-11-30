import { NextResponse } from "next/server";

type Tokens = { access_token: string; refresh_token: string };

const base = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export function setAuthCookies(res: NextResponse, tokens: Tokens) {
  res.cookies.set("access_token", tokens.access_token, { ...base, maxAge: 60 * 30 });          // match ACCESS_TOKEN_EXPIRE_MINUTES
  res.cookies.set("refresh_token", tokens.refresh_token, { ...base, maxAge: 60 * 60 * 24 * 7 }); // match REFRESH_TOKEN_EXPIRE_DAYS
}

export function clearAuthCookies(res: NextResponse) {
  res.cookies.delete("access_token");
  res.cookies.delete("refresh_token");
}

// Sends credentials to FastAPI and, on success, stores the returned tokens as cookies
export async function forwardAuth(endpoint: "login" | "register", body: Record<string, unknown>) {
  let res: Response;
  try {
    res = await fetch(`${process.env.API_URL}/auth/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ detail: "Cannot reach the server. Try again." }, { status: 502 });
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // FastAPI validation errors (422) return an array, so fall back to a generic message
    const detail = typeof data.detail === "string" ? data.detail : "Please check your details and try again.";
    return NextResponse.json({ detail }, { status: res.status });
  }

  const response = NextResponse.json({ ok: true });
  setAuthCookies(response, data);
  return response;
}