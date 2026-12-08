import { NextRequest } from 'next/server';
import { proxyGet, proxyPost } from '../../../lib/central-api-proxy';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  return proxyPost(req, '/api/visa/contribute');
}

export async function GET() {
  return proxyGet('/api/visa/contribute');
}
