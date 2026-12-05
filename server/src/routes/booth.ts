/**
 * routes/booth — GET /api/booth (LAN URLs + QR PNG for phones).
 */
import { Router } from 'express';
import QRCode from 'qrcode';
import type { BoothInfo } from '@kill-build/shared';
import { listLanUrls } from '../booth/lanUrls.js';

export const boothRouter = Router();

boothRouter.get('/booth', async (_req, res) => {
  try {
    const port = Number(process.env.PORT ?? 3000);
    const urls = listLanUrls(port);
    const primaryUrl = urls[0] ?? `http://127.0.0.1:${port}`;
    const qrDataUrl = await QRCode.toDataURL(primaryUrl, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 280,
      color: { dark: '#0b0f14', light: '#ffffff' },
    });

    const payload: BoothInfo = {
      port,
      primaryUrl,
      urls,
      qrDataUrl,
    };
    res.status(200).json(payload);
  } catch {
    res.status(500).json({ error: 'Failed to build booth info' });
  }
});
