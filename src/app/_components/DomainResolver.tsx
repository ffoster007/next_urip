"use client";

import React from "react";

type ResolveResponse = {
  host: string;
  ipv4: string[];
  ipv6: string[];
  count: number;
  duration_ms: number;
  error?: string;
};

export default function DomainResolver() {
  const [host, setHost] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [data, setData] = React.useState<ResolveResponse | null>(null);
  const [err, setErr] = React.useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErr(null);
    setData(null);
    try {
      const res = await fetch(`/api/resolve?host=${encodeURIComponent(host)}`);
      const json: ResolveResponse = await res.json();
      if (!res.ok || json.error) {
        setErr(json.error || `Request failed with status ${res.status}`);
      }
      setData(json);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Unexpected error";
      setErr(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-xl rounded-lg border p-6">
      <h2 className="mb-4 text-2xl font-semibold">Resolve domain to IP</h2>
      <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
        <input
          className="flex-1 rounded border px-3 py-2 text-black dark:text-white bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700"
          placeholder="e.g. example.com"
          value={host}
          onChange={(e) => setHost(e.target.value)}
          required
          name="host"
          aria-label="Hostname"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded bg-black text-white px-4 py-2 disabled:opacity-50 dark:bg-white dark:text-black"
        >
          {loading ? "Resolving…" : "Resolve"}
        </button>
      </form>

      {err && (
        <div className="mt-4 rounded border border-red-300 bg-red-50 p-3 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
          Error: {err}
        </div>
      )}

      {data && (
        <div className="mt-6">
          <div className="text-sm text-zinc-500 dark:text-zinc-400">
            Took {data.duration_ms} ms
          </div>
          <div className="mt-2">
            <h3 className="font-medium">IPv4</h3>
            {data.ipv4.length === 0 ? (
              <div className="text-zinc-500">—</div>
            ) : (
              <ul className="list-disc pl-5">
                {data.ipv4.map((ip) => (
                  <li key={ip} className="font-mono">{ip}</li>
                ))}
              </ul>
            )}
          </div>
          <div className="mt-4">
            <h3 className="font-medium">IPv6</h3>
            {data.ipv6.length === 0 ? (
              <div className="text-zinc-500">—</div>
            ) : (
              <ul className="list-disc pl-5">
                {data.ipv6.map((ip) => (
                  <li key={ip} className="font-mono">{ip}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
