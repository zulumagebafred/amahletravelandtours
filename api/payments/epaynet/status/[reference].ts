import type {IncomingMessage, ServerResponse} from 'node:http';
import {getEpaynetPaymentStatus} from '../../../_lib/epaynet.ts';

interface VercelRequest extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({error: 'Method not allowed.'});
    return;
  }

  const rawRef = req.query?.reference;
  const reference = Array.isArray(rawRef) ? rawRef[0] : rawRef;

  res.setHeader('Cache-Control', 'no-store');
  const result = await getEpaynetPaymentStatus(reference);
  res.status(result.statusCode).json(result.body);
}
