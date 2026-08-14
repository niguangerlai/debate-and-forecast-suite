import type { CSSProperties } from "react";
import type { Stage } from "@/lib/debate-engine";

type CouncilDiagnosticsProps = {
  stage: Stage;
  roleCount: number;
  evidenceCount: number;
  citationCount: number;
  visibleTurnCount: number;
  totalTurnCount: number;
  concessionCount: number;
  disputeCount: number;
  grounded: boolean;
};

const workflow = [
  {
    id: "intake",
    label: "证据入口",
    detail: "冻结时间点、资料等级与缺口",
  },
  {
    id: "casting",
    label: "动态选角",
    detail: "按信息、激励与证伪方式分席",
  },
  {
    id: "debate",
    label: "交叉质询",
    detail: "要求回应、反证与明确让步",
  },
  {
    id: "risk",
    label: "风险审计",
    detail: "保留分歧，不用共识掩盖尾部风险",
  },
  {
    id: "memo",
    label: "条件纪要",
    detail: "输出概率、触发器、失效条件与复审点",
  },
] as const;

const stageProgress: Record<Stage, number> = {
  opening: 2,
  challenge: 3,
  rebuttal: 4,
  convergence: 5,
};

export function CouncilDiagnostics({
  stage,
  roleCount,
  evidenceCount,
  citationCount,
  visibleTurnCount,
  totalTurnCount,
  concessionCount,
  disputeCount,
  grounded,
}: CouncilDiagnosticsProps) {
  const currentStep = stageProgress[stage];
  const tracePercent = totalTurnCount
    ? Math.round((visibleTurnCount / totalTurnCount) * 100)
    : 0;

  return (
    <section className="council-diagnostics" aria-labelledby="protocol-title">
      <header className="protocol-heading">
        <div>
          <span>COUNCIL PROTOCOL</span>
          <h3 id="protocol-title">从证据到条件纪要</h3>
        </div>
        <p>
          不是让角色依次表态，而是让材料、对抗、风险与结论留下同一条审计链。
        </p>
      </header>

      <ol className="protocol-track">
        {workflow.map((item, index) => {
          const step = index + 1;
          const state = step < currentStep ? "complete" : step === currentStep ? "active" : "queued";
          return (
            <li key={item.id} data-state={state}>
              <span>{step.toFixed(1)}</span>
              <div>
                <strong>{item.label}</strong>
                <small>{item.detail}</small>
              </div>
            </li>
          );
        })}
      </ol>

      <dl className="council-observability" aria-label="本轮过程观测">
        <div>
          <dt>独立席位</dt>
          <dd>{roleCount}</dd>
          <small>动态选择，不含重复视角</small>
        </div>
        <div>
          <dt>证据入口</dt>
          <dd>{grounded ? citationCount : evidenceCount}</dd>
          <small>{grounded ? "可点击实时来源" : "规则要求，尚非实时来源"}</small>
        </div>
        <div>
          <dt>明确让步</dt>
          <dd>{concessionCount}</dd>
          <small>只有修改原判断才计入</small>
        </div>
        <div>
          <dt>保留分歧</dt>
          <dd>{disputeCount}</dd>
          <small>不会被多数意见自动抹平</small>
        </div>
        <div className="trace-meter">
          <dt>发言追踪</dt>
          <dd>{visibleTurnCount}/{totalTurnCount}</dd>
          <div aria-label={`已显示 ${tracePercent}% 发言`}>
            <span style={{ "--trace-progress": `${tracePercent}%` } as CSSProperties} />
          </div>
          <small>{tracePercent}% 已进入可审计记录</small>
        </div>
      </dl>
    </section>
  );
}
