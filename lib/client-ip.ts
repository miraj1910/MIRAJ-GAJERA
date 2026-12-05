import { isIP } from "net";

export const untrustedClientIp = "unknown";

function canonicalizeIpv6(address: string) {
  try {
    const hostname = new URL(`http://[${address}]/`).hostname;

    if (hostname.startsWith("[") && hostname.endsWith("]")) {
      return hostname.slice(1, -1);
    }
  } catch {
    // Fall back to the validated lowercase form below.
  }

  return address.toLowerCase();
}

function ipv4FromMappedIpv6(address: string) {
  const match = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(address);
  if (!match) return null;

  const high = Number.parseInt(match[1], 16);
  const low = Number.parseInt(match[2], 16);

  return `${high >>> 8}.${high & 255}.${low >>> 8}.${low & 255}`;
}

function normalizeIp(rawValue: string | null): string | null {
  if (!rawValue) return null;

  let candidate = rawValue.trim();
  if (!candidate) return null;

  if (candidate.startsWith('"') && candidate.endsWith('"')) {
    candidate = candidate.slice(1, -1).trim();
  }

  if (candidate.startsWith("[")) {
    const closingBracket = candidate.indexOf("]");
    if (closingBracket === -1) return null;
    candidate = candidate.slice(1, closingBracket);
  } else {
    const ipv4WithPort = /^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/.exec(candidate);
    if (ipv4WithPort) candidate = ipv4WithPort[1];
  }

  const version = isIP(candidate);
  if (!version) return null;
  if (version === 4) return candidate;

  const canonical = canonicalizeIpv6(candidate);
  return ipv4FromMappedIpv6(canonical) ?? canonical;
}

function trustedProxyHops() {
  const configuredHops = (process.env.TRUSTED_PROXY_HOPS ?? "1").trim();

  if (!/^\d+$/.test(configuredHops)) return 1;

  const hops = Number(configuredHops);
  return Number.isSafeInteger(hops) && hops > 0 ? hops : 1;
}

export function getClientIp(request: Request): string {
  const isVercel = process.env.VERCEL === "1";
  const trustProxyHeaders =
    isVercel || process.env.TRUST_PROXY_HEADERS?.toLowerCase() === "true";

  // Without an explicit trust configuration, forwarding headers are ignored.
  // All such requests share one bucket rather than allowing header spoofing.
  if (!trustProxyHeaders) return untrustedClientIp;

  // Vercel sets x-real-ip itself and overwrites client-provided values.
  if (isVercel) {
    return normalizeIp(request.headers.get("x-real-ip")) ?? untrustedClientIp;
  }

  const configuredHeader =
    (process.env.CLIENT_IP_HEADER ?? "").trim().toLowerCase() ||
    "x-forwarded-for";

  // A single proxy-set header is used as-is. Only X-Forwarded-For contains a
  // chain that needs hop selection.
  if (configuredHeader !== "x-forwarded-for") {
    try {
      return (
        normalizeIp(request.headers.get(configuredHeader)) ?? untrustedClientIp
      );
    } catch {
      return untrustedClientIp;
    }
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  if (!forwardedFor) return untrustedClientIp;

  const chain = forwardedFor.split(",").map((entry) => entry.trim());
  const selectedIndex = chain.length - trustedProxyHops();
  if (selectedIndex < 0) return untrustedClientIp;

  // Select from the right: entries on the left may be supplied by the client,
  // while the trusted proxies append the addresses they actually observed.
  return normalizeIp(chain[selectedIndex]) ?? untrustedClientIp;
}
