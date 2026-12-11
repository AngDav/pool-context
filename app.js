import { addressPattern, snapshot } from './pool-data.mjs?v=2';

const status = document.querySelector('#status');
const results = document.querySelector('#results');
const table = document.querySelector('#pools');
const mint = document.querySelector('#mint');
let latestRequest = 0;
const cache = new Map();
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 });
const usd = value => value === null ? '—' : dollars.format(value);

function link(label, url) {
  const item = document.createElement('a');
  item.textContent = label;
  item.href = url;
  return item;
}

function show(data) {
  const rows = [...data.rows].sort((a, b) => (b.reserve ?? -1) - (a.reserve ?? -1));
  const summary = document.querySelector('#summary');
  summary.replaceChildren();
  if (rows.length) {
    const observed = rows.filter(row => row.chainStatus === 'Observed').length;
    summary.textContent = `${rows.length} pools · ${observed} finalized accounts observed`;
    if (data.mint && rows[0].reserve > 0) {
      const total = rows.reduce((sum, row) => sum + (row.reserve ?? 0), 0);
      summary.append(` · Largest pool holds ${percent.format(rows[0].reserve / total)} of displayed liquidity`);
    }
  }
  table.replaceChildren();
  for (const row of rows) {
    const tr = table.insertRow();
    const name = tr.insertCell();
    name.append(link(row.name, `https://www.geckoterminal.com/solana/pools/${row.address}`));
    const venue = document.createElement('small');
    venue.textContent = row.dex;
    name.append(venue);
    tr.insertCell().textContent = usd(row.reserve);
    tr.insertCell().textContent = usd(row.volume);
    tr.insertCell().textContent = row.turnover === null ? '—' : `${row.turnover.toFixed(2)}×`;
    const account = tr.insertCell();
    account.append(link(row.chainStatus, `https://explorer.solana.com/address/${row.address}`));
    if (row.owner) {
      const program = document.createElement('small');
      program.append(link(`Program ${row.owner.slice(0, 8)}…`, `https://explorer.solana.com/address/${row.owner}`));
      account.append(program);
    }
  }
  status.textContent = rows.length ? `Retrieved ${new Date(data.fetchedAt).toLocaleString()} · ${data.slot === null ? 'Solana slot unavailable' : `Finalized slot ${data.slot.toLocaleString()}`}` : 'The market source returned no matching pools.';
  if (data.accountCapturedAt) status.append(` · Account fallback recorded ${new Date(data.accountCapturedAt).toLocaleString()}`);
  else if (data.accountError) status.append(` · ${data.accountError}`);
  results.hidden = !rows.length;
}

async function load(value) {
  const request = ++latestRequest;
  const address = value.trim();
  results.hidden = true;
  if (address && !addressPattern.test(address)) {
    status.textContent = 'Enter a Solana token mint address.';
    return;
  }
  status.textContent = 'Loading market and account data…';
  try {
    const cached = cache.get(address);
    const data = cached && Date.now() - Date.parse(cached.fetchedAt) < 90000 ? cached : await snapshot(address);
    if (request !== latestRequest) return;
    if (cache.size >= 50) cache.delete(cache.keys().next().value);
    cache.set(address, data);
    show(data);
  } catch (error) {
    if (request === latestRequest) status.textContent = error.message;
  }
}

document.querySelector('#search').addEventListener('submit', event => { event.preventDefault(); load(mint.value); });
document.querySelector('#trending').addEventListener('click', () => { mint.value = ''; load(''); });
load('');
