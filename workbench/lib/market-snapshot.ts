import {
  MARKET_SNAPSHOT_DISCLAIMER,
  type MarketAssetSnapshot,
  type MarketSnapshot,
  type MarketSnapshotFailure,
} from "./market-snapshot-contract";

const COINGECKO_URL =
  "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin%2Cethereum&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true&include_last_updated_at=true";
const BINANCE_URL =
  "https://api.binance.com/api/v3/ticker/24hr?symbols=%5B%22BTCUSDT%22%2C%22ETHUSDT%22%5D";
const REQUEST_TIMEOUT_MS = 6_000;
const ATTEMPTED_SOURCES = [
  { name: "CoinGecko Simple Price", url: COINGECKO_URL, role: "primary" },
  { name: "Binance Spot 24hr Ticker", url: BINANCE_URL, role: "fallback" },
] as const;

type FetchLike = typeof fetch;

type CoinGeckoAsset = {
  usd?: unknown;
  usd_24h_change?: unknown;
  usd_24h_vol?: unknown;
  last_updated_at?: unknown;
};

type BinanceTicker = {
  symbol?: unknown;
  priceChangePercent?: unknown;
  quoteVolume?: unknown;
  closeTime?: unknown;
};

function finiteNumber(value: unknown) {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : null;
}

function isoFromUnixSeconds(value: unknown) {
  const seconds = finiteNumber(value);
  return seconds === null ? null : new Date(seconds * 1_000).toISOString();
}

function isoFromUnixMilliseconds(value: unknown) {
  const milliseconds = finiteNumber(value);
  return milliseconds === null ? null : new Date(milliseconds).toISOString();
}

async function fetchJson(fetchImpl: FetchLike, url: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetchImpl(url, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as unknown;
  } finally {
    clearTimeout(timeout);
  }
}

function assertCompleteAssets(assets: MarketAssetSnapshot[]) {
  if (
    assets.length !== 2 ||
    assets.some(
      (asset) => asset.change24hPct === null || asset.volume24h === null,
    )
  ) {
    throw new Error("返回值缺少 BTC/ETH 的 24h 涨跌或成交额");
  }
  return assets;
}

function parseCoinGecko(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    throw new Error("返回值不是对象");
  }
  const record = payload as Record<string, CoinGeckoAsset>;
  const definitions = [
    ["bitcoin", "BTC", "Bitcoin"],
    ["ethereum", "ETH", "Ethereum"],
  ] as const;

  return assertCompleteAssets(
    definitions.map(([id, symbol, name]) => {
      const value = record[id] ?? {};
      return {
        symbol,
        name,
        change24hPct: finiteNumber(value.usd_24h_change),
        volume24h: finiteNumber(value.usd_24h_vol),
        quoteCurrency: "USD",
        volumeScope: "CoinGecko 跨交易所聚合",
        sourceName: "CoinGecko Simple Price",
        sourceUrl: COINGECKO_URL,
        sourceUpdatedAt: isoFromUnixSeconds(value.last_updated_at),
      };
    }),
  );
}

function parseBinance(payload: unknown) {
  if (!Array.isArray(payload)) throw new Error("返回值不是数组");
  const bySymbol = new Map(
    (payload as BinanceTicker[]).map((item) => [String(item.symbol), item]),
  );
  const definitions = [
    ["BTCUSDT", "BTC", "Bitcoin"],
    ["ETHUSDT", "ETH", "Ethereum"],
  ] as const;

  return assertCompleteAssets(
    definitions.map(([pair, symbol, name]) => {
      const value = bySymbol.get(pair) ?? {};
      return {
        symbol,
        name,
        change24hPct: finiteNumber(value.priceChangePercent),
        volume24h: finiteNumber(value.quoteVolume),
        quoteCurrency: "USDT",
        volumeScope: `Binance 现货 ${pair}`,
        sourceName: "Binance Spot 24hr Ticker",
        sourceUrl: BINANCE_URL,
        sourceUpdatedAt: isoFromUnixMilliseconds(value.closeTime),
      };
    }),
  );
}

function failure(sourceName: string, error: unknown): MarketSnapshotFailure {
  const message = error instanceof Error ? error.message : "未知采集错误";
  return {
    sourceName,
    message:
      error instanceof Error && error.name === "AbortError"
        ? "请求超时"
        : message,
  };
}

function unavailableAssets(): MarketAssetSnapshot[] {
  return ([
    ["BTC", "Bitcoin"],
    ["ETH", "Ethereum"],
  ] as const).map(([symbol, name]) => ({
    symbol,
    name,
    change24hPct: null,
    volume24h: null,
    quoteCurrency: "USD",
    volumeScope: "未取得",
    sourceName: "未取得",
    sourceUrl: COINGECKO_URL,
    sourceUpdatedAt: null,
  }));
}

export async function collectMarketSnapshot(
  fetchImpl: FetchLike = fetch,
): Promise<MarketSnapshot> {
  const failures: MarketSnapshotFailure[] = [];

  try {
    const payload = await fetchJson(fetchImpl, COINGECKO_URL);
    return {
      status: "ok",
      capturedAt: new Date().toISOString(),
      assets: parseCoinGecko(payload),
      attemptedSources: [...ATTEMPTED_SOURCES],
      failures,
      disclaimer: MARKET_SNAPSHOT_DISCLAIMER,
    };
  } catch (error) {
    failures.push(failure("CoinGecko Simple Price", error));
  }

  try {
    const payload = await fetchJson(fetchImpl, BINANCE_URL);
    return {
      status: "degraded",
      capturedAt: new Date().toISOString(),
      assets: parseBinance(payload),
      attemptedSources: [...ATTEMPTED_SOURCES],
      failures,
      disclaimer: MARKET_SNAPSHOT_DISCLAIMER,
    };
  } catch (error) {
    failures.push(failure("Binance Spot 24hr Ticker", error));
  }

  return {
    status: "unavailable",
    capturedAt: new Date().toISOString(),
    assets: unavailableAssets(),
    attemptedSources: [...ATTEMPTED_SOURCES],
    failures,
    disclaimer: MARKET_SNAPSHOT_DISCLAIMER,
  };
}
