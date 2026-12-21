import { createAtenasClient, PLANS } from './atenas.mjs';

const origin = 'https://paulovenoy.github.io';
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Cache-Control': 'no-store'
};
const json = (body, status = 200) => Response.json(body, { status, headers });

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    const path = new URL(request.url).pathname;
    if (path === '/api/health') return json({ ok: true, paymentsConfigured: Boolean(env.ATENAS_API_KEY) });
    if (request.headers.get('Origin') && request.headers.get('Origin') !== origin) return json({ ok: false }, 403);
    try {
      if (!env.ATENAS_API_KEY) return json({ ok: false, error: 'Pix em configuração. Tente novamente mais tarde.' }, 503);
      const atenas = createAtenasClient(env.ATENAS_API_KEY);
      if (path === '/api/checkout' && request.method === 'POST') {
        const body = await request.text();
        if (body.length > 4096) return json({ ok: false }, 413);
        const input = JSON.parse(body);
        if (!Object.hasOwn(PLANS, input.planId) || !/^[a-f0-9-]{36}$/.test(input.orderId || '') ||
            !/^[a-f0-9-]{36}$/.test(input.token || '')) return json({ ok: false, error: 'Pedido inválido.' }, 400);
        await env.DB.prepare('INSERT OR IGNORE INTO orders (id, token, plan_id, created_at) VALUES (?, ?, ?, ?)')
          .bind(input.orderId, input.token, input.planId, Date.now()).run();
        const order = await env.DB.prepare('SELECT * FROM orders WHERE id = ? AND token = ?').bind(input.orderId, input.token).first();
        if (!order || order.plan_id !== input.planId) return json({ ok: false }, 409);
        const transaction = await atenas.create({ id: order.id, planId: order.plan_id });
        return json({ ok: true, order: {
          id: order.id, token: order.token, status: transaction.status,
          pixCode: transaction.pix_copia_cola, qrImage: transaction.qr_code_base64,
          expiresAt: transaction.expires_at, planName: PLANS[order.plan_id].name
        } });
      }
      if (path.startsWith('/api/payment-status/') && request.method === 'GET') {
        const id = path.split('/').pop();
        const token = request.headers.get('Authorization')?.replace(/^Bearer /, '');
        const grant = await env.DB.prepare('SELECT id, token, plan_id FROM manual_licenses WHERE id = ? AND token = ? AND active = 1').bind(id, token || '').first();
        if (grant) return json({ ok: true, order: {
          id: grant.id, token: grant.token, status: 'active', vip: true,
          planName: PLANS[grant.plan_id].name
        } });
        const order = await env.DB.prepare('SELECT * FROM orders WHERE id = ? AND token = ?').bind(id, token || '').first();
        if (!order) return json({ ok: false, error: 'Código de acesso inválido.' }, 404);
        if (Date.now() - order.checked_at > 10000) {
          const transaction = await atenas.status({ id: order.id, planId: order.plan_id });
          order.status = transaction.status;
          await env.DB.prepare('UPDATE orders SET status = ?, checked_at = ? WHERE id = ?')
            .bind(order.status, Date.now(), id).run();
        }
        return json({ ok: true, order: {
          id: order.id, token: order.token, status: order.status,
          vip: order.status === 'paid', planName: PLANS[order.plan_id].name
        } });
      }
      return json({ ok: false, error: 'Recurso indisponível.' }, 404);
    } catch {
      return json({ ok: false, error: 'Não foi possível concluir a operação. Tente novamente com o mesmo pedido.' }, 502);
    }
  }
};
