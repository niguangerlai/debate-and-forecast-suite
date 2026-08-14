import {
  MARKET_SNAPSHOT_DISCLAIMER,
  formatSnapshotChange,
  formatSnapshotTime,
  formatSnapshotVolume,
  marketSnapshotInline,
  type MarketSnapshot,
} from "@/lib/market-snapshot-contract";

export type MarketSnapshotLoadState = "idle" | "loading" | "ready" | "error";

function snapshotStatusLabel(snapshot: MarketSnapshot | null) {
  if (!snapshot) return "等待采集";
  if (snapshot.status === "ok") return "主源正常";
  if (snapshot.status === "degraded") return "已切换备用源";
  return "采集不可用";
}

export function MarketSnapshotPanel({
  snapshot,
  state,
  onRefresh,
}: {
  snapshot: MarketSnapshot | null;
  state: MarketSnapshotLoadState;
  onRefresh: () => void;
}) {
  const isPending = state === "idle" || state === "loading";
  const isUnavailable = state === "error" || snapshot?.status === "unavailable";

  return (
    <section
      className="market-snapshot"
      aria-labelledby="market-snapshot-title"
      data-status={snapshot?.status ?? state}
    >
      <header>
        <div>
          <span>MARKET PRICING SNAPSHOT</span>
          <h3 id="market-snapshot-title">市场定价快照</h3>
        </div>
        <div className="market-snapshot-status">
          <strong>{snapshotStatusLabel(snapshot)}</strong>
          <button
            type="button"
            className="button secondary"
            onClick={onRefresh}
            disabled={state === "loading"}
          >
            {state === "loading" ? "采集中…" : "刷新快照"}
          </button>
        </div>
      </header>

      {isPending ? (
        <p className="market-snapshot-empty" role="status">
          正在采集 BTC、ETH 的 24 小时涨跌与成交额；等待期间不改变任何情景权重或路径。
        </p>
      ) : isUnavailable ? (
        <p className="market-snapshot-empty" role="status">
          实时源均未返回完整数据。本轮保留“不可用”状态，不用缓存、估算值或模型生成值补齐。
        </p>
      ) : (
        <div className="market-asset-grid">
          {snapshot?.assets.map((asset) => (
            <article key={asset.symbol} className="market-asset-card">
              <div>
                <strong>{asset.symbol}</strong>
                <span>{asset.name}</span>
              </div>
              <dl>
                <div>
                  <dt>24h 涨跌</dt>
                  <dd data-direction={(asset.change24hPct ?? 0) >= 0 ? "up" : "down"}>
                    {formatSnapshotChange(asset.change24hPct)}
                  </dd>
                </div>
                <div>
                  <dt>24h 成交额</dt>
                  <dd>{formatSnapshotVolume(asset.volume24h, asset.quoteCurrency)}</dd>
                </div>
              </dl>
              <p>{asset.volumeScope}</p>
              <small>源更新时间：{formatSnapshotTime(asset.sourceUpdatedAt)}</small>
            </article>
          ))}
        </div>
      )}

      <footer>
        <div>
          <strong>采集时间</strong>
          <span>{snapshot ? formatSnapshotTime(snapshot.capturedAt) : "尚未完成"}</span>
        </div>
        {snapshot?.attemptedSources.map((source) => (
          <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
            {source.role === "primary" ? "主源" : "备用"} · {source.name}
          </a>
        ))}
        {snapshot?.failures.map((item) => (
          <span className="market-source-failure" key={`${item.sourceName}-${item.message}`}>
            {item.sourceName}：{item.message}
          </span>
        ))}
      </footer>

      <p className="market-proxy-warning">{MARKET_SNAPSHOT_DISCLAIMER}</p>
    </section>
  );
}

export function ScenarioMarketSnapshot({
  snapshot,
  state,
}: {
  snapshot: MarketSnapshot | null;
  state: MarketSnapshotLoadState;
}) {
  const isReady = state === "ready" && snapshot;
  return (
    <aside
      className="scenario-market-snapshot"
      data-status={snapshot?.status ?? state}
      aria-label="本情景共用的市场定价快照"
    >
      <strong>共同市场快照 · 仅作风险偏好代理</strong>
      <p>
        {isReady
          ? marketSnapshotInline(snapshot)
          : state === "error"
            ? "采集失败；不以估算值替代"
            : "正在采集；不影响本情景逻辑"}
      </p>
      <small>
        {snapshot ? `采集 ${formatSnapshotTime(snapshot.capturedAt)}。` : ""}
        未参与情景概率、触发器或失效条件计算。
      </small>
    </aside>
  );
}
