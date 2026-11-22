/* eslint-disable prettier/prettier */
/**
 * Turns whatever a failed request threw into a sentence a person can read.
 *
 * Handles the server's `detail` as plain text, as a list of validation problems, or as an
 * object with a `message`, and tells "couldn't reach the server" apart from "the server said no".
 */
export function errorMessage(error: unknown, fallback: string): string {
  const err = error as {
    response?: { status?: number; data?: { detail?: unknown; message?: unknown } };
    message?: string;
    code?: string;
  };

  if (!err?.response) {
    // No response at all: offline, server down, CORS, timeout.
    if (err?.code === "ERR_NETWORK" || err?.message === "Network Error" || err?.code === "ECONNABORTED") {
      return "Can't reach the server right now. Check your internet connection and try again.";
    }
    return fallback;
  }

  const data = err.response.data;
  const raw = data?.detail ?? data?.message;

  if (typeof raw === "string" && raw.trim()) return raw;

  if (Array.isArray(raw)) {
    const parts = raw
      .map((r) => {
        if (!r || typeof r !== "object") return null;
        const item = r as { msg?: unknown; loc?: unknown[] };
        const field = Array.isArray(item.loc) ? String(item.loc[item.loc.length - 1] ?? "") : "";
        const msg = typeof item.msg === "string" ? item.msg.replace(/^Value error, /, "") : "";
        return msg ? (field && field !== "body" ? `${field}: ${msg}` : msg) : null;
      })
      .filter(Boolean);
    if (parts.length) return parts.join("; ");
  }

  if (raw && typeof raw === "object" && "message" in raw && typeof (raw as { message: unknown }).message === "string") {
    return (raw as { message: string }).message;
  }

  if (err.response.status && err.response.status >= 500) return "Something went wrong on our side. Please try again in a moment.";
  return fallback;
}
