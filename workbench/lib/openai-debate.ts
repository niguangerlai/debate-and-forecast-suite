import { buildTurns, selectPanel, type Role, type Turn } from "./debate-engine";
import {
  type DeepDebateReport,
  type DeepDebateRequest,
  type DeepDebateResponse,
  type DeepScenario,
  type EvidenceSource,
  isStage,
} from "./debate-contract";

type OpenAIAnnotation = {
  type?: string;
  url?: string;
  title?: string;
};

type OpenAIResponsePayload = {
  model?: string;
  error?: { message?: string };
  output?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      text?: string;
      annotations?: OpenAIAnnotation[];
    }>;
  }>;
};

const roleArgumentSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "roleId",
    "title",
    "thesis",
    "mechanism",
    "challenge",
    "concession",
    "watchSignals",
    "confidence",
  ],
  properties: {
    roleId: { type: "string" },
    title: { type: "string" },
    thesis: { type: "string" },
    mechanism: { type: "string" },
    challenge: { type: "string" },
    concession: { type: "string" },
    watchSignals: { type: "array", items: { type: "string" }, minItems: 2 },
    confidence: { type: "integer", minimum: 0, maximum: 100 },
  },
} as const;

const auditItemSchema = {
  type: "object",
  additionalProperties: false,
  required: ["id", "claim", "status", "evidence", "lesson"],
  properties: {
    id: { type: "string" },
    claim: { type: "string" },
    status: {
      type: "string",
      enum: [
        "confirmed",
        "partially_confirmed",
        "contradicted",
        "not_yet_verifiable",
        "not_falsifiable",
        "premise_changed",
      ],
    },
    evidence: { type: "string" },
    lesson: { type: "string" },
  },
} as const;

const scenarioSchema = {
  type: "object",
  additionalProperties: false,
  required: ["id", "probability", "title", "path", "triggers", "invalidators"],
  properties: {
    id: { type: "string", enum: ["base", "upside", "downside"] },
    probability: { type: "integer", minimum: 0, maximum: 100 },
    title: { type: "string" },
    path: { type: "string" },
    triggers: { type: "array", items: { type: "string" }, minItems: 2 },
    invalidators: { type: "array", items: { type: "string" }, minItems: 1 },
  },
} as const;

const evidenceSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "url", "supports", "asOf"],
  properties: {
    title: { type: "string" },
    url: { type: "string" },
    supports: { type: "string" },
    asOf: { type: "string" },
  },
} as const;

function createReportSchema(roles: Role[]) {
  const roleIds = roles.map((role) => role.id);
  const turnSchema = {
    type: "object",
    additionalProperties: false,
    required: ["id", "stage", "roleId", "replyTo", "text", "concession"],
    properties: {
      id: { type: "string" },
      stage: {
        type: "string",
        enum: ["opening", "challenge", "rebuttal", "convergence"],
      },
      roleId: { type: "string", enum: roleIds },
      replyTo: { type: "string" },
      text: { type: "string" },
      concession: { type: "string" },
    },
  } as const;

  return {
    type: "object",
    additionalProperties: false,
    required: [
      "topic",
      "asOf",
      "executiveSummary",
      "evidenceStatus",
      "roleArguments",
      "turns",
      "audit",
      "scenarios",
      "consensus",
      "disagreements",
      "nextTests",
      "decisionRule",
      "evidence",
    ],
    properties: {
      topic: { type: "string" },
      asOf: { type: "string" },
      executiveSummary: { type: "string" },
      evidenceStatus: { type: "string" },
      roleArguments: {
        type: "array",
        items: {
          ...roleArgumentSchema,
          properties: {
            ...roleArgumentSchema.properties,
            roleId: { type: "string", enum: roleIds },
          },
        },
        minItems: roles.length,
        maxItems: roles.length,
      },
      turns: { type: "array", items: turnSchema, minItems: roles.length + 3 },
      audit: { type: "array", items: auditItemSchema },
      scenarios: { type: "array", items: scenarioSchema, minItems: 3, maxItems: 3 },
      consensus: { type: "array", items: { type: "string" }, minItems: 2 },
      disagreements: { type: "array", items: { type: "string" }, minItems: 2 },
      nextTests: { type: "array", items: { type: "string" }, minItems: 3 },
      decisionRule: { type: "string" },
      evidence: { type: "array", items: evidenceSchema, minItems: 2 },
    },
  } as const;
}

function normalizeUrl(value: string) {
  try {
    const url = new URL(value);
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (key.startsWith("utm_")) url.searchParams.delete(key);
    }
    return url.toString();
  } catch {
    return "";
  }
}

function extractResponse(payload: OpenAIResponsePayload) {
  const textParts: string[] = [];
  const annotations: OpenAIAnnotation[] = [];

  for (const item of payload.output ?? []) {
    if (item.type !== "message") continue;
    for (const content of item.content ?? []) {
      if (content.type === "output_text" && content.text) {
        textParts.push(content.text);
      }
      annotations.push(...(content.annotations ?? []));
    }
  }

  const cited = new Map<string, EvidenceSource>();
  for (const annotation of annotations) {
    if (annotation.type !== "url_citation" || !annotation.url) continue;
    const normalized = normalizeUrl(annotation.url);
    if (!normalized || cited.has(normalized)) continue;
    cited.set(normalized, {
      title: annotation.title || new URL(annotation.url).hostname,
      url: annotation.url,
      supports: "Responses API 检索并引用的来源",
      asOf: "检索时点",
    });
  }

  return { outputText: textParts.join("\n"), cited };
}

function normalizeScenarios(scenarios: DeepScenario[]) {
  const byId = new Map(scenarios.map((scenario) => [scenario.id, scenario]));
  const ordered = ["base", "upside", "downside"]
    .map((id) => byId.get(id as DeepScenario["id"]))
    .filter(Boolean) as DeepScenario[];
  if (ordered.length !== 3) return scenarios;

  const total = ordered.reduce((sum, item) => sum + item.probability, 0);
  if (total === 100) return ordered;
  if (total <= 0) {
    return ordered.map((item, index) => ({
      ...item,
      probability: [50, 25, 25][index],
    }));
  }

  let assigned = 0;
  return ordered.map((item, index) => {
    const probability =
      index === ordered.length - 1
        ? 100 - assigned
        : Math.round((item.probability / total) * 100);
    assigned += probability;
    return { ...item, probability };
  });
}

function normalizeTurns(turns: Turn[], roles: Role[], topic: string) {
  const validRoleIds = new Set(roles.map((role) => role.id));
  const normalized = turns
    .filter(
      (turn) =>
        turn &&
        isStage(turn.stage) &&
        validRoleIds.has(turn.roleId) &&
        typeof turn.text === "string" &&
        turn.text.trim(),
    )
    .map((turn, index) => ({
      id: turn.id || `AI${index + 1}`,
      stage: turn.stage,
      roleId: turn.roleId,
      replyTo: turn.replyTo && validRoleIds.has(turn.replyTo) ? turn.replyTo : undefined,
      text: turn.text.trim(),
      concession: turn.concession?.trim() || undefined,
    }));

  return normalized.length >= roles.length ? normalized : buildTurns(topic, roles, selectPanel(topic).profile);
}

function isReport(value: unknown): value is DeepDebateReport {
  if (!value || typeof value !== "object") return false;
  const report = value as Partial<DeepDebateReport>;
  return (
    typeof report.executiveSummary === "string" &&
    Array.isArray(report.roleArguments) &&
    Array.isArray(report.turns) &&
    Array.isArray(report.scenarios) &&
    Array.isArray(report.consensus) &&
    Array.isArray(report.disagreements) &&
    Array.isArray(report.nextTests) &&
    Array.isArray(report.evidence)
  );
}

export async function runOpenAIDebate(
  request: DeepDebateRequest,
  apiKey: string,
): Promise<DeepDebateResponse> {
  const { roles } = selectPanel(request.topic);
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-5.6-sol";
  const asOf = new Date().toISOString();
  const roleBrief = roles.map((role) => ({
    id: role.id,
    title: role.title,
    mandate: role.mandate,
    lens: role.lens,
    signal: role.signal,
    selectionReason: role.selectionReason,
  }));

  const prompt = `为以下议题生成一份有证据支撑、可证伪的多角色圆桌推演。\n\n议题：${request.topic}\n分析时点：${asOf}\n参会角色：${JSON.stringify(roleBrief)}\n上一轮预测：${JSON.stringify(request.previousForecasts ?? [])}\n\n成功标准：\n- 先检索时效性事实，优先官方文件、监管披露、公司投资者关系与原始数据；只引用实际检索到的来源。\n- 每个角色必须从自己的激励、约束与观察指标发言，不得把同一结论换头衔复述。\n- 至少安排三次直接交叉质询，并让被质询者说明让步或拒绝让步的证据理由。\n- 复盘旧预测时，区分已验证、部分验证、证伪、尚未验证、不可证伪与前提变化；未触发条件不能算错。\n- 给出总和为 100 的基准、上行、下行情景，分别绑定触发器与失效条件。\n- 区分事实、推断与未决；不要输出隐藏推理过程。\n- 输出中文，内容完整，不要为了简短牺牲证据、争议与条件。`;

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      store: false,
      reasoning: { effort: "medium" },
      tools: [{ type: "web_search", search_context_size: "medium" }],
      input: prompt,
      max_output_tokens: 12000,
      text: {
        verbosity: "high",
        format: {
          type: "json_schema",
          name: "debate_forecast_report",
          strict: true,
          schema: createReportSchema(roles),
        },
      },
    }),
  });

  const payload = (await response.json()) as OpenAIResponsePayload;
  if (!response.ok) {
    throw new Error(payload.error?.message || `OpenAI API 返回 ${response.status}`);
  }

  const { outputText, cited } = extractResponse(payload);
  let parsed: unknown;
  try {
    parsed = JSON.parse(outputText);
  } catch {
    throw new Error("模型返回了无法解析的结构化报告");
  }
  if (!isReport(parsed)) {
    throw new Error("模型报告缺少必要字段");
  }

  const citedUrls = new Set(cited.keys());
  const verifiedEvidence = parsed.evidence
    .filter((item) => citedUrls.has(normalizeUrl(item.url)))
    .map((item) => ({ ...item, url: cited.get(normalizeUrl(item.url))?.url ?? item.url }));
  const citations = [...cited.values()];
  const evidence = verifiedEvidence.length
    ? verifiedEvidence
    : citations.length
      ? citations
      : [];

  const report: DeepDebateReport = {
    ...parsed,
    topic: request.topic,
    asOf,
    scenarios: normalizeScenarios(parsed.scenarios),
    turns: normalizeTurns(parsed.turns, roles, request.topic),
    evidence,
  };

  return {
    mode: "ai",
    grounded: citations.length > 0,
    model: payload.model || model,
    report,
    citations,
  };
}
