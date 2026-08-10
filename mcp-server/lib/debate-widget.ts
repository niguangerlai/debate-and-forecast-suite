export const debateWidgetHtml = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <style>
      :root { color-scheme: dark; --gold:#d4a85f; --ink:#ece2cf; --muted:#a89a86; --panel:#12191b; --line:#4e4638; }
      * { box-sizing:border-box; }
      body { margin:0; background:#090e10; color:var(--ink); font:14px/1.55 ui-sans-serif,system-ui,sans-serif; }
      main { padding:18px; background:radial-gradient(circle at 50% 0,#2c2519 0,transparent 44%),#090e10; }
      header { border-bottom:1px solid var(--line); padding-bottom:14px; }
      .eyebrow { color:var(--gold); font:600 11px/1.2 ui-monospace,monospace; letter-spacing:.16em; text-transform:uppercase; }
      h1 { margin:6px 0 0; font:600 26px/1.15 Georgia,serif; }
      .summary { margin:14px 0; padding:14px; border:1px solid var(--line); background:rgba(18,25,27,.88); }
      .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:10px; }
      article { min-width:0; padding:12px; border:1px solid var(--line); background:var(--panel); }
      article strong { display:block; color:var(--gold); }
      article p { margin:7px 0 0; }
      .meter { height:3px; margin-top:10px; background:#252a29; }
      .meter span { display:block; height:100%; background:var(--gold); }
      section { margin-top:18px; }
      h2 { margin:0 0 9px; font:600 18px/1.2 Georgia,serif; }
      ul { margin:0; padding-left:18px; color:var(--muted); }
      a { color:var(--gold); overflow-wrap:anywhere; }
      .empty { color:var(--muted); }
    </style>
  </head>
  <body>
    <main>
      <header><div class="eyebrow">Debate Council · Secretary Record</div><h1 id="topic">等待会议结果</h1></header>
      <p class="summary" id="summary">ChatGPT 完成研究与辩论后，秘书处纪要会显示在这里。</p>
      <section><h2>列席观点</h2><div class="grid" id="roles"></div></section>
      <section><h2>条件情景</h2><div class="grid" id="scenarios"></div></section>
      <section><h2>预测复盘</h2><ul id="audit"><li class="empty">本轮没有可复盘旧预测</li></ul></section>
      <section><h2>证据来源</h2><ul id="sources"><li class="empty">等待可点击来源</li></ul></section>
    </main>
    <script>
      const roleRoot=document.getElementById('roles');
      const scenarioRoot=document.getElementById('scenarios');
      const auditRoot=document.getElementById('audit');
      const sourceRoot=document.getElementById('sources');
      function clear(node){while(node.firstChild)node.removeChild(node.firstChild)}
      function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=String(text);if(cls)node.className=cls;return node}
      function render(data){
        if(!data)return;
        document.getElementById('topic').textContent=data.topic||'圆桌推演';
        document.getElementById('summary').textContent=data.executiveSummary||'尚无秘书处总结';
        clear(roleRoot);
        (data.roles||[]).forEach(role=>{const card=el('article');card.append(el('strong',role.title),el('p',role.position));const meter=el('div',undefined,'meter');const fill=el('span');fill.style.width=Math.max(0,Math.min(100,Number(role.confidence)||0))+'%';meter.append(fill);card.append(meter);roleRoot.append(card)});
        clear(scenarioRoot);
        (data.scenarios||[]).forEach(item=>{const card=el('article');card.append(el('strong',(item.probability||0)+'% · '+item.title),el('p',item.path));scenarioRoot.append(card)});
        clear(auditRoot);
        if(!(data.audit||[]).length)auditRoot.append(el('li','本轮没有可复盘旧预测','empty'));
        (data.audit||[]).forEach(item=>auditRoot.append(el('li',item.status+' · '+item.claim+' — '+item.lesson)));
        clear(sourceRoot);
        if(!(data.sources||[]).length)sourceRoot.append(el('li','本轮未附可点击来源','empty'));
        (data.sources||[]).forEach(source=>{const li=el('li');const a=el('a',source.title||source.url);a.href=source.url;a.target='_blank';a.rel='noreferrer';li.append(a);sourceRoot.append(li)});
      }
      render(window.openai?.toolOutput);
      window.addEventListener('message',event=>{if(event.source!==window.parent)return;const message=event.data;if(message?.jsonrpc==='2.0'&&message.method==='ui/notifications/tool-result')render(message.params?.structuredContent)}, {passive:true});
    </script>
  </body>
</html>`;

