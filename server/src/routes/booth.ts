/**
 * routes/booth — GET /api/booth (LAN URLs + QR PNG for phones).
 */
import { Router } from 'express';
import QRCode from 'qrcode';
import type { BoothInfo } from '@kill-build/shared';
import { boothTargetFromOrigin } from '../booth/lanUrls.js';

export const boothRouter = Router();

boothRouter.get('/booth', async (req, res) => {
  try {
    const fallbackPort = Number(process.env.PORT ?? 3000);
    const requested = typeof req.query.origin === 'string' ? req.query.origin : undefined;
    const { port, primaryUrl, urls } = boothTargetFromOrigin(requested, fallbackPort);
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
