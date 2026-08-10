import type { Stage, TopicProfile, Turn } from "./debate-engine";

export type EvidenceSource = {
  title: string;
  url: string;
  supports: string;
  asOf: string;
};

export type DeepRoleArgument = {
  roleId: string;
  title: string;
  thesis: string;
  mechanism: string;
  challenge: string;
  concession: string;
  watchSignals: string[];
  confidence: number;
};

export type ForecastAuditItem = {
  id: string;
  claim: string;
  status:
    | "confirmed"
    | "partially_confirmed"
    | "contradicted"
    | "not_yet_verifiable"
    | "not_falsifiable"
    | "premise_changed";
  evidence: string;
  lesson: string;
};

export type DeepScenario = {
  id: "base" | "upside" | "downside";
  probability: number;
  title: string;
  path: string;
  triggers: string[];
  invalidators: string[];
};

export type DeepDebateReport = {
  topic: string;
  asOf: string;
  executiveSummary: string;
  evidenceStatus: string;
  roleArguments: DeepRoleArgument[];
  turns: Turn[];
  audit: ForecastAuditItem[];
  scenarios: DeepScenario[];
  consensus: string[];
  disagreements: string[];
  nextTests: string[];
  decisionRule: string;
  evidence: EvidenceSource[];
};

export type DeepDebateResponse = {
  mode: "ai";
  grounded: boolean;
  model: string;
  report: DeepDebateReport;
  citations: EvidenceSource[];
};

export type DeepDebateRequest = {
  topic: string;
  previousForecasts?: Array<{
    id: string;
    claim: string;
    window: string;
  }>;
};

export function reportToTopicProfile(
  report: DeepDebateReport,
  fallback: TopicProfile,
): TopicProfile {
  const scenario = (id: DeepScenario["id"]) =>
    report.scenarios.find((item) => item.id === id);
  const base = scenario("base");
  const upside = scenario("upside");
  const downside = scenario("downside");

  return {
    ...fallback,
    evidenceItems: report.evidence.length
      ? report.evidence.slice(0, 5).map((item) => [
          item.title,
          "实时检索",
          item.supports,
        ])
      : fallback.evidenceItems,
    verdict: report.executiveSummary,
    commonGround: report.consensus,
    disputes: report.disagreements,
    nextTests: report.nextTests,
    scenarios: {
      base: base
        ? {
            title: base.title,
            summary: base.path,
            trigger: base.triggers.join("；"),
            invalid: base.invalidators.join("；"),
          }
        : fallback.scenarios.base,
      upside: upside
        ? {
            title: upside.title,
            summary: upside.path,
            trigger: upside.triggers.join("；"),
            invalid: upside.invalidators.join("；"),
          }
        : fallback.scenarios.upside,
      downside: downside
        ? {
            title: downside.title,
            summary: downside.path,
            trigger: downside.triggers.join("；"),
            invalid: downside.invalidators.join("；"),
          }
        : fallback.scenarios.downside,
    },
  };
}

export function isStage(value: unknown): value is Stage {
  return ["opening", "challenge", "rebuttal", "convergence"].includes(
    String(value),
  );
}

