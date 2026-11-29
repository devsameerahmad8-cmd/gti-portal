export const SESSION_KEY = "gti-portal-session";
export const SESSION_VALUE = "manager-desk";

export const DEMO_DESK_CODE = "manager";
export const DEMO_ACCESS_CODE = "demo";

export function readSession() {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(SESSION_KEY) === SESSION_VALUE;
}

export function writeSession() {
  window.localStorage.setItem(SESSION_KEY, SESSION_VALUE);
}

export function clearSession() {
  window.localStorage.removeItem(SESSION_KEY);
}
