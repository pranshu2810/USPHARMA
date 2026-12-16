const SENSITIVE_KEYS = new Set([
  "password",
  "passwordhash",
  "token",
  "rawtoken",
  "tokenhash",
  "otp",
  "otphash",
  "secret",
  "authorization",
  "cookie",
  "smtppass",
  "apikey",
  "resendapikey",
]);

function redactValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[Truncated]";
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, depth + 1));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(k.toLowerCase())) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = redactValue(v, depth + 1);
      }
    }
    return out;
  }
  return value;
}

function writeLog(level: "info" | "warn" | "error", event: string, data?: Record<string, unknown>) {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    service: "usa-pharma-platform",
    event,
    ...(data ? { data: redactValue(data) } : {}),
  };

  const serialized = JSON.stringify(payload);
  if (level === "error") {
    console.error(serialized);
  } else if (level === "warn") {
    console.warn(serialized);
  } else if (process.env.NODE_ENV !== "test") {
    console.info(serialized);
  }
}

export const logger = {
  info: (event: string, data?: Record<string, unknown>) => writeLog("info", event, data),
  warn: (event: string, data?: Record<string, unknown>) => writeLog("warn", event, data),
  error: (event: string, data?: Record<string, unknown>) => writeLog("error", event, data),
};
