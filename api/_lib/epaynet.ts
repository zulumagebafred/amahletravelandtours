import crypto from 'node:crypto';
import type {IncomingMessage} from 'node:http';

export type PaymentChannel = 'card' | 'momo' | 'emali' | 'unayo';
export type PaymentOption = 'deposit' | 'full';
export type GatewayPaymentStatus = 'pending' | 'paid' | 'failed' | 'expired';

export interface PaymentLedgerRecord {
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

export interface HttpResult {
  statusCode: number;
  body: Record<string, unknown>;
}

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

export function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

export function normalizePhone(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[^\d+\-\s()]/g, '').trim().slice(0, 24);
}

export function getSafeGatewayBaseUrl(): URL | null {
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

export function isSafeHttpsUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getSafeAppOriginFromHeaders(
  headers: Record<string, string | string[] | undefined>,
  fallbackPort = 3000,
): string {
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

  const vercelUrl = (process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || '').trim();
  if (vercelUrl) {
    const candidate = vercelUrl.startsWith('http') ? vercelUrl : `https://${vercelUrl}`;
    try {
      const parsed = new URL(candidate);
      return parsed.origin;
    } catch {
      // Fallback below
    }
  }

  const xHost = headers['x-forwarded-host'];
  const hostHdr = headers.host;
  const rawHost =
    (Array.isArray(xHost) ? xHost[0] : xHost) ||
    (Array.isArray(hostHdr) ? hostHdr[0] : hostHdr) ||
    `localhost:${fallbackPort}`;
  const firstHost = rawHost.split(',')[0].trim();
  const cleanHost = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(firstHost)
    ? firstHost
    : `localhost:${fallbackPort}`;

  const xProto = headers['x-forwarded-proto'];
  const rawProto = (Array.isArray(xProto) ? xProto[0] : xProto) || 'https';
  const proto = rawProto.split(',')[0].trim() === 'http' ? 'http' : 'https';
  return `${proto}://${cleanHost}`;
}

export function getEpaynetCredentials() {
  const merchantId = (process.env.EPAYNET_MERCHANT_ID || '').trim();
  const apiKey = (process.env.EPAYNET_API_KEY || '').trim();
  const apiSecret = (process.env.EPAYNET_API_SECRET || '').trim();
  const webhookSecret = (process.env.EPAYNET_WEBHOOK_SECRET || '').trim();
  const baseUrl = getSafeGatewayBaseUrl();

  const configured = Boolean(merchantId && apiKey && baseUrl);
  return {merchantId, apiKey, apiSecret, webhookSecret, baseUrl, configured};
}

export function mapGatewayStatus(rawStatus: unknown): GatewayPaymentStatus {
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

export function getPaymentConfigPayload(): Record<string, unknown> {
  const creds = getEpaynetCredentials();
  return {
    epaynetConfigured: creds.configured,
    currency: 'SZL',
    channels: [
      {id: 'card', label: 'Visa / Mastercard', feeNote: 'Approx. 2% (capped at E20.00)'},
      {id: 'momo', label: 'MTN MoMo Push', feeNote: 'Instant mobile PIN prompt'},
      {id: 'emali', label: 'eMali Wallet', feeNote: 'Eswatini mobile wallet'},
      {id: 'unayo', label: 'Unayo', feeNote: 'Standard Bank Eswatini'},
    ],
  };
}

export async function initiateEpaynetPayment(
  body: Record<string, unknown> | undefined,
  appOrigin: string,
): Promise<HttpResult> {
  if (!body || typeof body !== 'object') {
    return {statusCode: 400, body: {error: 'Invalid request body.'}};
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
    return {
      statusCode: 400,
      body: {error: 'Please complete all guest and tour details before paying.'},
    };
  }
  if (!Number.isInteger(guests) || guests < 1 || guests > 24) {
    return {
      statusCode: 400,
      body: {error: 'Guest count must be a whole number between 1 and 24.'},
    };
  }
  if (!ALLOWED_CHANNELS.has(channel)) {
    return {statusCode: 400, body: {error: 'Unsupported payment channel.'}};
  }
  if (channel !== 'card' && payerPhone.replace(/\D/g, '').length < 8) {
    return {
      statusCode: 400,
      body: {error: 'Enter a valid Eswatini mobile number for wallet payment.'},
    };
  }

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
      return {statusCode: 400, body: {error: 'Invalid tour pricing supplied.'}};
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
    return {
      statusCode: 503,
      body: {
        configured: false,
        setupRequired: true,
        error:
          'ePayNet merchant credentials (EPAYNET_MERCHANT_ID and EPAYNET_API_KEY) are not configured on the server yet.',
        missingSecrets: ['EPAYNET_MERCHANT_ID', 'EPAYNET_API_KEY'],
      },
    };
  }

  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  const reference = `AMA-${Date.now().toString(36).toUpperCase()}-${suffix}`;
  const returnUrl = `${appOrigin}/?epaynet_ref=${encodeURIComponent(reference)}`;
  const webhookUrl = `${appOrigin}/api/payments/epaynet/webhook`;

  const gatewayEndpoint = new URL(
    'payments/initiate',
    `${creds.baseUrl.toString().replace(/\/+$/, '')}/`,
  );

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
      return {statusCode: 502, body: {error: message}};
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

    return {
      statusCode: 201,
      body: {
        configured: true,
        reference,
        status,
        channel,
        chargeAmount,
        currency: 'SZL',
        checkoutUrl,
        instructions:
          sanitizeText(gwData.instructions || gwData.promptMessage, 240) || undefined,
      },
    };
  } catch {
    return {
      statusCode: 502,
      body: {
        error:
          'Unable to reach ePayNet payment gateway. Please try again or use manual MoMo Code 304824.',
      },
    };
  }
}

export async function getEpaynetPaymentStatus(rawReference: unknown): Promise<HttpResult> {
  const reference = sanitizeText(rawReference, 48).toUpperCase();
  if (!VALID_REF_RE.test(reference)) {
    return {statusCode: 400, body: {error: 'Invalid payment reference.'}};
  }

  const record = paymentLedger.get(reference);
  const creds = getEpaynetCredentials();

  // In stateless serverless environments (such as Vercel), query ePayNet directly
  // when local memory doesn't hold the reference or while status is still pending.
  if (creds.configured && creds.baseUrl && (!record || record.status === 'pending')) {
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
        if (record) {
          if (mapped !== record.status) {
            record.status = mapped;
            record.updatedAt = new Date().toISOString();
          }
        } else {
          return {
            statusCode: 200,
            body: {
              reference,
              status: mapped,
              updatedAt: new Date().toISOString(),
            },
          };
        }
      }
    } catch {
      // Keep current record status on transient upstream timeout
    }
  }

  if (!record) {
    return {statusCode: 404, body: {error: 'Payment reference not found.'}};
  }

  return {
    statusCode: 200,
    body: {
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
    },
  };
}

export function processEpaynetWebhook(
  rawBody: Buffer | undefined,
  parsedBody: Record<string, unknown> | undefined,
  signatureHeader: string,
): HttpResult {
  const creds = getEpaynetCredentials();
  const sigSecret = creds.webhookSecret || creds.apiSecret;

  if (!sigSecret) {
    return {statusCode: 503, body: {error: 'Webhook signature secret is not configured.'}};
  }

  const providedSig = sanitizeText(signatureHeader, 256);
  if (!providedSig || !rawBody) {
    return {statusCode: 401, body: {error: 'Missing webhook signature.'}};
  }

  const expectedHex = crypto.createHmac('sha256', sigSecret).update(rawBody).digest('hex');
  const providedClean = providedSig.replace(/^sha256=/i, '');
  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const providedBuf = Buffer.from(providedClean, 'utf8');

  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return {statusCode: 401, body: {error: 'Invalid webhook signature.'}};
  }

  const reference = sanitizeText(
    parsedBody?.reference || parsedBody?.merchantReference,
    48,
  ).toUpperCase();
  if (!VALID_REF_RE.test(reference)) {
    return {statusCode: 400, body: {error: 'Invalid reference in webhook payload.'}};
  }

  const existing = paymentLedger.get(reference);
  const nextStatus = mapGatewayStatus(parsedBody?.status);
  if (existing) {
    existing.status = nextStatus;
    existing.gatewayTransactionId =
      sanitizeText(parsedBody?.transactionId, 100) || existing.gatewayTransactionId;
    existing.updatedAt = new Date().toISOString();
  }

  return {statusCode: 200, body: {received: true, reference, status: nextStatus}};
}

export async function readRawRequestBody(req: IncomingMessage, maxBytes = 65536): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
    total += buf.length;
    if (total > maxBytes) {
      throw new Error('Payload too large');
    }
    chunks.push(buf);
  }
  return Buffer.concat(chunks);
}
