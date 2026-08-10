import Link from "next/link";
import { McpConnectGuide } from "./McpConnectGuide";

export const metadata = {
  title: "ChatGPT 入口 · Debate Council",
  description: "把 Debate & Forecast 圆桌作为只读 MCP 工具接入 ChatGPT。",
};

export default function ChatGPTEntryPage() {
  return (
    <main className="chatgpt-entry">
      <nav>
        <Link href="/">← 返回圆桌工作台</Link>
        <span>ENTRANCE II · CHATGPT</span>
      </nav>

      <header className="entry-hero">
        <p>使用 ChatGPT 自己的模型与检索能力</p>
        <h1>把同一张圆桌，召集进 ChatGPT。</h1>
        <p>
          这个入口不需要把 Plus 额度变成网页 API。ChatGPT 负责研究、推理与写作；
          我们的 MCP 工具负责动态选角、质询纪律、复盘口径和秘书处可视化。
        </p>
      </header>

      <section className="entry-grid">
        <article>
          <span>01</span>
          <h2>连接</h2>
          <p>在 ChatGPT 设置中开启 Developer mode，进入 Plugins，新增一个 MCP 连接。</p>
          <McpConnectGuide />
          <a
            className="button primary entry-link"
            href="https://chatgpt.com/plugins"
            target="_blank"
            rel="noreferrer"
          >
            打开 ChatGPT Plugins
          </a>
        </article>

        <article>
          <span>02</span>
          <h2>召集</h2>
          <p>新建 Work 对话，启用刚才的连接，然后直接描述议题和希望复盘的旧预测。</p>
          <blockquote>
            用 Debate &amp; Forecast 对“AI 基建行情处于什么阶段”做多角色辩论；
            结合当前证据复盘上次判断，最后渲染秘书处纪要。
          </blockquote>
        </article>

        <article>
          <span>03</span>
          <h2>核验</h2>
          <p>
            ChatGPT 会先调用 <code>prepare_debate</code>，完成研究与辩论后，再调用
            <code>render_debate_report</code>。来源应当可点击，三情景概率合计为 100。
          </p>
          <ul>
            <li>这是只读工具，不会替你交易或修改外部数据。</li>
            <li>Developer mode 是否可见仍取决于账号与工作区策略。</li>
            <li>公开发布到插件目录仍需在 ChatGPT 中完成审核与提交。</li>
          </ul>
        </article>
      </section>

      <section className="entry-boundary">
        <strong>两个入口，一套纪律</strong>
        <p>
          网页“规则推演”零 API 成本；网页“AI 深度推演”使用 OpenAI Platform API，单独计费；
          ChatGPT 入口使用当前 ChatGPT 会话可用的模型与检索能力。
        </p>
      </section>
    </main>
  );
}

