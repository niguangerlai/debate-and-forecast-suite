import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { buildTurns, selectPanel } from "./debate-engine";
import { debateWidgetHtml } from "./debate-widget";

const TEMPLATE_URI = "ui://debate-council/report-v1.html";

const previousForecastSchema = z.object({
  id: z.string(),
  claim: z.string(),
  window: z.string(),
});

const renderRoleSchema = z.object({
  title: z.string(),
  position: z.string(),
  confidence: z.number().int().min(0).max(100),
});

const renderScenarioSchema = z.object({
  id: z.enum(["base", "upside", "downside"]),
  probability: z.number().int().min(0).max(100),
  title: z.string(),
  path: z.string(),
});

const renderAuditSchema = z.object({
  claim: z.string(),
  status: z.string(),
  lesson: z.string(),
});

const renderSourceSchema = z.object({
  title: z.string(),
  url: z.string().url(),
});

export function createDebateMcpServer() {
  const server = new McpServer(
    { name: "debate-and-forecast", version: "1.0.0" },
    {
      instructions:
        "先调用 prepare_debate 冻结议题、动态选角和证据门槛。对时效性议题使用 ChatGPT 可用的网页检索，优先一级来源；随后让角色相互质询、审计旧预测，并形成三情景。最后调用 render_debate_report 展示秘书处纪要。不要把未检索事实写成已验证，也不要输出隐藏推理过程。",
    },
  );

  server.registerResource(
    "debate-council-report",
    TEMPLATE_URI,
    {
      title: "Debate Council report",
      description: "Visual secretary record for an evidence-backed roundtable.",
      mimeType: "text/html;profile=mcp-app",
    },
    async () => ({
      contents: [
        {
          uri: TEMPLATE_URI,
          mimeType: "text/html;profile=mcp-app",
          text: debateWidgetHtml,
          _meta: {
            ui: { prefersBorder: true },
            "openai/widgetDescription":
              "A dark council-room report showing expert positions, scenarios, audit results, and sources.",
          },
        },
      ],
    }),
  );

  server.registerTool(
    "prepare_debate",
    {
      title: "Prepare adaptive expert debate",
      description:
        "Use first when the user asks for a multi-role debate, scenario forecast, or review of an earlier forecast. Selects topic-specific roles and returns the shared evidence and debate contract. It does not perform current web research by itself.",
      inputSchema: {
        topic: z.string().min(1).max(2000),
        previousForecasts: z.array(previousForecastSchema).max(20).optional(),
      },
      outputSchema: {
        topic: z.string(),
        roles: z.array(z.record(z.string(), z.unknown())),
        profile: z.record(z.string(), z.unknown()),
        debateSkeleton: z.array(z.record(z.string(), z.unknown())),
        previousForecasts: z.array(previousForecastSchema),
        completionContract: z.array(z.string()),
      },
      annotations: {
        readOnlyHint: true,
        openWorldHint: false,
        destructiveHint: false,
      },
      _meta: {
        "openai/toolInvocation/invoking": "正在召集议题对应的专家席位…",
        "openai/toolInvocation/invoked": "席位与证据门槛已冻结。",
      },
    },
    async ({ topic, previousForecasts = [] }) => {
      const panel = selectPanel(topic);
      const debateSkeleton = buildTurns(topic, panel.roles, panel.profile);
      const structuredContent = {
        topic,
        roles: panel.roles,
        profile: panel.profile,
        debateSkeleton,
        previousForecasts,
        completionContract: [
          "先确认分析时点并检索时效性证据，一级来源优先。",
          "每个角色从不同激励与约束出发，不能复述同一观点。",
          "至少三次直接交叉质询；被质询者必须明确让步、拒绝或降级。",
          "旧预测逐条审计；未触发与不可证伪不得混入胜率。",
          "输出基准、上行、下行三情景，概率合计 100，并绑定触发与失效条件。",
          "结论分开标注事实、推断、争议与下一验证事件。",
        ],
      };

      return {
        structuredContent,
        content: [
          {
            type: "text",
            text: `已为“${topic}”选择 ${panel.roles.length} 个席位。请先完成必要的当前证据检索，再依照 completionContract 开展辩论与复盘；不要直接把规则骨架当成事实结论。`,
          },
        ],
      };
    },
  );

  server.registerTool(
    "render_debate_report",
    {
      title: "Render debate secretary report",
      description:
        "Use last, after research, debate, forecast audit, and scenario synthesis are complete. Renders the model-checked final record; do not call with draft or unverified content.",
      inputSchema: {
        topic: z.string().min(1),
        asOf: z.string(),
        executiveSummary: z.string(),
        roles: z.array(renderRoleSchema).min(3).max(10),
        scenarios: z.array(renderScenarioSchema).length(3),
        audit: z.array(renderAuditSchema).max(20),
        sources: z.array(renderSourceSchema).max(20),
      },
      outputSchema: {
        topic: z.string(),
        asOf: z.string(),
        executiveSummary: z.string(),
        roles: z.array(renderRoleSchema),
        scenarios: z.array(renderScenarioSchema),
        audit: z.array(renderAuditSchema),
        sources: z.array(renderSourceSchema),
      },
      annotations: {
        readOnlyHint: true,
        openWorldHint: false,
        destructiveHint: false,
      },
      _meta: {
        ui: { resourceUri: TEMPLATE_URI },
        "openai/outputTemplate": TEMPLATE_URI,
        "openai/toolInvocation/invoking": "秘书长正在整理会议纪要…",
        "openai/toolInvocation/invoked": "会议纪要已形成。",
      },
    },
    async (report) => ({
      structuredContent: report,
      content: [
        {
          type: "text",
          text: `已渲染“${report.topic}”的圆桌纪要：${report.roles.length} 个角色、3 个条件情景、${report.sources.length} 个可点击来源。`,
        },
      ],
    }),
  );

  return server;
}

