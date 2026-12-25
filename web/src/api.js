import { authHeaders } from "./auth.js";

export async function api(path, { headers, ...options } = {}) {
  const res = await fetch(path, { ...options, headers: { ...(await authHeaders()), ...headers } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : `Request failed (${res.status})`);
  return data;
}

export const post = (path, body, method = "POST") =>
  api(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
