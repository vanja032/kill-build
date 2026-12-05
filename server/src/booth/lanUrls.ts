/**
 * lanUrls — discover non-internal IPv4 addresses for booth QR (D-007).
 */
import os from 'node:os';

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
