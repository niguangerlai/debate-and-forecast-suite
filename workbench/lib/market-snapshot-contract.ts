export const MARKET_SNAPSHOT_DISCLAIMER =
  "BTC、ETH 仅作为同时点风险偏好代理，不代表、也不得用于推断 FOMC 的决议、措辞或政策路径。";

export type MarketSnapshotStatus = "ok" | "degraded" | "unavailable";

export type MarketAssetSnapshot = {
  symbol: "BTC" | "ETH";
  name: "Bitcoin" | "Ethereum";
  change24hPct: number | null;
  volume24h: number | null;
  quoteCurrency: "USD" | "USDT";
  volumeScope: string;
  sourceName: string;
  sourceUrl: string;
  sourceUpdatedAt: string | null;
};

export type MarketSnapshotFailure = {
  sourceName: string;
  message: string;
};

export type MarketSnapshotSource = {
  name: string;
  url: string;
  role: "primary" | "fallback";
};

export type MarketSnapshot = {
  status: MarketSnapshotStatus;
  capturedAt: string;
  assets: MarketAssetSnapshot[];
  attemptedSources: MarketSnapshotSource[];
  failures: MarketSnapshotFailure[];
  disclaimer: typeof MARKET_SNAPSHOT_DISCLAIMER;
};

const FOMC_TOPIC_PATTERN =
  /沃什|warsh|fomc|联邦公开市场委员会|美联储|联邦储备|federal reserve|(?:^|\W)fed(?:\W|$)|鲍威尔|powell|点阵图|利率决议/i;

export function shouldAttachMarketSnapshot(topic: string) {
  return FOMC_TOPIC_PATTERN.test(topic);
}

export function formatSnapshotTime(value: string | null) {
  if (!value) return "来源未提供";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZoneName: "short",
  }).format(date);
}

export function formatSnapshotChange(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "未取得";
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

export function formatSnapshotVolume(
  value: number | null,
  quoteCurrency: MarketAssetSnapshot["quoteCurrency"],
) {
  if (value === null || !Number.isFinite(value)) return "未取得";
  return `${new Intl.NumberFormat("zh-CN", {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value)} ${quoteCurrency}`;
}

export function marketSnapshotInline(snapshot: MarketSnapshot | null) {
  if (!snapshot || snapshot.status === "unavailable") {
    return "快照未取得；不以估算值替代";
  }
  return snapshot.assets
    .map(
      (asset) =>
        `${asset.symbol} ${formatSnapshotChange(asset.change24hPct)} / 24h 成交额 ${formatSnapshotVolume(asset.volume24h, asset.quoteCurrency)}`,
    )
    .join("；");
}

export function isMarketSnapshot(value: unknown): value is MarketSnapshot {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<MarketSnapshot>;
  return (
    ["ok", "degraded", "unavailable"].includes(String(candidate.status)) &&
    typeof candidate.capturedAt === "string" &&
    Array.isArray(candidate.assets) &&
    candidate.assets.length === 2 &&
    Array.isArray(candidate.attemptedSources) &&
    Array.isArray(candidate.failures) &&
    candidate.disclaimer === MARKET_SNAPSHOT_DISCLAIMER
  );
}
