import type {IncomingMessage, ServerResponse} from 'node:http';
import {processEpaynetWebhook, readRawRequestBody} from '../../_lib/epaynet.ts';

export const config = {
  api: {
    bodyParser: false,
  },
};

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

export default async function handler(req: IncomingMessage, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({error: 'Method not allowed.'});
    return;
  }

  let rawBody: Buffer;
  let parsedBody: Record<string, unknown> | undefined;
  try {
    rawBody = await readRawRequestBody(req);
    parsedBody = JSON.parse(rawBody.toString('utf8')) as Record<string, unknown>;
  } catch {
    res.status(400).json({error: 'Invalid webhook payload.'});
    return;
  }

  const rawSig = req.headers['x-epaynet-signature'] || req.headers['x-signature'];
  const signatureHeader = Array.isArray(rawSig) ? rawSig[0] : rawSig || '';

  const result = processEpaynetWebhook(rawBody, parsedBody, signatureHeader);
  res.status(result.statusCode).json(result.body);
}
