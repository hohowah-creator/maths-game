import { verifyP4Login } from "../config/p4-accounts.js";
import { loadAccountState, setStorageNamespace } from "./state.js";

export const AUTH_SESSION_KEY = "twsps_auth_session_v1";

function sanitizeAuthSession(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (raw.mode === "guest") {
    return {
      mode: "guest",
      ns: "guest",
      loginAt: Number(raw.loginAt) || Date.now()
    };
  }
  if (raw.mode === "student" && raw.u && raw.cls && raw.no) {
    return {
      mode: "student",
      ns: String(raw.u).toLowerCase(),
      u: String(raw.u).toLowerCase(),
      cls: String(raw.cls),
      no: Number(raw.no) || 1,
      en: String(raw.en || ""),
      zh: String(raw.zh || ""),
      name: String(raw.name || raw.zh || raw.en || ""),
      loginAt: Number(raw.loginAt) || Date.now()
    };
  }
  return null;
}

export function getAuthSession() {
  try {
    const raw = sessionStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    return sanitizeAuthSession(JSON.parse(raw));
  } catch {
    return null;
  }
}

function persistAuthSession(session) {
  try {
    if (session) {
      sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
    } else {
      sessionStorage.removeItem(AUTH_SESSION_KEY);
    }
  } catch {}
}

export function restoreAuthSession() {
  const session = getAuthSession();
  if (!session) return null;
  if (session.mode === "guest") {
    loadAccountState("guest", null);
    return session;
  }
  loadAccountState(session.ns, {
    name: session.zh || session.en,
    cls: session.cls,
    no: session.no
  });
  return session;
}

export function loginAsGuest() {
  const session = {
    mode: "guest",
    ns: "guest",
    loginAt: Date.now()
  };
  persistAuthSession(session);
  loadAccountState("guest", null);
  window.dispatchEvent(new CustomEvent("twsps:auth-changed", { detail: session }));
  return session;
}

export async function loginAsStudent(username, password) {
  const account = await verifyP4Login(username, password);
  if (!account) return { ok: false, session: null };
  const session = {
    mode: "student",
    ns: account.u,
    u: account.u,
    cls: account.cls,
    no: account.no,
    en: account.en,
    zh: account.zh,
    name: account.name,
    loginAt: Date.now()
  };
  persistAuthSession(session);
  loadAccountState(session.ns, {
    name: session.zh || session.en,
    cls: session.cls,
    no: session.no
  });
  window.dispatchEvent(new CustomEvent("twsps:auth-changed", { detail: session }));
  return { ok: true, session };
}

export function logoutAuth() {
  persistAuthSession(null);
  setStorageNamespace("");
  window.dispatchEvent(new CustomEvent("twsps:auth-changed", { detail: null }));
}
