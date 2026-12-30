import { forwardAuth } from "@/lib/session";

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  return forwardAuth("login", { email, password });
}