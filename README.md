# Pool Context

Pool Context helps reporters and analysts compare the pools behind a Solana token’s market activity. Search by mint to avoid ticker collisions, compare 24-hour reported volume and current liquidity, then follow the pool account and its owning program in Solana Explorer.

## Run locally

Use Node.js 20 or later. Run `node pool-check.mjs` and open `http://127.0.0.1:8080`. Keyless public APIs require internet access. No account, wallet, signing or API key is needed. The same files can be served from any static host.

[Open the live demo](https://angdav.github.io/pool-context/).

Start with **Trending**, or search for the example mint `NV2RYH954cTJ3ckFUpvfqaQXU4ARqqDH3562nFSpump` to see how liquidity is split across the returned pools. Market results change over time.

## How Coingecko API is used

The [keyless onchain endpoints](https://docs.coingecko.com/docs/keyless-public-api) served through GeckoTerminal provide pool discovery, DEX names, USD liquidity and 24-hour USD volume. Turnover is daily volume divided by current liquidity. The largest-pool share uses the sum of returned liquidity, with coverage limited to the returned page. The app reuses successful snapshots for 90 seconds per tab.

## How Solana is used

The app checks pool addresses in one [`getMultipleAccounts`](https://solana.com/docs/rpc/http/getmultipleaccounts) request at finalized commitment. It displays the response slot, account presence, owning program and explorer links. Account presence does not attest to a pool’s volume, liquidity, or risks. Market and finalized-chain data are retrieved independently.

If live RPC is unavailable, the app uses the checked-in account snapshot for addresses it covers, labels the capture time, and shows the other addresses as unavailable. Market data still loads separately from Coingecko.

## Screenshots

![Trending Solana pools and finalized account evidence](./trending.jpg)

![Pools returned for the example mint and the largest pool's liquidity share](./comparison.jpg)
