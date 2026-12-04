import type {IncomingMessage, ServerResponse} from 'node:http';
import {
  getSafeAppOriginFromHeaders,
  initiateEpaynetPayment,
  readRawRequestBody,
} from '../../_lib/epaynet.ts';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({error: 'Method not allowed.'});
    return;
  }

  let parsedBody: Record<string, unknown> | undefined;
  if (req.body && typeof req.body === 'object') {
    parsedBody = req.body as Record<string, unknown>;
  } else {
    try {
      const raw = await readRawRequestBody(req);
      parsedBody = JSON.parse(raw.toString('utf8')) as Record<string, unknown>;
    } catch {
      res.status(400).json({error: 'Invalid JSON request body.'});
      return;
    }
  }

  const appOrigin = getSafeAppOriginFromHeaders(req.headers);
  const result = await initiateEpaynetPayment(parsedBody, appOrigin);
  res.status(result.statusCode).json(result.body);
}
