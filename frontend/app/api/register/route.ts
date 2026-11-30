import { forwardAuth } from "@/lib/session";

export async function POST(req: Request) {
  const { email, password, full_name } = await req.json();
  return forwardAuth("register", { email, password, full_name });
}