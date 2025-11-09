import { NextRequest } from "next/server";
import dns from "node:dns/promises";
import net from "node:net";

// Ensure we run in the Node.js runtime so we can use node:dns
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const hostParam = searchParams.get("host")?.trim();
  if (!hostParam) {
    return new Response(JSON.stringify({ error: "missing host parameter" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  // Accept either a bare hostname (example.com) or a full URL (https://example.com/path)
  let hostname = hostParam;
  try {
    const url = new URL(hostParam.includes("://") ? hostParam : `http://${hostParam}`);
    hostname = url.hostname;
  } catch {
    // Fallback: strip any path/query if user typed something like "example.com/path"
    hostname = hostParam.split("/")[0];
  }

  const started = Date.now();

  // If an IP address is provided, short-circuit without a DNS query
  const ipv4: string[] = [];
  const ipv6: string[] = [];

  try {
    const ipVersion = net.isIP(hostname);
    if (ipVersion === 4) {
      ipv4.push(hostname);
    } else if (ipVersion === 6) {
      // Strip brackets if someone pasted an IPv6 like [2001:db8::1]
      ipv6.push(hostname.replace(/^\[(.*)\]$/, "$1"));
    } else {
      // Use DNS to resolve both A and AAAA records (no caching)
      try {
        const v4 = await dns.resolve4(hostname);
        ipv4.push(...v4);
      } catch {
        // ENOTFOUND or others -> treat as no IPv4 results
      }

      try {
        const v6 = await dns.resolve6(hostname);
        ipv6.push(...v6);
      } catch {
        // ENOTFOUND or others -> treat as no IPv6 results
      }
    }

    const duration_ms = Date.now() - started;
    const body = {
      host: hostname,
      ipv4,
      ipv6,
      count: ipv4.length + ipv6.length,
      duration_ms,
      ...(ipv4.length + ipv6.length === 0 ? { error: "No DNS records found" } : {}),
    };

    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  } catch (err: unknown) {
    const duration_ms = Date.now() - started;
    const message = err instanceof Error ? err.message : "DNS lookup failed";
    return new Response(
      JSON.stringify({
        host: hostname,
        ipv4,
        ipv6,
        count: 0,
        duration_ms,
        error: message,
      }),
      {
        status: 200, // keep 200 so the UI can show a friendly error message
        headers: { "content-type": "application/json" },
      }
    );
  }
}
