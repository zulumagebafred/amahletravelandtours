import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import express, {type Request, type Response} from 'express';
import {
  getEpaynetPaymentStatus,
  getPaymentConfigPayload,
  getSafeAppOriginFromHeaders,
  initiateEpaynetPayment,
  processEpaynetWebhook,
} from './api/_lib/epaynet.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

interface RawBodyRequest extends Request {
  rawBody?: Buffer;
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    express.json({
      limit: '64kb',
      verify: (req, _res, buf) => {
        (req as RawBodyRequest).rawBody = buf;
      },
    }),
  );

  // 1. Public Payment Capability Endpoint
  app.get('/api/payments/config', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getPaymentConfigPayload());
  });

  // 2. Initiate ePayNet Checkout Session (Card / MoMo / eMali / Unayo)
  app.post('/api/payments/epaynet/initiate', async (req: Request, res: Response) => {
    const appOrigin = getSafeAppOriginFromHeaders(req.headers, PORT);
    const result = await initiateEpaynetPayment(
      req.body as Record<string, unknown> | undefined,
      appOrigin,
    );
    res.status(result.statusCode).json(result.body);
  });

  // 3. Check Payment Status
  app.get('/api/payments/epaynet/status/:reference', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const result = await getEpaynetPaymentStatus(req.params.reference);
    res.status(result.statusCode).json(result.body);
  });

  // 4. Verified Server-to-Server ePayNet Webhook
  app.post('/api/payments/epaynet/webhook', (req: RawBodyRequest, res: Response) => {
    const signatureHeader = req.get('x-epaynet-signature') || req.get('x-signature') || '';
    const result = processEpaynetWebhook(
      req.rawBody,
      req.body as Record<string, unknown> | undefined,
      signatureHeader,
    );
    res.status(result.statusCode).json(result.body);
  });

  // Mount Vite middleware in development, or serve built assets in production
  if (!IS_PRODUCTION) {
    const {createServer} = await import('vite');
    const vite = await createServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir, {maxAge: '7d'}));
      app.get('/{*splat}', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Amahle Travel & Tours server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
