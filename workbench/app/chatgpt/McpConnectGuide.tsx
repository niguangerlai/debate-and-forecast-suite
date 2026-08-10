"use client";

import { useState } from "react";

const PUBLIC_MCP_ENDPOINT =
  "https://debate-council-mcp.meishanlu33.chatgpt.site/api/mcp";

export function McpConnectGuide() {
  const [copied, setCopied] = useState(false);

  async function copyEndpoint() {
    await navigator.clipboard.writeText(PUBLIC_MCP_ENDPOINT);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="mcp-endpoint-card">
      <span>STREAMABLE HTTP ENDPOINT</span>
      <code>{PUBLIC_MCP_ENDPOINT}</code>
      <button type="button" className="button primary" onClick={copyEndpoint}>
        {copied ? "已复制" : "复制 MCP 地址"}
      </button>
    </div>
  );
}
