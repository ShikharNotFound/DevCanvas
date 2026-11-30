import { forwardAuth } from "@/lib/session";

export async function POST(req: Request) {
  const { email, password } = await req.json();
  return forwardAuth("login", { email, password });
}