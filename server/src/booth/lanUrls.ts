/**
 * lanUrls — discover non-internal IPv4 addresses for booth QR (D-007).
 * The port comes from the page that is showing the QR, not from a fixed number.
 */
import os from 'node:os';

export interface BoothTarget {
  port: number;
  primaryUrl: string;
  urls: string[];
}

/**
 * Player URL for the QR. Uses the booth page origin (Vite 5173, Express 3000, or another port).
 * Loopback hosts are swapped for a LAN address so a phone can open the same port.
 */
export function boothTargetFromOrigin(origin: string | undefined, fallbackPort: number): BoothTarget {
  const parsed = parseHttpOrigin(origin);
  const port = parsed?.port ?? fallbackPort;
  const urls = listLanUrls(port);

  if (!parsed || isLoopback(parsed.hostname)) {
    return {
      port,
      urls,
      primaryUrl: urls[0] ?? `http://127.0.0.1:${port}`,
    };
  }

  return {
    port,
    urls,
    primaryUrl: parsed.origin,
  };
}

function parseHttpOrigin(value: string | undefined): { origin: string; hostname: string; port: number } | null {
  if (!value) {
    return null;
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return null;
  }
  const port = url.port
    ? Number(url.port)
    : url.protocol === 'https:'
      ? 443
      : 80;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return null;
  }
  return { origin: url.origin, hostname: url.hostname, port };
}

function isLoopback(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
}

/**
 * Prefer private LAN ranges, then any other non-internal IPv4.
 */
export function listLanUrls(port: number): string[] {
  const privateUrls: string[] = [];
  const otherUrls: string[] = [];

  for (const entries of Object.values(os.networkInterfaces())) {
    if (!entries) {
      continue;
    }
    for (const entry of entries) {
      if (entry.internal || entry.family !== 'IPv4') {
        continue;
      }
      const url = `http://${entry.address}:${port}`;
      if (isPrivateIpv4(entry.address)) {
        privateUrls.push(url);
      } else {
        otherUrls.push(url);
      }
    }
  }

  return [...privateUrls, ...otherUrls];
}

function isPrivateIpv4(address: string): boolean {
  const parts = address.split('.').map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) {
    return false;
  }
  const [a, b] = parts;
  if (a === 10) {
    return true;
  }
  if (a === 172 && b >= 16 && b <= 31) {
    return true;
  }
  if (a === 192 && b === 168) {
    return true;
  }
  return false;
}
