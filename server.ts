import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import express, {type Request, type Response} from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

type PaymentChannel = 'card' | 'momo' | 'emali' | 'unayo';
type PaymentOption = 'deposit' | 'full';
type GatewayPaymentStatus = 'pending' | 'paid' | 'failed' | 'expired';

interface PaymentLedgerRecord {
  reference: string;
  tourId: string;
  tourTitle: string;
  guestName: string;
  whatsappPhone: string;
  guests: number;
  pickupPoint: string;
  paymentOption: PaymentOption;
  channel: PaymentChannel;
  currency: 'SZL';
  totalCost: number;
  depositDue: number;
  balanceDue: number;
  chargeAmount: number;
  status: GatewayPaymentStatus;
  gatewayTransactionId?: string;
  checkoutUrl?: string;
  createdAt: string;
  updatedAt: string;
}

interface RawBodyRequest extends Request {
  rawBody?: Buffer;
}

// Canonical server pricing for core tours so client amounts cannot be tampered down
const CANONICAL_TOUR_PRICING: Record<string, {pricePerPerson: number; depositPerPerson: number}> = {
  'ponta-do-ouro-crossover': {pricePerPerson: 750, depositPerPerson: 200},
  'eswatini-highlights': {pricePerPerson: 950, depositPerPerson: 250},
  'malolotja-hiking': {pricePerPerson: 850, depositPerPerson: 250},
  'eswatini-3-day-hiking': {pricePerPerson: 3450, depositPerPerson: 800},
  'maputo-day-trip': {pricePerPerson: 1450, depositPerPerson: 350},
  'kruger-panorama': {pricePerPerson: 4800, depositPerPerson: 1200},
  'discover-durban': {pricePerPerson: 4200, depositPerPerson: 1000},
};

const VALID_REF_RE = /^AMA-[A-Z0-9-]{6,40}$/;
const ALLOWED_CHANNELS = new Set<PaymentChannel>(['card', 'momo', 'emali', 'unayo']);
const MAX_LEDGER_ENTRIES = 1000;
const paymentLedger = new Map<string, PaymentLedgerRecord>();

function recordPayment(entry: PaymentLedgerRecord): void {
  if (paymentLedger.size >= MAX_LEDGER_ENTRIES) {
    const oldestKey = paymentLedger.keys().next().value;
    if (oldestKey) paymentLedger.delete(oldestKey);
  }
  paymentLedger.set(entry.reference, entry);
}

function getSafeGatewayBaseUrl(): URL | null {
  const raw = (process.env.EPAYNET_API_BASE_URL || 'https://gateway.epaynetsz.com/api/v1').trim();
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host === '169.254.169.254' ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function isSafeHttpsUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function getSafeAppOrigin(req: Request): string {
  const envUrl = (process.env.APP_URL || '').trim();
  if (envUrl && envUrl !== 'MY_APP_URL') {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Fallback below
    }
  }
  const rawHost = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
  const firstHost = rawHost.split(',')[0].trim();
  const cleanHost = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(firstHost)
    ? firstHost
    : `localhost:${PORT}`;
  const protoHeader = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
  const proto = protoHeader === 'https' ? 'https' : 'http';
  return `${proto}://${cleanHost}`;
}

function getEpaynetCredentials() {
  const merchantId = (process.env.EPAYNET_MERCHANT_ID || '').trim();
  const apiKey = (process.env.EPAYNET_API_KEY || '').trim();
  const apiSecret = (process.env.EPAYNET_API_SECRET || '').trim();
  const webhookSecret = (process.env.EPAYNET_WEBHOOK_SECRET || '').trim();
  const baseUrl = getSafeGatewayBaseUrl();

  const configured = Boolean(merchantId && apiKey && baseUrl);
  return {merchantId, apiKey, apiSecret, webhookSecret, baseUrl, configured};
}

function mapGatewayStatus(rawStatus: unknown): GatewayPaymentStatus {
  const normalized = String(rawStatus || '').trim().toLowerCase();
  if (['paid', 'success', 'succeeded', 'completed', 'approved'].includes(normalized)) {
    return 'paid';
  }
  if (['failed', 'declined', 'cancelled', 'canceled', 'error'].includes(normalized)) {
    return 'failed';
  }
  if (['expired', 'timeout'].includes(normalized)) {
    return 'expired';
  }
  return 'pending';
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function normalizePhone(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[^\d+\-\s()]/g, '').trim().slice(0, 24);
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

  // 1. Public Payment Capability Endpoint (never exposes secrets)
  app.get('/api/payments/config', (_req: Request, res: Response) => {
    const creds = getEpaynetCredentials();
    res.json({
      epaynetConfigured: creds.configured,
      currency: 'SZL',
      channels: [
        {id: 'card', label: 'Visa / Mastercard', feeNote: 'Approx. 2% (capped at E20.00)'},
        {id: 'momo', label: 'MTN MoMo Push', feeNote: 'Instant mobile PIN prompt'},
        {id: 'emali', label: 'eMali Wallet', feeNote: 'Eswatini mobile wallet'},
        {id: 'unayo', label: 'Unayo', feeNote: 'Standard Bank Eswatini'},
      ],
    });
  });

  // 2. Initiate ePayNet Checkout Session (Card / MoMo / eMali / Unayo)
  app.post('/api/payments/epaynet/initiate', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({error: 'Invalid request body.'});
      return;
    }

    const tourId = sanitizeText(body.tourId, 80);
    const tourTitle = sanitizeText(body.tourTitle, 140);
    const guestName = sanitizeText(body.guestName, 100);
    const whatsappPhone = normalizePhone(body.whatsappPhone);
    const payerPhone = normalizePhone(body.payerPhone || body.whatsappPhone);
    const pickupPoint = sanitizeText(body.pickupPoint, 160);
    const channel = String(body.channel || 'card') as PaymentChannel;
    const paymentOption: PaymentOption = body.paymentOption === 'full' ? 'full' : 'deposit';

    const guests = Number(body.guests);
    if (!tourId || !tourTitle || !guestName || whatsappPhone.length < 7 || !pickupPoint) {
      res.status(400).json({error: 'Please complete all guest and tour details before paying.'});
      return;
    }
    if (!Number.isInteger(guests) || guests < 1 || guests > 24) {
      res.status(400).json({error: 'Guest count must be a whole number between 1 and 24.'});
      return;
    }
    if (!ALLOWED_CHANNELS.has(channel)) {
      res.status(400).json({error: 'Unsupported payment channel.'});
      return;
    }
    if (channel !== 'card' && payerPhone.replace(/\D/g, '').length < 8) {
      res.status(400).json({error: 'Enter a valid Eswatini mobile number for wallet payment.'});
      return;
    }

    // Determine authoritative unit pricing
    const canonical = CANONICAL_TOUR_PRICING[tourId];
    const requestedPrice = Number(body.pricePerPerson);
    const requestedDeposit = Number(body.depositPerPerson);

    let pricePerPerson: number;
    let depositPerPerson: number;

    if (canonical) {
      pricePerPerson = canonical.pricePerPerson;
      depositPerPerson = canonical.depositPerPerson;
    } else {
      if (
        !Number.isFinite(requestedPrice) ||
        requestedPrice < 50 ||
        requestedPrice > 500000 ||
        !Number.isFinite(requestedDeposit) ||
        requestedDeposit < 10 ||
        requestedDeposit > requestedPrice
      ) {
        res.status(400).json({error: 'Invalid tour pricing supplied.'});
        return;
      }
      pricePerPerson = Math.round(requestedPrice * 100) / 100;
      depositPerPerson = Math.round(requestedDeposit * 100) / 100;
    }

    const totalCost = Math.round(pricePerPerson * guests * 100) / 100;
    const depositDue = Math.round(depositPerPerson * guests * 100) / 100;
    const balanceDue = Math.max(0, Math.round((totalCost - depositDue) * 100) / 100);
    const chargeAmount = paymentOption === 'full' ? totalCost : depositDue;

    const creds = getEpaynetCredentials();
    if (!creds.configured || !creds.baseUrl) {
      res.status(503).json({
        configured: false,
        setupRequired: true,
        error:
          'ePayNet merchant credentials (EPAYNET_MERCHANT_ID and EPAYNET_API_KEY) are not configured on the server yet.',
        missingSecrets: ['EPAYNET_MERCHANT_ID', 'EPAYNET_API_KEY'],
      });
      return;
    }

    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const reference = `AMA-${Date.now().toString(36).toUpperCase()}-${suffix}`;
    const appOrigin = getSafeAppOrigin(req);
    const returnUrl = `${appOrigin}/?epaynet_ref=${encodeURIComponent(reference)}`;
    const webhookUrl = `${appOrigin}/api/payments/epaynet/webhook`;

    const gatewayEndpoint = new URL('payments/initiate', `${creds.baseUrl.toString().replace(/\/+$/, '')}/`);

    const gatewayPayload = {
      merchantId: creds.merchantId,
      reference,
      amount: chargeAmount,
      currency: 'SZL',
      channel,
      description: `${tourTitle} (${guests} ${guests === 1 ? 'seat' : 'seats'})`,
      customer: {
        name: guestName,
        phone: channel === 'card' ? whatsappPhone : payerPhone,
      },
      returnUrl,
      callbackUrl: webhookUrl,
      metadata: {
        tourId,
        guests,
        paymentOption,
        pickupPoint,
      },
    };

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${creds.apiKey}`,
        'X-Merchant-Id': creds.merchantId,
      };
      if (creds.apiSecret) {
        const signature = crypto
          .createHmac('sha256', creds.apiSecret)
          .update(JSON.stringify(gatewayPayload))
          .digest('hex');
        headers['X-Signature'] = signature;
      }

      const gwResponse = await fetch(gatewayEndpoint.toString(), {
        method: 'POST',
        headers,
        body: JSON.stringify(gatewayPayload),
        signal: AbortSignal.timeout(15000),
      });

      const gwData = (await gwResponse.json().catch(() => ({}))) as Record<string, unknown>;
      if (!gwResponse.ok) {
        const message =
          sanitizeText(gwData.message || gwData.error, 200) ||
          'ePayNet gateway could not initiate this payment right now.';
        res.status(502).json({error: message});
        return;
      }

      const rawCheckoutUrl = gwData.checkoutUrl || gwData.redirectUrl || gwData.paymentUrl;
      const checkoutUrl = isSafeHttpsUrl(rawCheckoutUrl) ? rawCheckoutUrl : undefined;
      const gatewayTransactionId = sanitizeText(
        gwData.transactionId || gwData.id || gwData.paymentId,
        100,
      );
      const status = mapGatewayStatus(gwData.status);

      const now = new Date().toISOString();
      const record: PaymentLedgerRecord = {
        reference,
        tourId,
        tourTitle,
        guestName,
        whatsappPhone,
        guests,
        pickupPoint,
        paymentOption,
        channel,
        currency: 'SZL',
        totalCost,
        depositDue,
        balanceDue,
        chargeAmount,
        status,
        gatewayTransactionId: gatewayTransactionId || undefined,
        checkoutUrl,
        createdAt: now,
        updatedAt: now,
      };
      recordPayment(record);

      res.status(201).json({
        configured: true,
        reference,
        status,
        channel,
        chargeAmount,
        currency: 'SZL',
        checkoutUrl,
        instructions:
          sanitizeText(gwData.instructions || gwData.promptMessage, 240) || undefined,
      });
    } catch {
      res.status(502).json({
        error: 'Unable to reach ePayNet payment gateway. Please try again or use manual MoMo Code 304824.',
      });
    }
  });

  // 3. Check Payment Status (polls ePayNet when still pending)
  app.get('/api/payments/epaynet/status/:reference', async (req: Request, res: Response) => {
    const reference = sanitizeText(req.params.reference, 48).toUpperCase();
    if (!VALID_REF_RE.test(reference)) {
      res.status(400).json({error: 'Invalid payment reference.'});
      return;
    }

    const record = paymentLedger.get(reference);
    if (!record) {
      res.status(404).json({error: 'Payment reference not found.'});
      return;
    }

    const creds = getEpaynetCredentials();
    if (record.status === 'pending' && creds.configured && creds.baseUrl) {
      try {
        const statusEndpoint = new URL(
          `payments/status/${encodeURIComponent(reference)}`,
          `${creds.baseUrl.toString().replace(/\/+$/, '')}/`,
        );
        const gwRes = await fetch(statusEndpoint.toString(), {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${creds.apiKey}`,
            'X-Merchant-Id': creds.merchantId,
          },
          signal: AbortSignal.timeout(10000),
        });
        if (gwRes.ok) {
          const gwData = (await gwRes.json().catch(() => ({}))) as Record<string, unknown>;
          const mapped = mapGatewayStatus(gwData.status);
          if (mapped !== record.status) {
            record.status = mapped;
            record.updatedAt = new Date().toISOString();
          }
        }
      } catch {
        // Keep current status on transient upstream timeout
      }
    }

    res.json({
      reference: record.reference,
      status: record.status,
      channel: record.channel,
      chargeAmount: record.chargeAmount,
      paymentOption: record.paymentOption,
      tourId: record.tourId,
      tourTitle: record.tourTitle,
      guestName: record.guestName,
      whatsappPhone: record.whatsappPhone,
      guests: record.guests,
      pickupPoint: record.pickupPoint,
      totalCost: record.totalCost,
      depositDue: record.depositDue,
      balanceDue: record.balanceDue,
      updatedAt: record.updatedAt,
    });
  });

  // 4. Verified Server-to-Server ePayNet Webhook
  app.post('/api/payments/epaynet/webhook', (req: RawBodyRequest, res: Response) => {
    const creds = getEpaynetCredentials();
    const sigSecret = creds.webhookSecret || creds.apiSecret;

    if (!sigSecret) {
      res.status(503).json({error: 'Webhook signature secret is not configured.'});
      return;
    }

    const providedSig = sanitizeText(
      req.get('x-epaynet-signature') || req.get('x-signature'),
      256,
    );
    if (!providedSig || !req.rawBody) {
      res.status(401).json({error: 'Missing webhook signature.'});
      return;
    }

    const expectedHex = crypto
      .createHmac('sha256', sigSecret)
      .update(req.rawBody)
      .digest('hex');

    const providedClean = providedSig.replace(/^sha256=/i, '');
    const expectedBuf = Buffer.from(expectedHex, 'utf8');
    const providedBuf = Buffer.from(providedClean, 'utf8');

    if (
      expectedBuf.length !== providedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, providedBuf)
    ) {
      res.status(401).json({error: 'Invalid webhook signature.'});
      return;
    }

    const payload = req.body as Record<string, unknown> | undefined;
    const reference = sanitizeText(payload?.reference || payload?.merchantReference, 48).toUpperCase();
    if (!VALID_REF_RE.test(reference)) {
      res.status(400).json({error: 'Invalid reference in webhook payload.'});
      return;
    }

    const existing = paymentLedger.get(reference);
    if (!existing) {
      res.status(404).json({error: 'Unknown payment reference.'});
      return;
    }

    existing.status = mapGatewayStatus(payload?.status);
    existing.gatewayTransactionId =
      sanitizeText(payload?.transactionId, 100) || existing.gatewayTransactionId;
    existing.updatedAt = new Date().toISOString();

    res.json({received: true, reference, status: existing.status});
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
