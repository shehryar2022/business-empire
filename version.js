export const APP_VERSION = "4.0.0";
export const UPDATE_NOTES =
  "Business Empire 4.0: Premium Glass Touch Desktop & Mobile Interface, Complete SIM Package Marketplace (Daily BC, Weekly & Monthly BC/WC Rotation, 1% Rare BC Offers), Active Package Mandate, Package-Bound SIM Transfer Limits, and Independent Package Lifecycle.";

export function getMinVersion() {
  return String(process.env.MIN_APP_VERSION || APP_VERSION).trim() || APP_VERSION;
}

export function parseVersion(v) {
  return String(v || "0.0.0")
    .replace(/^v/i, "")
    .split("-")[0]
    .split(".")
    .map((n) => Number.parseInt(n, 10) || 0)
    .slice(0, 3);
}

export function compareVersions(a, b) {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

export function checkClientVersion({
  clientVersion = "",
  buildId = "",
  serverBuildId = "",
} = {}) {
  const min = getMinVersion();
  const cleanClient = String(clientVersion || "").trim();
  const cleanBuild = String(buildId || "").trim();
  const cleanServerBuild = String(serverBuildId || "").trim();

  const olderVersion =
    Boolean(cleanClient) && compareVersions(cleanClient, min) < 0;
  const staleBuild =
    Boolean(cleanBuild && cleanServerBuild) && cleanBuild !== cleanServerBuild;

  const updateRequired = olderVersion || staleBuild;
  const reason = olderVersion
    ? `Version ${cleanClient} is below minimum required version ${min}.`
    : staleBuild
      ? "A newer build of Business Empire has been deployed."
      : "";

  return {
    updateRequired,
    reason,
    latest: APP_VERSION,
    min,
    buildId: cleanServerBuild,
    notes: UPDATE_NOTES,
  };
}

export function errorCodeFor(message = "", fallback = "ERR_REQUEST_FAILED") {
  const m = String(message || "").toLowerCase();
  if (m.includes("frozen")) return "ERR_ACCOUNT_FROZEN";
  if (m.includes("verification required") || m.includes("challenge")) return "ERR_BG_VERIFICATION";
  if (m.includes("another active") || m.includes("tab")) return "ERR_DUPLICATE_TAB";
  if (m.includes("rate limit") || m.includes("too many")) return "ERR_RATE_LIMIT";
  if (m.includes("insufficient bc")) return "ERR_INSUFFICIENT_BC";
  if (m.includes("insufficient wc")) return "ERR_INSUFFICIENT_WC";
  if (m.includes("insufficient be")) return "ERR_INSUFFICIENT_BE";
  if (m.includes("insufficient sim") || m.includes("monetary balance")) return "ERR_INSUFFICIENT_SIM_BALANCE";
  if (m.includes("insufficient deposit")) return "ERR_INSUFFICIENT_BANK";
  if (m.includes("per-transfer") || m.includes("transfer count limit") || m.includes("transfer volume limit"))
    return "ERR_SIM_TRANSFER_LIMIT";
  if (m.includes("daily limit")) return "ERR_DAILY_LIMIT";
  if (m.includes("quote changed")) return "ERR_QUOTE_CHANGED";
  if (m.includes("google")) return "ERR_GOOGLE_ACCOUNT";
  if (m.includes("origin")) return "ERR_INVALID_ORIGIN";
  if (m.includes("too large")) return "ERR_PAYLOAD_TOO_LARGE";
  if (m.includes("sign in") || m.includes("session") && !m.includes("data session")) return "ERR_AUTH_SESSION";
  if (m.includes("update")) return "ERR_UPDATE_REQUIRED";
  if (m.includes("rent")) return "ERR_RENT_NOT_READY";
  if (m.includes("profit")) return "ERR_PROFIT_NOT_READY";
  if (m.includes("occupied") || m.includes("tenant")) return "ERR_PROPERTY_OCCUPIED";
  if (m.includes("tax") || m.includes("maintenance") || m.includes("due right now"))
    return "ERR_TAX_PAYMENT";
  if (m.includes("sim number") || m.includes("9-digit") || m.includes("already taken"))
    return "ERR_SIM_NUMBER";
  if (m.includes("free package") || m.includes("executive sim") || m.includes("already claimed") || m.includes("complimentary"))
    return "ERR_FREE_PACK";
  if (m.includes("rare") || m.includes("rotating offer")) return "ERR_SIM_OFFER";
  if (m.includes("internet data") || m.includes("data remaining") || m.includes("data session")) return "ERR_SIM_DATA";
  if (m.includes("sim") || m.includes("tier") || m.includes("package"))
    return "ERR_SIM_PACKAGE";
  if (m.includes("unavailable") || m.includes("busy")) return "ERR_WORLD_UNAVAILABLE";
  return fallback;
}
