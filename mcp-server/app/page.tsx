export default function Home() {
  return (
    <main>
      <section className="hero" aria-labelledby="service-title">
        <div className="sigil" aria-hidden="true">
          <span>△</span>
        </div>
        <p className="eyebrow">DEBATE COUNCIL · PUBLIC MCP</p>
        <h1 id="service-title">让分歧成为<br />可检验的推演</h1>
        <p className="lede">
          面向 ChatGPT 与其他 Agent 的公开、无状态、只读辩论协议。它按议题动态选角，
          强制角色交叉质询，并把研究后的结论整理成秘书处报告。
        </p>
        <div className="endpoint" aria-label="MCP endpoint">
          <span>STREAMABLE HTTP ENDPOINT</span>
          <code>https://debate-council-mcp.meishanlu33.chatgpt.site/api/mcp</code>
        </div>
      </section>

      <section className="protocol" aria-labelledby="protocol-title">
        <div className="section-head">
          <p className="eyebrow">PROTOCOL</p>
          <h2 id="protocol-title">两件工具，一场完整圆桌</h2>
        </div>
        <div className="tools">
          <article>
            <div className="index">01</div>
            <div>
              <h3>prepare_debate</h3>
              <p>冻结议题、动态选择利益与证据视角不同的角色，并返回证据门槛、质询骨架和三情景框架。</p>
            </div>
          </article>
          <article>
            <div className="index">02</div>
            <div>
              <h3>render_debate_report</h3>
              <p>在 Agent 完成检索、辩论与复盘后，渲染角色立场、情景概率、预测审计和可点击来源。</p>
            </div>
          </article>
        </div>
      </section>

      <section className="boundary" aria-labelledby="boundary-title">
        <div>
          <p className="eyebrow">TRUST BOUNDARY</p>
          <h2 id="boundary-title">公开，但没有写入能力</h2>
        </div>
        <ul>
          <li>不保存议题、报告或用户身份</li>
          <li>不调用模型，不持有 OpenAI API 密钥</li>
          <li>不执行交易，不修改任何外部账户</li>
          <li>实时事实与证据检索由调用它的 Agent 完成</li>
        </ul>
      </section>

      <footer>
        <span>DEBATE &amp; FORECAST · READ-ONLY MCP</span>
        <a href="https://debate-forecast-workbench.meishanlu33.chatgpt.site">打开私有推演工作台 ↗</a>
      </footer>
    </main>
  );
}
