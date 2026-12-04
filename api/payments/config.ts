import type {IncomingMessage, ServerResponse} from 'node:http';
import {getPaymentConfigPayload} from '../_lib/epaynet.ts';

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

export default function handler(req: IncomingMessage, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({error: 'Method not allowed.'});
    return;
  }

  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json(getPaymentConfigPayload());
}
