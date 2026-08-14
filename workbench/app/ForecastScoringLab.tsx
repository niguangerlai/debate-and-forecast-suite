export type ScenarioOutcome = "base" | "upside" | "downside";

export type LockedForecast = {
  base: number;
  upside: number;
  downside: number;
  lockedAt: string;
  outcome: ScenarioOutcome | null;
};

type ForecastScoringLabProps = {
  weights: Omit<LockedForecast, "lockedAt" | "outcome">;
  lockedForecast: LockedForecast | null;
  onLock: () => void;
  onOutcome: (outcome: ScenarioOutcome) => void;
  onReset: () => void;
};

const outcomeLabels: Record<ScenarioOutcome, string> = {
  downside: "下行情景",
  base: "基准情景",
  upside: "上行情景",
};

export function calculateScenarioScores(forecast: LockedForecast) {
  if (!forecast.outcome) return null;

  const probabilities: Record<ScenarioOutcome, number> = {
    downside: forecast.downside / 100,
    base: forecast.base / 100,
    upside: forecast.upside / 100,
  };
  const outcomes = (Object.keys(probabilities) as ScenarioOutcome[]).reduce(
    (result, key) => ({ ...result, [key]: key === forecast.outcome ? 1 : 0 }),
    {} as Record<ScenarioOutcome, number>,
  );
  const brier =
    (Object.keys(probabilities) as ScenarioOutcome[]).reduce(
      (sum, key) => sum + (probabilities[key] - outcomes[key]) ** 2,
      0,
    ) / 2;

  const ordered: ScenarioOutcome[] = ["downside", "base", "upside"];
  let forecastCumulative = 0;
  let outcomeCumulative = 0;
  let rankedSum = 0;
  ordered.slice(0, -1).forEach((key) => {
    forecastCumulative += probabilities[key];
    outcomeCumulative += outcomes[key];
    rankedSum += (forecastCumulative - outcomeCumulative) ** 2;
  });

  return {
    brier: brier.toFixed(3),
    rps: (rankedSum / (ordered.length - 1)).toFixed(3),
  };
}

export function ForecastScoringLab({
  weights,
  lockedForecast,
  onLock,
  onOutcome,
  onReset,
}: ForecastScoringLabProps) {
  const scores = lockedForecast ? calculateScenarioScores(lockedForecast) : null;

  return (
    <section className="forecast-scoring" aria-labelledby="forecast-scoring-title">
      <header>
        <div>
          <span>FORECAST EVALUATION</span>
          <h3 id="forecast-scoring-title">先冻结概率，再登记结果</h3>
        </div>
        <p>
          单次得分只能评价这一轮预测，不能证明模型已经校准；校准需要跨多轮、同口径的历史样本。
        </p>
      </header>

      <div className="forecast-lockline">
        <dl aria-label="待冻结情景概率">
          <div><dt>下行</dt><dd>{lockedForecast?.downside ?? weights.downside}%</dd></div>
          <div><dt>基准</dt><dd>{lockedForecast?.base ?? weights.base}%</dd></div>
          <div><dt>上行</dt><dd>{lockedForecast?.upside ?? weights.upside}%</dd></div>
        </dl>
        {!lockedForecast ? (
          <button type="button" className="button primary" onClick={onLock}>
            冻结本轮概率
          </button>
        ) : (
          <button type="button" className="button secondary" onClick={onReset}>
            重新冻结
          </button>
        )}
      </div>

      {lockedForecast ? (
        <div className="forecast-resolution">
          <div className="forecast-outcome-field">
            <label htmlFor="realized-outcome">实际落入的情景</label>
            <select
              id="realized-outcome"
              value={lockedForecast.outcome ?? ""}
              onChange={(event) => onOutcome(event.target.value as ScenarioOutcome)}
            >
              <option value="" disabled>等待结果后选择</option>
              <option value="downside">下行情景</option>
              <option value="base">基准情景</option>
              <option value="upside">上行情景</option>
            </select>
            <small>冻结时间：{new Date(lockedForecast.lockedAt).toLocaleString("zh-CN")}</small>
          </div>

          {scores && lockedForecast.outcome ? (
            <div className="forecast-score-results" aria-live="polite">
              <div>
                <span>Brier</span>
                <strong>{scores.brier}</strong>
                <small>越接近 0 越好</small>
              </div>
              <div>
                <span>RPS</span>
                <strong>{scores.rps}</strong>
                <small>考虑下行—基准—上行的顺序距离</small>
              </div>
              <p>
                已登记结果：{outcomeLabels[lockedForecast.outcome]}。该分数会写入本轮导出账本。
              </p>
            </div>
          ) : (
            <p className="forecast-pending">概率已经锁定；结果发生前保持“尚未结算”。</p>
          )}
        </div>
      ) : (
        <p className="forecast-pending">当前滑块仍可调整，因此暂不计算评分。</p>
      )}
    </section>
  );
}
