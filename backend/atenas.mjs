export const PLANS = Object.freeze({
  start: { name: 'Start Vitalício', cents: 790 },
  pro: { name: 'Pro Vitalício', cents: 1390 },
  plus: { name: 'Carreira Plus Vitalício', cents: 2090 },
  master: { name: 'Studio Master Vitalício', cents: 3490 }
});

export function createAtenasClient(apiKey, request = fetch) {
  if (!apiKey) throw new Error('Atenas Pay ainda não configurada.');

  async function call(path, options = {}) {
    const response = await request(`https://atenaspay.com.br/api/pix/${path}`, {
      ...options,
      headers: { 'x-api-key': apiKey, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(20000)
    });
    if (!response.ok) throw new Error('Não foi possível consultar a Atenas Pay. Tente novamente.');
    return response.json();
  }

  return {
    async create(order) {
      const plan = PLANS[order.planId];
      if (!plan) throw new Error('Plano inválido.');
      const result = await call('create', {
        method: 'POST',
        body: JSON.stringify({
          amount: plan.cents / 100,
          description: `venoyJobs — ${plan.name}`,
          external_id: order.id,
          expiration: 1800,
          reuse_pending: false
        })
      });
      if (!result.success || !result.transaction?.id) {
        throw new Error('A cobrança não foi confirmada pela Atenas Pay.');
      }
      return result.transaction;
    },
    async status(order) {
      const transaction = await call(encodeURIComponent(order.id));
      const plan = PLANS[order.planId];
      if (!plan || transaction.external_id !== order.id ||
          Math.round(Number(transaction.amount) * 100) !== plan.cents) {
        throw new Error('Os dados do pagamento não correspondem ao pedido.');
      }
      if (!['pending', 'paid', 'expired', 'cancelled'].includes(transaction.status)) {
        throw new Error('Status de pagamento desconhecido.');
      }
      return transaction;
    }
  };
}
