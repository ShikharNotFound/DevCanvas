import { forwardAuth } from "@/lib/session";

export async function POST(req: Request) {
  const { email, password, full_name } = await req.json().catch(() => ({}));
  return forwardAuth("register", { email, password, full_name });
}