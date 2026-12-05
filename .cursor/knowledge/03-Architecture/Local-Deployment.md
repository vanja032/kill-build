---
tags: [architecture, deployment, booth]
---

# Local Deployment

Booth laptop hosts the game on local Wi-Fi.

Decided in [[Decision-Log|D-007]]. One URL.

1. Server listens on all interfaces and serves the built client and `/api` on the same port
2. Note laptop IP + port
3. Generate QR → `http://<laptop-ip>:<port>`
4. The client calls relative `/api/...`. The IP is not written into source
5. Phones on the same Wi-Fi open that URL

## Checklist

- [ ] Firewall allows inbound on the game port
- [ ] HTTP is enough on booth Wi-Fi
- [ ] QR tested from a real phone before the event
- [ ] Playwright covers the desk flow; the phone covers touch and the LAN path ([[Testing]])

## Related

- [[System-Overview]]
- [[MVP-Scope|MVP Scope]] item 7
