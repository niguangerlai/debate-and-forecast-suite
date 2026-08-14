"use client";

import Image from "next/image";
import {
  CSSProperties,
  FormEvent,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  buildTurns,
  selectPanel,
  type Role,
  type Stage,
} from "@/lib/debate-engine";
import {
  reportToTopicProfile,
  type DeepDebateResponse,
} from "@/lib/debate-contract";
import {
  MARKET_SNAPSHOT_DISCLAIMER,
  formatSnapshotChange,
  formatSnapshotTime,
  formatSnapshotVolume,
  isMarketSnapshot,
  marketSnapshotInline,
  shouldAttachMarketSnapshot,
  type MarketSnapshot,
} from "@/lib/market-snapshot-contract";
import {
  MarketSnapshotPanel,
  ScenarioMarketSnapshot,
  type MarketSnapshotLoadState,
} from "./MarketSnapshot";
import { CouncilDiagnostics } from "./CouncilDiagnostics";
import {
  ForecastScoringLab,
  calculateScenarioScores,
  type LockedForecast,
  type ScenarioOutcome,
} from "./ForecastScoringLab";

type View = "debate" | "audit" | "scenario" | "report";
type EngineMode = "rules" | "ai";
type DeepRunState = "idle" | "loading" | "success" | "error";
type ClaimStatus =
  | "confirmed"
  | "partially_confirmed"
  | "contradicted"
  | "not_yet_verifiable"
  | "not_falsifiable"
  | "premise_changed";

type Claim = {
  id: string;
  text: string;
  window: string;
  status: ClaimStatus;
  lesson: string;
};

const stageOrder: Stage[] = ["opening", "challenge", "rebuttal", "convergence"];

const stageLabels: Record<Stage, string> = {
  opening: "开场",
  challenge: "质询",
  rebuttal: "反驳",
  convergence: "让步与收敛",
};

const statusLabels: Record<ClaimStatus, string> = {
  confirmed: "已验证",
  partially_confirmed: "部分验证",
  contradicted: "已证伪",
  not_yet_verifiable: "尚未验证",
  not_falsifiable: "不可证伪",
  premise_changed: "前提已改变",
};

const scenarioOutcomeLabels: Record<ScenarioOutcome, string> = {
  downside: "下行情景",
  base: "基准情景",
  upside: "上行情景",
};

function statusScenarioLabel(outcome: ScenarioOutcome) {
  return scenarioOutcomeLabels[outcome];
}

const initialClaims: Claim[] = [
  {
    id: "P1",
    text: "反弹首先由估值与仓位修复推动，而不是盈利上修。",
    window: "事件后 1–3 个交易日",
    status: "partially_confirmed",
    lesson: "方向命中，但没有预先定义板块广度的确认阈值。",
  },
  {
    id: "P2",
    text: "若长端实际利率继续上行，高久期 AI 基建将失去相对强势。",
    window: "条件触发后 1 周",
    status: "not_yet_verifiable",
    lesson: "条件分支尚未触发，不能计入对错。",
  },
  {
    id: "P3",
    text: "行情若健康，将从核心芯片扩散至电力、网络与散热链。",
    window: "2–4 周",
    status: "confirmed",
    lesson: "跨子行业扩散比单一龙头上涨更有验证力。",
  },
  {
    id: "P4",
    text: "单日大反弹足以确认中期趋势已经反转。",
    window: "反弹当日",
    status: "contradicted",
    lesson: "把价格冲击误当成趋势确认；必须等待广度和基本面。",
  },
];

function Persona({
  role,
  size = "standard",
}: {
  role: Role;
  size?: "compact" | "standard" | "portrait";
}) {
  return (
    <span
      className="persona"
      data-size={size}
      aria-hidden="true"
    >
      <Image src={role.portrait} alt="" width={320} height={320} unoptimized />
      <span>{role.mark}</span>
    </span>
  );
}

function seatStyle(index: number, total: number): CSSProperties {
  const angle = (index / total) * Math.PI * 2 - Math.PI / 2;
  return {
    "--seat-x": `${Math.cos(angle) * 40}%`,
    "--seat-y": `${Math.sin(angle) * 39}%`,
  } as CSSProperties;
}

function downloadText(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

const initialTopic =
  "FOMC 之后，AI 基建反弹是新一轮趋势，还是仓位与流动性修复？";
const initialPanel = selectPanel(initialTopic);

export function DebateWorkbench() {
  const [draftTopic, setDraftTopic] = useState(initialTopic);
  const [topic, setTopic] = useState(initialTopic);
  const [focusedRoleId, setFocusedRoleId] = useState(initialPanel.roles[0].id);
  const [selectionRevision, setSelectionRevision] = useState(1);
  const [view, setView] = useState<View>("debate");
  const [activeTurnIndex, setActiveTurnIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [claims, setClaims] = useState<Claim[]>(initialClaims);
  const [newClaim, setNewClaim] = useState("");
  const [baseWeight, setBaseWeight] = useState(55);
  const [upsideWeight, setUpsideWeight] = useState(25);
  const [copyState, setCopyState] = useState<"idle" | "success" | "error">("idle");
  const [engineMode, setEngineMode] = useState<EngineMode>("rules");
  const [deepRunState, setDeepRunState] = useState<DeepRunState>("idle");
  const [deepRunMessage, setDeepRunMessage] = useState("");
  const [deepResult, setDeepResult] = useState<DeepDebateResponse | null>(null);
  const [marketSnapshotRevision, setMarketSnapshotRevision] = useState(0);
  const [marketSnapshotResult, setMarketSnapshotResult] = useState<{
    key: string;
    snapshot: MarketSnapshot | null;
    state: MarketSnapshotLoadState;
  }>({ key: "", snapshot: null, state: "idle" });
  const [lockedForecast, setLockedForecast] = useState<LockedForecast | null>(null);
  const [counterfactual, setCounterfactual] = useState("");
  const [counterfactualMessage, setCounterfactualMessage] = useState("");
  const activeDeepResult = engineMode === "ai" ? deepResult : null;

  const downsideWeight = 100 - baseWeight - upsideWeight;
  const panel = useMemo(() => selectPanel(topic), [topic]);
  const marketSnapshotApplies = useMemo(
    () => shouldAttachMarketSnapshot(topic),
    [topic],
  );
  const marketSnapshotKey = `${marketSnapshotRevision}:${topic}`;
  const marketSnapshot =
    marketSnapshotApplies && marketSnapshotResult.key === marketSnapshotKey
      ? marketSnapshotResult.snapshot
      : null;
  const marketSnapshotState: MarketSnapshotLoadState = !marketSnapshotApplies
    ? "idle"
    : marketSnapshotResult.key === marketSnapshotKey
      ? marketSnapshotResult.state
      : "loading";
  const roles = panel.roles;
  const profile = useMemo(
    () =>
      activeDeepResult?.report.topic === topic
        ? reportToTopicProfile(activeDeepResult.report, panel.profile)
        : panel.profile,
    [activeDeepResult, panel.profile, topic],
  );
  const ruleTurns = useMemo(
    () => buildTurns(topic, roles, panel.profile),
    [panel.profile, roles, topic],
  );
  const turns =
    activeDeepResult?.report.topic === topic
      ? activeDeepResult.report.turns
      : ruleTurns;
  const activeTurn = turns[Math.min(activeTurnIndex, turns.length - 1)];
  const stageIndex = stageOrder.indexOf(activeTurn.stage);
  const visibleTurns = turns.slice(0, activeTurnIndex + 1);
  const activeRole =
    roles.find((role) => role.id === activeTurn.roleId) ?? roles[0];
  const focusedRole =
    roles.find((role) => role.id === focusedRoleId) ?? roles[0];
  const replyRole = roles.find((role) => role.id === activeTurn.replyTo);
  const concessionCount = visibleTurns.filter((turn) => turn.concession).length;

  const secretaryBrief = useMemo(() => {
    if (activeTurn.stage === "opening") {
      return {
        headline: "正在登记各方前提与选角依据",
        summary: `${activeRole.title}正在陈述因果链。本轮围绕“${profile.axes[0]}”展开，秘书处暂不形成方向结论。`,
        notes: [
          `本轮从候选视角中选出 ${roles.length} 个非重复席位。`,
          `已记录 ${visibleTurns.length}/${turns.length} 条发言。`,
          `核心争议：${profile.axes[1] ?? profile.axes[0]}。`,
        ],
      };
    }
    if (activeTurn.stage === "challenge") {
      return {
        headline: "争议轴已经显性化",
        summary: `${activeRole.title}正在质询${replyRole ? `“${replyRole.title}”` : "前一项判断"}。秘书处要求双方统一时间窗口与证据口径。`,
        notes: [
          `方向、幅度和时点分别作答：${profile.axes[0]}。`,
          `证据入口：${profile.evidenceItems[0]?.[0] ?? "一级资料"}。`,
          "每项挑战都要留下可复核的证伪信号。",
        ],
      };
    }
    if (activeTurn.stage === "rebuttal") {
      return {
        headline: "让步正在改变原结论",
        summary: `目前出现 ${concessionCount} 项明确让步。秘书处只保留回应了质询、并补充验证条件的观点。`,
        notes: [
          "已区分需求、供给与价格受益。",
          "未回应的争议继续列为未决。",
          "下一步：把剩余分歧写入情景分支。",
        ],
      };
    }
    return {
      headline: "形成条件性会议纪要",
      summary: profile.verdict,
      notes: [
        `基准 ${baseWeight}% · 上行 ${upsideWeight}% · 下行 ${downsideWeight}%`,
        `共同门槛：${profile.commonGround[0]}`,
        `保留分歧：${profile.disputes[0]}`,
      ],
    };
  }, [
    activeRole.title,
    activeTurn.stage,
    baseWeight,
    concessionCount,
    downsideWeight,
    replyRole,
    profile,
    roles.length,
    turns.length,
    upsideWeight,
    visibleTurns.length,
  ]);

  useEffect(() => {
    if (!marketSnapshotApplies) return;

    const controller = new AbortController();
    let active = true;

    void (async () => {
      try {
        const response = await fetch("/api/market-snapshot", {
          cache: "no-store",
          signal: controller.signal,
        });
        const payload = (await response.json()) as unknown;
        if (!response.ok || !isMarketSnapshot(payload)) {
          throw new Error("市场快照接口未返回有效数据");
        }
        if (!active) return;
        setMarketSnapshotResult({
          key: marketSnapshotKey,
          snapshot: payload,
          state: "ready",
        });
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        setMarketSnapshotResult({
          key: marketSnapshotKey,
          snapshot: null,
          state: "error",
        });
        console.warn("Market snapshot unavailable", error);
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [marketSnapshotApplies, marketSnapshotKey]);

  useEffect(() => {
    if (!isPlaying) return;
    if (activeTurnIndex >= turns.length - 1) return;
    const nextIndex = Math.min(activeTurnIndex + 1, turns.length - 1);
    const timer = window.setTimeout(() => {
      setActiveTurnIndex(nextIndex);
      setFocusedRoleId(turns[nextIndex].roleId);
      if (nextIndex >= turns.length - 1) setIsPlaying(false);
    }, 4600);
    return () => window.clearTimeout(timer);
  }, [activeTurnIndex, isPlaying, turns]);

  const resolvedClaims = claims.filter(
    (claim) =>
      claim.status === "confirmed" ||
      claim.status === "partially_confirmed" ||
      claim.status === "contradicted",
  );
  const resolvedPoints = resolvedClaims.reduce((sum, claim) => {
    if (claim.status === "confirmed") return sum + 1;
    if (claim.status === "partially_confirmed") return sum + 0.5;
    return sum;
  }, 0);
  const resolvedAccuracy = resolvedClaims.length
    ? Math.round((resolvedPoints / resolvedClaims.length) * 100)
    : 0;
  const coverage = claims.length
    ? Math.round((resolvedClaims.length / claims.length) * 100)
    : 0;

  const report = useMemo(() => {
    const forecastScores = lockedForecast
      ? calculateScenarioScores(lockedForecast)
      : null;
    const deepArguments = new Map(
      (activeDeepResult?.report.roleArguments ?? []).map((item) => [item.roleId, item]),
    );
    const roleLines = roles
      .map((role) => {
        const argument = deepArguments.get(role.id);
        return argument
          ? `- ${role.title}（置信度 ${argument.confidence}%）：${argument.thesis}\n  - 机制：${argument.mechanism}\n  - 质询：${argument.challenge}\n  - 让步：${argument.concession}\n  - 监控：${argument.watchSignals.join("；")}`
          : `- ${role.title}：${role.selectionReason}。观察 ${role.lens}；监控 ${role.signal}`;
      })
      .join("\n");
    const turnLines = turns
      .map((turn) => {
        const role = roles.find((item) => item.id === turn.roleId);
        const reply = roles.find((item) => item.id === turn.replyTo);
        return `- [${stageLabels[turn.stage]}] ${role?.title ?? turn.roleId}${reply ? ` → ${reply.title}` : ""}：${turn.text}${turn.concession ? `\n  - 修订：${turn.concession}` : ""}`;
      })
      .join("\n");
    const claimLines = claims
      .map(
        (claim) =>
          `- ${claim.id} [${statusLabels[claim.status]}] ${claim.text} — ${claim.lesson}`,
      )
      .join("\n");
    const sourceLines = activeDeepResult?.citations.length
      ? activeDeepResult.citations
          .map((source) => `- [${source.title}](${source.url}) — ${source.supports}`)
          .join("\n")
      : "- 当前没有实时检索来源；不要把规则引擎输出当成已验证事实。";
    const modeLine = activeDeepResult
      ? `AI 深度推演 · ${activeDeepResult.model} · ${activeDeepResult.grounded ? "已获得可点击检索引用" : "未获得检索引用"}`
      : "规则推演 · 本地议题识别与角色规则引擎";
    const scoringSection = lockedForecast
      ? `## 概率评分

- 冻结时间：${lockedForecast.lockedAt}
- 冻结概率：下行 ${lockedForecast.downside}% · 基准 ${lockedForecast.base}% · 上行 ${lockedForecast.upside}%
- 实际结果：${lockedForecast.outcome ? statusScenarioLabel(lockedForecast.outcome) : "尚未结算"}
${forecastScores ? `- Brier：${forecastScores.brier}\n- RPS：${forecastScores.rps}` : "- 评分：等待实际结果"}

> 单次得分不能证明预测系统已经校准；需要跨多轮、同口径样本评估。
`
      : "";
    const marketContext = marketSnapshotInline(marketSnapshot);
    const marketScenarioLine = marketSnapshotApplies
      ? `\n  - 同时点市场快照（仅作风险偏好代理）：${marketContext}；未参与本情景的概率、触发器或失效条件计算。`
      : "";
    const marketReportSection = marketSnapshotApplies
      ? marketSnapshotState === "ready" && marketSnapshot
        ? `## 市场定价快照（仅作风险偏好代理）

- 采集时间：${formatSnapshotTime(marketSnapshot.capturedAt)}
- 采集状态：${marketSnapshot.status === "ok" ? "主源正常" : marketSnapshot.status === "degraded" ? "主源失败，已切换备用源" : "全部来源不可用"}
${marketSnapshot.assets
  .map(
    (asset) =>
      `- ${asset.symbol}：24h 涨跌 ${formatSnapshotChange(asset.change24hPct)}；24h 成交额 ${formatSnapshotVolume(asset.volume24h, asset.quoteCurrency)}（${asset.volumeScope}）；源更新时间 ${formatSnapshotTime(asset.sourceUpdatedAt)}`,
  )
  .join("\n")}

### 数据来源与降级记录

${marketSnapshot.attemptedSources
  .map((source) => {
    const used = marketSnapshot.assets.some(
      (asset) => asset.sourceName === source.name && asset.change24hPct !== null,
    );
    return `- ${source.role === "primary" ? "主源" : "备用源"}：[${source.name}](${source.url})${used ? "（本次采用）" : ""}`;
  })
  .join("\n")}
${
  marketSnapshot.failures.length
    ? marketSnapshot.failures
        .map((item) => `- 失败：${item.sourceName} — ${item.message}`)
        .join("\n")
    : "- 本次没有来源失败。"
}

> ${MARKET_SNAPSHOT_DISCLAIMER}
`
        : `## 市场定价快照（仅作风险偏好代理）

- 状态：${marketSnapshotState === "error" ? "接口请求失败" : "采集中，尚未写入数值"}
- 降级规则：不使用缓存、估算值或模型生成值补齐；快照缺失不改变任何情景逻辑。

> ${MARKET_SNAPSHOT_DISCLAIMER}
`
      : "";
    return `# Debate & Forecast 推演报告

> ${modeLine}

## 决策问题

${topic}

${marketReportSection}

## 议题识别与争议轴

- 识别标签：${profile.tags.join("、")}
- 选角说明：${profile.panelReason}
${profile.axes.map((axis) => `- ${axis}`).join("\n")}

## 角色与独立视角

${roleLines}

## 圆桌交锋记录

${turnLines}

## 上一轮预测复盘

${claimLines}

- 已解决准确度：${resolvedAccuracy}%
- 验证覆盖率：${coverage}%

${scoringSection}

## 本轮综合

${profile.verdict}

${activeDeepResult ? `- 证据状态：${activeDeepResult.report.evidenceStatus}\n- 决策规则：${activeDeepResult.report.decisionRule}` : ""}

### 已形成的共同门槛

${profile.commonGround.map((item) => `- ${item}`).join("\n")}

### 尚未解决的分歧

${profile.disputes.map((item) => `- ${item}`).join("\n")}

## 条件情景

- 基准 ${baseWeight}% · ${profile.scenarios.base.title}：${profile.scenarios.base.summary}
  - 触发：${profile.scenarios.base.trigger}
  - 失效：${profile.scenarios.base.invalid}${marketScenarioLine}
- 上行 ${upsideWeight}% · ${profile.scenarios.upside.title}：${profile.scenarios.upside.summary}
  - 触发：${profile.scenarios.upside.trigger}
  - 失效：${profile.scenarios.upside.invalid}${marketScenarioLine}
- 下行 ${downsideWeight}% · ${profile.scenarios.downside.title}：${profile.scenarios.downside.summary}
  - 触发：${profile.scenarios.downside.trigger}
  - 失效：${profile.scenarios.downside.invalid}${marketScenarioLine}

## 下一验证事件

${profile.nextTests.map((item) => `- ${item}`).join("\n")}

## 证据来源

${sourceLines}

> 能力边界：规则模式不连接实时数据；AI 深度模式只有在服务端配置 OpenAI Platform API 后才会调用模型与网页检索。ChatGPT Plus 入口使用 ChatGPT 会话能力，不等同于网页 API 额度。
`;
  }, [activeDeepResult, baseWeight, claims, coverage, downsideWeight, lockedForecast, marketSnapshot, marketSnapshotApplies, marketSnapshotState, profile, resolvedAccuracy, roles, topic, turns, upsideWeight]);

  async function startDebate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextTopic = draftTopic.trim();
    if (!nextTopic) return;

    const nextPanel = selectPanel(nextTopic);
    setTopic(nextTopic);
    setFocusedRoleId(nextPanel.roles[0].id);
    setSelectionRevision((current) => current + 1);
    setActiveTurnIndex(0);
    setDeepResult(null);
    setLockedForecast(null);
    setDeepRunMessage("");
    setDeepRunState(engineMode === "ai" ? "loading" : "idle");
    setMarketSnapshotRevision((current) => current + 1);
    setIsPlaying(
      engineMode === "rules" &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
    setView("debate");

    if (engineMode !== "ai") return;

    try {
      const response = await fetch("/api/debate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: nextTopic,
          previousForecasts: claims.map((claim) => ({
            id: claim.id,
            claim: claim.text,
            window: claim.window,
          })),
        }),
      });
      const payload = (await response.json()) as
        | DeepDebateResponse
        | { message?: string };
      if (!response.ok || !("report" in payload)) {
        throw new Error(
          "message" in payload && payload.message
            ? payload.message
            : "AI 深度推演未完成。",
        );
      }

      setDeepResult(payload);
      setDeepRunState("success");
      setDeepRunMessage(
        payload.grounded
          ? `已由 ${payload.model} 完成检索与圆桌推演。`
          : `已由 ${payload.model} 完成推演，但没有取得可点击检索引用。`,
      );
      const base = payload.report.scenarios.find((item) => item.id === "base");
      const upside = payload.report.scenarios.find((item) => item.id === "upside");
      if (base) setBaseWeight(base.probability);
      if (upside) setUpsideWeight(upside.probability);
      setClaims((current) =>
        current.map((claim) => {
          const audited = payload.report.audit.find((item) => item.id === claim.id);
          return audited
            ? {
                ...claim,
                status: audited.status,
                lesson: `${audited.evidence} ${audited.lesson}`.trim(),
              }
            : claim;
        }),
      );
      setIsPlaying(
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      );
    } catch (error) {
      setDeepRunState("error");
      setDeepRunMessage(
        error instanceof Error
          ? `${error.message} 当前屏幕保留规则预览，未伪装成 AI 结果。`
          : "AI 深度推演未完成；当前仅显示规则预览。",
      );
      setIsPlaying(false);
    }
  }

  function changeEngineMode(mode: EngineMode) {
    setEngineMode(mode);
    setIsPlaying(false);
    setDeepRunMessage("");
    setDeepRunState(mode === "ai" && deepResult ? "success" : "idle");
  }

  function runNextStage() {
    const targetStage =
      stageOrder[Math.min(stageIndex + 1, stageOrder.length - 1)];
    const targetTurn = turns.reduce(
      (last, turn, index) => (turn.stage === targetStage ? index : last),
      activeTurnIndex,
    );
    setIsPlaying(false);
    setActiveTurnIndex(targetTurn);
    setFocusedRoleId(turns[targetTurn].roleId);
  }

  function runFullDebate() {
    setIsPlaying(false);
    setActiveTurnIndex(turns.length - 1);
    setFocusedRoleId(turns[turns.length - 1].roleId);
  }

  function togglePlayback() {
    if (activeTurnIndex >= turns.length - 1) {
      setActiveTurnIndex(0);
      setFocusedRoleId(turns[0].roleId);
      setIsPlaying(true);
      return;
    }
    setIsPlaying((current) => !current);
  }

  function advanceSpeaker() {
    const nextIndex = Math.min(activeTurnIndex + 1, turns.length - 1);
    setIsPlaying(false);
    setActiveTurnIndex(nextIndex);
    setFocusedRoleId(turns[nextIndex].roleId);
  }

  function updateClaimStatus(id: string, status: ClaimStatus) {
    setClaims((current) =>
      current.map((claim) => (claim.id === id ? { ...claim, status } : claim)),
    );
  }

  function addClaim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = newClaim.trim();
    if (!text) return;
    setClaims((current) => [
      ...current,
      {
        id: `P${current.length + 1}`,
        text,
        window: "待补充时间窗口",
        status: "not_yet_verifiable",
        lesson: "新增预测尚未绑定结果证据。",
      },
    ]);
    setNewClaim("");
  }

  function changeBaseWeight(value: number) {
    setBaseWeight(value);
    setUpsideWeight((current) => Math.min(current, 100 - value));
  }

  function changeUpsideWeight(value: number) {
    setUpsideWeight(Math.min(value, 100 - baseWeight));
  }

  function lockScenarioForecast() {
    setLockedForecast({
      base: baseWeight,
      upside: upsideWeight,
      downside: downsideWeight,
      lockedAt: new Date().toISOString(),
      outcome: null,
    });
  }

  function resolveScenarioForecast(outcome: ScenarioOutcome) {
    setLockedForecast((current) => current ? { ...current, outcome } : current);
  }

  function resetScenarioForecast() {
    setLockedForecast(null);
  }

  function stageCounterfactual(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const variable = counterfactual.trim();
    if (!variable) return;
    setDraftTopic(`${topic}\n\n反事实变量：${variable}`);
    setCounterfactualMessage("变量已写入议题草稿；请回到左侧确认后开始新一轮推演。");
    window.requestAnimationFrame(() => {
      document.getElementById("topic")?.scrollIntoView({ behavior: "auto", block: "center" });
      document.getElementById("topic")?.focus({ preventScroll: true });
    });
  }

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(report);
      setCopyState("success");
      window.setTimeout(() => setCopyState("idle"), 2500);
    } catch {
      setCopyState("error");
    }
  }

  function exportLedger() {
    const ledger = {
      forecast_as_of: activeDeepResult?.report.asOf ?? "rule-demo",
      audit_as_of: activeDeepResult?.report.asOf ?? "rule-demo",
      engine_mode: activeDeepResult ? "ai" : "rules",
      model: activeDeepResult?.model ?? null,
      topic,
      topic_profile: profile,
      roles,
      predictions: claims,
      citations: activeDeepResult?.citations ?? [],
      market_snapshot: marketSnapshotApplies
        ? marketSnapshot ?? {
            status: marketSnapshotState,
            disclaimer: MARKET_SNAPSHOT_DISCLAIMER,
          }
        : null,
      scenarios: {
        base: baseWeight,
        upside: upsideWeight,
        downside: downsideWeight,
      },
      forecast_scoring: lockedForecast
        ? {
            ...lockedForecast,
            scores: calculateScenarioScores(lockedForecast),
          }
        : null,
    };
    downloadText(
      "forecast-ledger.json",
      JSON.stringify(ledger, null, 2),
      "application/json;charset=utf-8",
    );
  }

  return (
    <div className="site-shell">
      <header className="council-nav" aria-label="工作台导航">
        <div className="council-wordmark">
          <span className="council-mark" aria-hidden="true">△</span>
          <span>
            <strong>Debate Council</strong>
            <small>{activeDeepResult ? "AI + 实时检索" : "规则推演 · 非实时"}</small>
          </span>
        </div>
        <div className="council-nav-actions">
          <a className="button council-cta" href="/chatgpt">
            ChatGPT Plus 入口
          </a>
          <button
            type="button"
            className="button council-cta"
            onClick={() => {
              document.getElementById("topic")?.scrollIntoView({ behavior: "auto", block: "center" });
              document.getElementById("topic")?.focus({ preventScroll: true });
            }}
          >
            召集新议题
          </button>
        </div>
      </header>

      <main className="workbench">
        <aside className="case-rail" aria-label="议题设置">
          <div className="case-heading">
            <p>Debate &amp; Forecast</p>
            <h1>让分歧留下证据。</h1>
          </div>

          <form onSubmit={startDebate} className="topic-form">
            <label htmlFor="topic">本轮决策问题</label>
            <textarea
              id="topic"
              value={draftTopic}
              onChange={(event) => setDraftTopic(event.target.value)}
              rows={5}
              aria-describedby="topic-help"
            />
            <fieldset className="engine-switch">
              <legend>推演引擎</legend>
              <button
                type="button"
                aria-pressed={engineMode === "rules"}
                onClick={() => changeEngineMode("rules")}
              >
                <strong>规则推演</strong>
                <small>即时 · 零 API 成本</small>
              </button>
              <button
                type="button"
                aria-pressed={engineMode === "ai"}
                onClick={() => changeEngineMode("ai")}
              >
                <strong>AI 深度推演</strong>
                <small>模型 + 网页证据 · API 单独计费</small>
              </button>
            </fieldset>
            <p id="topic-help" className="field-help">
              {engineMode === "rules"
                ? "冻结问题、重选角色并立即开始；不调用外部模型。"
                : "服务端使用 OpenAI Responses API 检索证据；密钥不会进入浏览器。"}
            </p>
            <button
              type="submit"
              className="button primary"
              data-state={deepRunState === "loading" ? "loading" : undefined}
              disabled={!draftTopic.trim() || deepRunState === "loading"}
            >
              {deepRunState === "loading"
                ? "正在研究与召集…"
                : engineMode === "ai"
                  ? "开始 AI 深度推演"
                  : "开始规则推演"}
            </button>
            {deepRunMessage && (
              <p className="engine-message" data-state={deepRunState} role="status">
                {deepRunMessage}
              </p>
            )}
          </form>

          <aside className="dual-entry-note">
            <span>ENTRANCE II</span>
            <strong>已有 ChatGPT Plus？</strong>
            <p>从 ChatGPT 入口调用同一套选角与复盘纪律，由 ChatGPT 会话完成推理。</p>
            <a href="/chatgpt">查看连接方法 →</a>
          </aside>

          <dl className="case-stats">
            <div>
              <dt>角色</dt>
              <dd>{roles.length}</dd>
            </div>
            <div>
              <dt>旧预测</dt>
              <dd>{claims.length}</dd>
            </div>
            <div>
              <dt>当前阶段</dt>
              <dd>{stageIndex + 1}/4</dd>
            </div>
          </dl>

          <section className="controversy-axes" aria-labelledby="axes-title">
            <div>
              <h2 id="axes-title">本轮识别</h2>
              <span>第 {selectionRevision} 次选角</span>
            </div>
            <p>{profile.tags.join(" · ")}</p>
            <ol>
              {profile.axes.map((axis) => (
                <li key={axis}>{axis}</li>
              ))}
            </ol>
          </section>

          <div className="evidence-brief">
            <h2>共享证据账本</h2>
            <ul>
              {profile.evidenceItems.map(([title, level, note]) => (
                <li key={title}>
                  <div>
                    <strong>{title}</strong>
                    <span>{level}</span>
                  </div>
                  <p>{note}</p>
                </li>
              ))}
            </ul>
            {activeDeepResult?.citations.length ? (
              <div className="live-citations">
                <span>可点击检索来源</span>
                {activeDeepResult.citations.slice(0, 8).map((source) => (
                  <a key={source.url} href={source.url} target="_blank" rel="noreferrer">
                    {source.title}
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        </aside>

        <section className="decision-surface">
          <header className="surface-header">
            <div>
              <span className="system-state">
                {deepRunState === "loading"
                  ? "AI RESEARCHING"
                  : activeDeepResult
                    ? "GROUNDED COUNCIL"
                    : "RULE COUNCIL READY"}
              </span>
              <h2>{view === "debate" ? "辩论现场" : view === "audit" ? "预测复盘" : view === "scenario" ? "条件推演" : "完整报告"}</h2>
            </div>
            <p>先冻结旧判断，再允许角色更新立场。</p>
          </header>

          <nav className="view-tabs" aria-label="工作台视图">
            {([
              ["debate", "辩论"],
              ["audit", "复盘"],
              ["scenario", "情景"],
              ["report", "报告"],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={view === id}
                onClick={() => setView(id)}
              >
                {label}
              </button>
            ))}
          </nav>

          {view === "debate" && (
            <div className="debate-view">
              <CouncilDiagnostics
                stage={activeTurn.stage}
                roleCount={roles.length}
                evidenceCount={profile.evidenceItems.length}
                citationCount={activeDeepResult?.citations.length ?? 0}
                visibleTurnCount={visibleTurns.length}
                totalTurnCount={turns.length}
                concessionCount={concessionCount}
                disputeCount={profile.disputes.length}
                grounded={Boolean(activeDeepResult?.grounded)}
              />
              <section
                className="panel roundtable-panel"
                aria-labelledby="roundtable-title"
                onMouseEnter={() => setIsPlaying(false)}
                onFocusCapture={() => setIsPlaying(false)}
              >
                <div className="panel-heading roundtable-heading">
                  <div>
                    <h3 id="roundtable-title">议会圆桌</h3>
                    <p aria-live="polite">
                      {isPlaying ? "自动轮换中" : "已暂停"} · 当前发言：
                      {activeRole.title}
                    </p>
                  </div>
                  <span>
                    {String(activeTurnIndex + 1).padStart(2, "0")} /{" "}
                    {String(turns.length).padStart(2, "0")}
                  </span>
                </div>

                <div className="roundtable-layout">
                  <div className="roundtable" aria-label="专家圆桌座次">
                    <div className="roundtable-table" aria-hidden="true">
                      <span>{stageLabels[activeTurn.stage]}</span>
                      <strong>{activeTurnIndex + 1}</strong>
                      <small>COUNCIL</small>
                    </div>

                    {roles.map((role, index) => {
                      const isActive = role.id === activeRole.id;
                      return (
                        <button
                          key={role.id}
                          type="button"
                          className="roundtable-seat"
                          data-active={isActive}
                          aria-pressed={focusedRole.id === role.id}
                          aria-label={`查看${role.title}席位`}
                          onClick={() => setFocusedRoleId(role.id)}
                          style={seatStyle(index, roles.length)}
                        >
                          <Persona role={role} />
                          <strong>{role.title}</strong>
                          <small>{isActive ? "发言中" : "列席"}</small>
                        </button>
                      );
                    })}
                  </div>

                  <div className="council-notes">
                    <article
                      key={activeTurn.id}
                      className="live-statement"
                      aria-labelledby="live-statement-title"
                      aria-live="polite"
                    >
                      <header>
                        <Persona role={activeRole} />
                        <div>
                          <span>{stageLabels[activeTurn.stage]} · 第 {activeTurnIndex + 1} 席发言</span>
                          <h4 id="live-statement-title">{activeRole.title}</h4>
                        </div>
                      </header>
                      {replyRole && (
                        <p className="live-reply">回应席位 → {replyRole.title}</p>
                      )}
                      <p className="live-copy">{activeTurn.text}</p>
                      {activeTurn.concession && (
                        <blockquote>{activeTurn.concession}</blockquote>
                      )}
                      <footer>
                        <span>观察镜头：{activeRole.lens}</span>
                        <span>验证信号：{activeRole.signal}</span>
                      </footer>
                    </article>

                    <aside
                      key={activeTurn.stage}
                      className="secretary-brief"
                      aria-labelledby="secretary-title"
                      aria-live="polite"
                    >
                      <header>
                        <span
                          className="persona secretary-persona"
                          data-size="standard"
                          aria-hidden="true"
                        >
                          <Image
                            src="/agents/regulator.jpg"
                            alt=""
                            width={320}
                            height={320}
                            unoptimized
                          />
                          <span>纪</span>
                        </span>
                        <div>
                          <span>会议秘书长</span>
                          <h4 id="secretary-title">{secretaryBrief.headline}</h4>
                        </div>
                      </header>
                      <p>{secretaryBrief.summary}</p>
                      <ul>
                        {secretaryBrief.notes.map((note) => (
                          <li key={note}>{note}</li>
                        ))}
                      </ul>
                      <div className="secretary-controls">
                        <button
                          type="button"
                          className="button secondary"
                          onClick={togglePlayback}
                        >
                          {isPlaying
                            ? "暂停轮换"
                            : activeTurnIndex >= turns.length - 1
                              ? "重播圆桌"
                              : "继续轮换"}
                        </button>
                        <button
                          type="button"
                          className="button primary"
                          onClick={advanceSpeaker}
                          disabled={activeTurnIndex >= turns.length - 1}
                        >
                          下一位发言
                        </button>
                      </div>
                    </aside>
                  </div>
                </div>
              </section>

              <section className="panel roster-panel" aria-labelledby="roster-title">
                <div className="panel-heading">
                  <div>
                    <h3 id="roster-title">动态选角</h3>
                    <p>不同信息、不同激励、不同证伪方式。</p>
                  </div>
                  <span>{roles.length} seats</span>
                </div>
                <div className="role-list">
                  {roles.map((role) => (
                    <button
                      key={role.id}
                      type="button"
                      className="role-row"
                      aria-pressed={focusedRole.id === role.id}
                      onClick={() => setFocusedRoleId(role.id)}
                    >
                      <Persona role={role} size="compact" />
                      <span>
                        <strong>{role.title}</strong>
                        <small>{role.lens}</small>
                      </span>
                    </button>
                  ))}
                </div>
                <p className="selection-note">
                  第 {selectionRevision} 次选角 · {profile.panelReason}
                </p>
                <div className="role-detail">
                  <div className="role-detail-heading">
                    <Persona role={focusedRole} size="portrait" />
                    <div>
                      <span>当前席位</span>
                      <h4>{focusedRole.title}</h4>
                    </div>
                  </div>
                  <p>{focusedRole.mandate}</p>
                  <dl>
                    <div><dt>入席原因</dt><dd>{focusedRole.selectionReason}</dd></div>
                    <div><dt>观察镜头</dt><dd>{focusedRole.lens}</dd></div>
                    <div><dt>证伪信号</dt><dd>{focusedRole.signal}</dd></div>
                  </dl>
                </div>
              </section>

              <section className="panel transcript-panel" aria-labelledby="transcript-title">
                <div className="panel-heading transcript-heading">
                  <div>
                    <h3 id="transcript-title">交叉质询</h3>
                    <p aria-live="polite">{stageLabels[stageOrder[stageIndex]]}阶段</p>
                  </div>
                  <div className="stage-track" aria-label="辩论进度">
                    {stageOrder.map((stage, index) => (
                      <span key={stage} data-active={index <= stageIndex}>
                        {index + 1}
                      </span>
                    ))}
                  </div>
                </div>

                <ol className="turn-list">
                  {visibleTurns.map((turn) => {
                    const role = roles.find((item) => item.id === turn.roleId) ?? roles[0];
                    const replyRole = roles.find((item) => item.id === turn.replyTo);
                    return (
                      <li
                        key={turn.id}
                        className="turn"
                        data-stage={turn.stage}
                        data-current={turn.id === activeTurn.id}
                      >
                        <div className="turn-meta">
                          <span className="turn-speaker">
                            <Persona role={role} size="compact" />
                            <span>{role.title}</span>
                          </span>
                          <span>{stageLabels[turn.stage]}</span>
                        </div>
                        {replyRole && <p className="reply-line">回应 → {replyRole.title}</p>}
                        <p>{turn.text}</p>
                        {turn.concession && (
                          <blockquote>{turn.concession}</blockquote>
                        )}
                      </li>
                    );
                  })}
                </ol>

                <div className="action-dock">
                  <p>{stageIndex === 3 ? "争议已转化为条件情景。" : "下一轮会强制回应上一位角色。"}</p>
                  <div>
                    <button
                      type="button"
                      className="button secondary"
                      onClick={runFullDebate}
                      disabled={activeTurnIndex >= turns.length - 1}
                    >
                      展开全程
                    </button>
                    <button
                      type="button"
                      className="button primary"
                      onClick={runNextStage}
                      disabled={stageIndex === 3}
                    >
                      下一回合
                    </button>
                  </div>
                </div>
              </section>
            </div>
          )}

          {view === "audit" && (
            <div className="audit-view">
              <div className="audit-summary">
                <div>
                  <span>已解决准确度</span>
                  <strong>{resolvedAccuracy}%</strong>
                  <p>只统计已验证、部分验证与已证伪。</p>
                </div>
                <div>
                  <span>验证覆盖率</span>
                  <strong>{coverage}%</strong>
                  <p>尚未触发的条件分支不算错。</p>
                </div>
              </div>

              <ForecastScoringLab
                weights={{
                  base: baseWeight,
                  upside: upsideWeight,
                  downside: downsideWeight,
                }}
                lockedForecast={lockedForecast}
                onLock={lockScenarioForecast}
                onOutcome={resolveScenarioForecast}
                onReset={resetScenarioForecast}
              />

              <div className="claim-ledger">
                {claims.map((claim) => (
                  <article className="claim-row" key={claim.id} data-status={claim.status}>
                    <div className="claim-id">{claim.id}</div>
                    <div className="claim-copy">
                      <p>{claim.text}</p>
                      <span>{claim.window}</span>
                      <small>{claim.lesson}</small>
                    </div>
                    <label>
                      <span>审计状态</span>
                      <select
                        value={claim.status}
                        onChange={(event) =>
                          updateClaimStatus(claim.id, event.target.value as ClaimStatus)
                        }
                      >
                        {Object.entries(statusLabels).map(([value, label]) => (
                          <option value={value} key={value}>{label}</option>
                        ))}
                      </select>
                    </label>
                  </article>
                ))}
              </div>

              <form className="add-claim" onSubmit={addClaim}>
                <label htmlFor="new-claim">加入一条上一轮预测</label>
                <div>
                  <input
                    id="new-claim"
                    value={newClaim}
                    onChange={(event) => setNewClaim(event.target.value)}
                    placeholder="原始措辞；不要看到结果后改写"
                  />
                  <button type="submit" className="button primary" disabled={!newClaim.trim()}>
                    加入复盘
                  </button>
                </div>
                <p className="field-help">新条目默认标记为“尚未验证”。</p>
              </form>
            </div>
          )}

          {view === "scenario" && (
            <div className="scenario-view">
              <div className="weight-controls">
                <p className="weight-disclaimer">演示起始权重 · 可调整 · 不代表实时市场判断</p>
                <label htmlFor="base-weight">
                  <span>基准情景</span>
                  <strong>{baseWeight}%</strong>
                </label>
                <input
                  id="base-weight"
                  type="range"
                  min="10"
                  max="80"
                  value={baseWeight}
                  onChange={(event) => changeBaseWeight(Number(event.target.value))}
                />
                <label htmlFor="upside-weight">
                  <span>上行情景</span>
                  <strong>{upsideWeight}%</strong>
                </label>
                <input
                  id="upside-weight"
                  type="range"
                  min="0"
                  max={100 - baseWeight}
                  value={upsideWeight}
                  onChange={(event) => changeUpsideWeight(Number(event.target.value))}
                />
                <p>下行情景自动取剩余权重：{downsideWeight}%</p>
              </div>

              <form className="counterfactual-lab" onSubmit={stageCounterfactual}>
                <header>
                  <div>
                    <span>COUNTERFACTUAL INJECTION</span>
                    <h3>向下一轮注入一个变量</h3>
                  </div>
                  <p>模拟政策、价格、供给或时间变化；变量会进入新议题，不会悄悄改写当前纪要。</p>
                </header>
                <label htmlFor="counterfactual">反事实变量</label>
                <div>
                  <input
                    id="counterfactual"
                    value={counterfactual}
                    onChange={(event) => {
                      setCounterfactual(event.target.value);
                      setCounterfactualMessage("");
                    }}
                    placeholder="例如：10 年期实际利率两周内上升 40bp"
                  />
                  <button type="submit" className="button secondary" disabled={!counterfactual.trim()}>
                    写入新议题
                  </button>
                </div>
                <p className="field-help" role="status">{counterfactualMessage || "当前结果保持冻结；开始新一轮后才重新选角与计算。"}</p>
              </form>

              {marketSnapshotApplies && (
                <MarketSnapshotPanel
                  snapshot={marketSnapshot}
                  state={marketSnapshotState}
                  onRefresh={() =>
                    setMarketSnapshotRevision((current) => current + 1)
                  }
                />
              )}

              <div className="scenario-grid">
                <article className="scenario-card primary-scenario">
                  <div><span>BASE</span><strong>{baseWeight}%</strong></div>
                  <h3>{profile.scenarios.base.title}</h3>
                  <p>{profile.scenarios.base.summary}</p>
                  <dl>
                    <div><dt>触发</dt><dd>{profile.scenarios.base.trigger}</dd></div>
                    <div><dt>失效</dt><dd>{profile.scenarios.base.invalid}</dd></div>
                  </dl>
                  {marketSnapshotApplies && (
                    <ScenarioMarketSnapshot
                      snapshot={marketSnapshot}
                      state={marketSnapshotState}
                    />
                  )}
                </article>
                <article className="scenario-card">
                  <div><span>UPSIDE</span><strong>{upsideWeight}%</strong></div>
                  <h3>{profile.scenarios.upside.title}</h3>
                  <p>{profile.scenarios.upside.summary}</p>
                  <dl>
                    <div><dt>触发</dt><dd>{profile.scenarios.upside.trigger}</dd></div>
                    <div><dt>失效</dt><dd>{profile.scenarios.upside.invalid}</dd></div>
                  </dl>
                  {marketSnapshotApplies && (
                    <ScenarioMarketSnapshot
                      snapshot={marketSnapshot}
                      state={marketSnapshotState}
                    />
                  )}
                </article>
                <article className="scenario-card">
                  <div><span>DOWNSIDE</span><strong>{downsideWeight}%</strong></div>
                  <h3>{profile.scenarios.downside.title}</h3>
                  <p>{profile.scenarios.downside.summary}</p>
                  <dl>
                    <div><dt>触发</dt><dd>{profile.scenarios.downside.trigger}</dd></div>
                    <div><dt>失效</dt><dd>{profile.scenarios.downside.invalid}</dd></div>
                  </dl>
                  {marketSnapshotApplies && (
                    <ScenarioMarketSnapshot
                      snapshot={marketSnapshot}
                      state={marketSnapshotState}
                    />
                  )}
                </article>
              </div>

              <aside className="monitor-strip">
                <strong>下一验证序列</strong>
                {profile.nextTests.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </aside>
            </div>
          )}

          {view === "report" && (
            <div className="report-view">
              <div className="report-intro">
                <div>
                  <h3>可交给下一个 agent 的上下文</h3>
                  <p>报告保留议题、角色、旧预测状态、场景权重和下一验证事件。</p>
                </div>
                <div className="report-actions">
                  <button
                    type="button"
                    className="button secondary"
                    data-state={copyState}
                    onClick={copyReport}
                    aria-live="polite"
                  >
                    {copyState === "success" ? "已复制" : copyState === "error" ? "复制失败" : "复制报告"}
                  </button>
                  <button
                    type="button"
                    className="button primary"
                    onClick={() => downloadText("debate-report.md", report, "text/markdown;charset=utf-8")}
                  >
                    下载 Markdown
                  </button>
                  <button type="button" className="button secondary" onClick={exportLedger}>
                    下载 JSON
                  </button>
                </div>
              </div>
              <pre className="report-preview"><code>{report}</code></pre>
            </div>
          )}
        </section>
      </main>

      <footer className="statement-footer">
        <p>分歧不是噪音。没有证据的共识，才是。</p>
        <div>
          <strong>Debate &amp; Forecast Workbench</strong>
          <span>动态选角 · 预测审计 · 条件情景 · 只把已验证内容写成事实</span>
        </div>
      </footer>
    </div>
  );
}
