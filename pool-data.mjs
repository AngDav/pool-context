const gecko = 'https://api.geckoterminal.com/api/v2';
const solana = 'https://api.mainnet-beta.solana.com';
export const addressPattern = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

function amount(value) {
  return value == null || value === '' || !Number.isFinite(Number(value)) ? null : Number(value);
}

async function json(url, options) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`${new URL(url).hostname} returned HTTP ${response.status}`);
  return response.json();
}

export async function snapshot(mint) {
  const resource = mint ? `tokens/${mint}/pools` : 'trending_pools';
  const data = await json(`${gecko}/networks/solana/${resource}?include=base_token,quote_token,dex`);
  if (!Array.isArray(data.data)) throw new Error('Market source returned an unexpected format');
  const names = new Map((data.included ?? []).map(item => [item.id, item.attributes.name]));
  const pools = data.data.filter(pool => addressPattern.test(pool.attributes.address));
  const addresses = [...new Set(pools.map(pool => pool.attributes.address))];
  const accounts = new Map();
  let slot = null;
  let accountError = null;
  let accountCapturedAt = null;
  if (addresses.length) {
    try {
      const chain = await json(solana, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getMultipleAccounts',
          params: [addresses, { encoding: 'base64', commitment: 'finalized', dataSlice: { offset: 0, length: 0 } }] }),
      });
      if (!Array.isArray(chain.result?.value) || chain.result.value.length !== addresses.length) {
        throw new Error(chain.error?.message ?? 'Solana RPC returned an unexpected format');
      }
      slot = chain.result.context.slot;
      addresses.forEach((address, index) => accounts.set(address, chain.result.value[index]?.owner ?? null));
    } catch (error) {
      accountError = error.message;
      try {
        const fallbackUrl = new URL('./chain-observations.json?v=2', import.meta.url);
        const recorded = await json(fallbackUrl);
        for (const address of addresses) {
          if (Object.hasOwn(recorded.accounts, address)) accounts.set(address, recorded.accounts[address]);
        }
        if (accounts.size) {
          slot = recorded.slot;
          accountCapturedAt = recorded.capturedAt;
        }
      } catch {
        // Keep the independent market data available if both account sources fail.
      }
    }
  }
  const rows = pools.map(({ attributes: a, relationships: r }) => {
    const base = r.base_token.data.id.replace(/^solana_/, '');
    const quote = r.quote_token.data.id.replace(/^solana_/, '');
    const reserve = amount(a.reserve_in_usd);
    const volume = amount(a.volume_usd?.h24);
    return {
      address: a.address, name: a.name, dex: names.get(r.dex?.data?.id) ?? r.dex?.data?.id ?? 'Unknown',
      base, quote, reserve, volume, turnover: reserve > 0 && volume !== null ? volume / reserve : null,
      price: amount(quote === mint ? a.quote_token_price_usd : a.base_token_price_usd),
      priceChange: amount(a.price_change_percentage?.h24),
      trades: a.transactions?.h24 ?? null, created: a.pool_created_at,
      owner: accounts.get(a.address) ?? null,
      chainStatus: accounts.has(a.address) ? accounts.get(a.address) ? 'Observed' : 'Missing' : 'Unavailable',
    };
  });
  return { fetchedAt: new Date().toISOString(), mint, slot, accountError, accountCapturedAt, rows };
}


