import { Capacitor, registerPlugin } from "@capacitor/core";

// Browser-side bridge to the iPhone app. Every function also works (or says no) on the plain website.
// The native half of `Shell` is ios/App/App/ShellPlugin.swift.
type ShellPlugin = {
  authenticate(o: { url: string; scheme: string }): Promise<{ url: string }>;
  scanQr(): Promise<{ value: string }>;
};
const Shell = registerPlugin<ShellPlugin>("Shell");

export const isNative = () => Capacitor.isNativePlatform();

const codeOf = (e: unknown) => (e as { code?: string } | null)?.code;

export type Scan = { ok: true; value: string } | { ok: false; why: "cancelled" | "unavailable" };
export async function scanQr(): Promise<Scan> {
  try {
    return { ok: true, value: (await Shell.scanQr()).value };
  } catch (e) {
    return { ok: false, why: codeOf(e) === "CANCELLED" ? "cancelled" : "unavailable" };
  }
}

const base64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

// Opens the normal sign-in page in a system browser sheet and brings the session back (see src/lib/native-handoff.ts).
export async function signInNatively(): Promise<"ok" | "cancelled" | "failed"> {
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = base64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
  try {
    const { url } = await Shell.authenticate({ url: `${location.origin}/native/finish?c=${challenge}`, scheme: "buildnear" });
    const code = new URL(url).searchParams.get("code");
    const res = await fetch("/native/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, verifier }) });
    return res.ok ? "ok" : "failed";
  } catch (e) {
    return codeOf(e) === "CANCELLED" ? "cancelled" : "failed";
  }
}

export type Fix = { ok: true; lat: number; lon: number } | { ok: false; denied: boolean };

export async function locate(): Promise<Fix> {
  if (isNative()) {
    const { Geolocation } = await import("@capacitor/geolocation");
    try {
      const p = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 });
      return { ok: true, lat: p.coords.latitude, lon: p.coords.longitude };
    } catch {
      const s = await Geolocation.checkPermissions().catch(() => null);
      return { ok: false, denied: s?.coarseLocation !== "granted" };
    }
  }
  if (!("geolocation" in navigator)) return { ok: false, denied: false };
  return new Promise((resolve) =>
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ ok: true, lat: p.coords.latitude, lon: p.coords.longitude }),
      (e) => resolve({ ok: false, denied: e.code === e.PERMISSION_DENIED }),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
    ),
  );
}

export async function locationAllowed(): Promise<boolean> {
  try {
    if (isNative()) {
      const { Geolocation } = await import("@capacitor/geolocation");
      return (await Geolocation.checkPermissions()).coarseLocation === "granted";
    }
    return (await navigator.permissions.query({ name: "geolocation" })).state === "granted";
  } catch {
    return false;
  }
}

const TOKEN_KEY = "push-token";
export const pushToken = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set: (t: string | null) => { try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch {} },
};
