import { NextRequest } from "next/server";

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:8080";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const host = searchParams.get("host");
  if (!host) {
    return new Response(JSON.stringify({ error: "missing host parameter" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }
  const url = `${BACKEND_URL}/resolve?host=${encodeURIComponent(host)}`;
  const resp = await fetch(url, { cache: "no-store" });
  const body = await resp.text();
  return new Response(body, {
    status: resp.status,
    headers: { "content-type": "application/json" },
  });
}
