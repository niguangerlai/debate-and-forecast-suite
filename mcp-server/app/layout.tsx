import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Debate Council MCP · 只读辩论协议",
  description: "面向 ChatGPT 与 Agent 的公开只读多角色辩论与预测复盘 MCP 服务。",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
