import { authHeaders } from "./auth.js";
import { track, trackCall } from "./track.js";

export async function api(path, { headers, ...options } = {}) {
  const res = await fetch(path, { ...options, headers: { ...(await authHeaders()), ...headers } });
  const data = await res.json().catch(() => ({}));
  trackCall(options.method || "GET", path, res.ok, res.status, data);
  if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : `Request failed (${res.status})`);
  return data;
}

export async function fetchFile(path) {
  const res = await fetch(path, { headers: await authHeaders() });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail || `Request failed (${res.status})`);
  return res.blob();
}

export const send = (path, blob) =>
  api(path, { method: "POST", headers: { "Content-Type": blob.type }, body: blob });

export const post = (path, body, method = "POST") =>
  api(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

// The student's language: kept in this browser and in their profile.
export function saveLanguage(code) {
  localStorage.setItem("lang", code);
  track("language_chosen", { language: code });
  return post("/api/me", { language: code }, "PUT");
}
