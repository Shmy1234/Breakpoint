package report

const reportStyles = `
:root{color-scheme:dark;--bg:#101217;--panel:#171b23;--raised:#202632;--inset:#11161e;--text:#edf2f8;--muted:#aebacc;--line:#354154;--control:#7888a1;--accent:#8aa9f1;--accent-ink:#101b36;--accent-hover:#a8c0fa;--selection:#203354;--warning:#e4b46e;--warning-bg:#30261b;--success:#a5d7b3;--danger:#f09999;--danger-bg:#39272e;--success-bg:#203129;--grid:#283447;--font:"Segoe UI",system-ui,-apple-system,BlinkMacSystemFont,sans-serif;--mono:ui-monospace,SFMono-Regular,Consolas,monospace}
:root[data-theme="light"]{color-scheme:light;--bg:#f3f0e9;--panel:#fdfcf9;--raised:#eceff4;--inset:#f6f7fa;--text:#182236;--muted:#47576c;--line:#c9cfd9;--control:#66748a;--accent:#294e9f;--accent-ink:#fff;--accent-hover:#203f86;--selection:#dbe6fc;--warning:#805110;--warning-bg:#faeed8;--success:#235d3c;--danger:#962e3d;--danger-bg:#f9e8eb;--success-bg:#e3f1e6;--grid:#d5dce8}
*{box-sizing:border-box}
html{scroll-padding-top:24px}
body{margin:0;background:var(--bg);color:var(--text);font:15px/1.55 var(--font);font-variant-numeric:tabular-nums}
[hidden]{display:none!important}
h1,h2,h3,p,figure,dl{margin:0}
h1{max-width:800px;font-size:clamp(34px,4vw,58px);font-weight:650;letter-spacing:-.045em;line-height:1.05;text-wrap:balance}
h2{font-size:clamp(22px,2.4vw,30px);font-weight:650;line-height:1.2;letter-spacing:-.035em}
h3{font-weight:650;line-height:1.3;letter-spacing:-.015em}
a{color:var(--accent);text-underline-offset:4px}
button,input,select{font:inherit}
button,summary,select{cursor:pointer}
button,select,input[type="search"]{
  min-height:44px;padding:8px 12px;border:1px solid var(--control);border-radius:6px;
  background:var(--panel);color:var(--text)
}
button{font-size:14px;font-weight:600}
button:hover,select:hover,input[type="search"]:hover{background:var(--raised)}
button[aria-disabled="true"]{cursor:wait}
:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.mono,code{font-family:var(--mono)}
.muted,figcaption{color:var(--muted)}
.measure{max-width:72ch}
main{max-width:1440px;padding-inline:clamp(20px,4vw,64px);margin:auto}

.header{border-bottom:1px solid var(--line);background:var(--panel)}
.topbar{
  max-width:1440px;margin:auto;padding:10px clamp(20px,4vw,64px);
  display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:16px 40px
}
.brand{display:inline-flex;align-items:center;gap:10px;color:var(--text);font-size:18px;font-weight:700;letter-spacing:-.04em;text-decoration:none;min-height:44px}
.mark{
  display:grid;place-items:center;width:32px;height:32px;border:1px solid var(--accent);border-radius:6px;
  color:var(--accent);background:var(--selection)
}
.mark svg{width:20px;height:20px}
.nav{display:flex;flex-wrap:wrap;gap:0 24px}
.nav a{display:inline-flex;align-items:center;min-height:44px;color:var(--muted);font-size:14px;text-decoration:none}
.nav a:hover{color:var(--text);text-decoration:underline}
.header-actions{display:flex;justify-content:flex-end}
.header-actions button{gap:8px;align-items:center}
.skip{position:absolute;top:-100px;left:20px;background:var(--accent);color:var(--accent-ink);padding:12px 16px;z-index:5}
.skip:focus{top:12px}

.intro{display:grid;grid-template-columns:minmax(0,1fr) minmax(220px,29%);gap:40px;align-items:end;padding:40px 0 26px}
.report-kind{display:flex;align-items:center;gap:8px;color:var(--accent);font:13px/1.5 var(--mono);margin-bottom:12px}
.report-kind::before{content:"";width:8px;height:8px;background:currentColor;rotate:45deg}
.lead{font-size:clamp(16px,1.5vw,19px);max-width:64ch;color:var(--muted);margin-top:12px}
.scope{border-left:2px solid var(--warning);padding-left:16px}
.scope h2{font-size:16px;letter-spacing:0;color:var(--warning)}
.scope p{color:var(--muted);max-width:38ch;margin-top:5px;font-size:14px}
.run-meta{
  display:flex;gap:12px 32px;flex-wrap:wrap;align-items:baseline;padding:12px 0;
  border-block:1px solid var(--line);font-size:14px
}
.run-meta div{display:flex;align-items:baseline;gap:8px}
.run-meta dt{color:var(--muted)}
.run-meta dd{margin:0;font:600 14px/1.5 var(--mono);overflow-wrap:anywhere}
.metrics{
  display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-bottom:1px solid var(--line);
  background:var(--panel);margin-bottom:40px
}
.metrics article{padding:16px 20px;border-right:1px solid var(--line)}
.metrics article:last-child{border-right:0}
.metrics p{font-size:14px;font-weight:600}
.metrics strong{display:block;font:38px/1.2 var(--mono);letter-spacing:-.06em;margin-block:5px;overflow-wrap:anywhere}
.metrics article:first-child strong{color:var(--warning)}
.metrics small{font:13px var(--font);letter-spacing:0;color:var(--muted)}
.metrics span{display:block;font-size:13px;color:var(--muted)}

.report-section{border-bottom:1px solid var(--line);padding-bottom:36px;margin-bottom:36px}
.section-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 18px;margin-bottom:8px}
.section-meta{font:13px/1.5 var(--mono);color:var(--muted)}
.workbench{display:grid;grid-template-columns:minmax(0,1fr) minmax(268px,29%);gap:20px;margin-top:18px}
.diagram,.inspector{border:1px solid var(--line);border-radius:8px;background:var(--panel);min-width:0}
.graph-tools{padding:12px 16px;gap:12px;align-items:center;flex-wrap:wrap;border-bottom:1px solid var(--line)}
.graph-tools label{font-size:14px;font-weight:600}
.graph-tools select{min-width:154px}
.graph-scroll{
  overflow:auto;background-color:var(--inset);background-image:radial-gradient(var(--grid) 1px,transparent 1px);
  background-size:20px 20px;padding:8px;
}
.graph-scroll:focus-visible{outline-offset:-4px}
.graph-scroll svg{display:block;width:100%;height:auto;min-width:720px;max-height:380px}
.graph-scroll rect{fill:var(--panel);stroke:var(--control);stroke-width:1}
.graph-scroll line,.graph-scroll marker path{stroke:var(--accent);stroke-width:1.4}
.graph-scroll text{fill:var(--text);font:600 14px var(--mono)}
.graph-scroll .edge-label{
  font-size:12px;fill:var(--muted);paint-order:stroke;stroke:var(--inset);
  stroke-width:5px;stroke-linejoin:round
}
.graph-scroll .selected rect{fill:var(--selection);stroke:var(--accent);stroke-width:3}
.graph-scroll .selected line{stroke-width:3}
.graph-scroll .selected text{font-weight:700}
.enhanced .graph-scroll [data-service]{cursor:pointer}
figcaption{font-size:14px;padding:12px 16px}
.graph-details{padding:0 16px 8px}
summary{min-height:44px;padding:10px 0;color:var(--accent);font-size:14px;font-weight:600}
summary:hover{text-decoration:underline}
details p{margin-block:8px 14px;color:var(--muted)}
.inspector{align-self:start;border-top:2px solid var(--accent)}
.inspector-head{padding:14px 16px;border-bottom:1px solid var(--line)}
.inspector-head h3{font-size:18px}
.inspector-head p{font-size:13px;color:var(--muted);margin-top:4px}
.case-index{list-style:none;margin:0;padding:0}
.case-index li+li{border-top:1px solid var(--line)}
.case-index a{display:grid;gap:5px;padding:12px 16px;color:var(--text);overflow-wrap:anywhere;text-decoration:none}
.case-index a:hover{background:var(--raised)}
.case-index a:focus-visible{outline-offset:-4px}
.case-index a:hover strong{text-decoration:underline;text-underline-offset:4px}
.case-index strong{font:600 14px/1.4 var(--mono)}
.case-index small{color:var(--muted);font-size:13px}
.case-index .index-arrow{display:flex;justify-content:space-between;align-items:start;gap:8px}
.index-arrow span{color:var(--accent)}
.inspector .empty{border:0;border-radius:0;background:none;padding:16px;text-align:left}

.table-scroll{overflow:auto;margin-top:12px}
.table-scroll:focus-visible{outline-offset:-3px}
table{width:100%;border-collapse:collapse;text-align:left;font-size:14px}
caption{text-align:left;padding:8px 12px;color:var(--muted);font-size:13px}
thead{background:var(--raised)}
th{font-weight:650}
td,th{padding:10px 12px;border-bottom:1px solid var(--line);vertical-align:middle}
tbody tr:hover,tbody tr.selected{background:var(--selection)}
tbody tr.selected th{border-left:3px solid var(--accent);padding-left:9px}
.num{text-align:right}
.verdict{display:inline-block;font-size:12px;font-weight:700;border:1px solid currentColor;border-radius:4px;padding:2px 7px;white-space:nowrap}
.danger{background:var(--danger-bg);color:var(--danger)}
.success{background:var(--success-bg);color:var(--success)}
.filters{
  flex-wrap:wrap;align-items:end;gap:12px 16px;margin-top:16px;padding:12px;
  background:var(--raised);border:1px solid var(--line);border-radius:8px
}
.filters label{font-size:14px;font-weight:600;color:var(--text)}
.filters input[type="search"],.filters select{display:block;margin-top:4px}
.filters input[type="search"]{width:290px;max-width:100%}
.filters input::placeholder{color:var(--muted)}
.check{display:flex;align-items:center;gap:8px;min-height:44px;cursor:pointer}
.check input{width:18px;height:18px;accent-color:var(--accent);margin:0}
.filters p{font-size:13px;align-self:center;margin-left:auto}
.empty{margin-top:12px;text-align:center;padding:24px 16px;background:var(--panel);border:1px solid var(--line);border-radius:8px}
.empty p{color:var(--muted);max-width:60ch;margin:6px auto 12px}
.empty code{overflow-wrap:anywhere}
#filter-empty{min-height:104px}
.notice{padding:12px 16px;border-left:2px solid var(--warning);background:var(--warning-bg);margin-top:16px;color:var(--text);font-size:14px}

.failure-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-top:18px}
.failure{
  min-width:0;display:flex;flex-direction:column;padding:16px 20px;
  border:1px solid var(--line);border-top:2px solid var(--danger);border-radius:8px;background:var(--panel)
}
.failure .section-head{justify-content:space-between;align-items:center}
.failure h3{font:650 18px/1.4 var(--mono);margin-bottom:8px;overflow-wrap:anywhere}
.failure>p{color:var(--muted)}
.failure dl{margin-top:12px}
.failure dl div{padding:8px 0;border-top:1px solid var(--line)}
.failure dt{color:var(--muted);font-size:13px}
.failure dd{margin:4px 0 0;font-size:14px;overflow-wrap:anywhere}
.reduction{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px}
.reduction .mono{font-weight:650}
.reduction .retained{color:var(--accent)}
.reduction .reduction-arrow{color:var(--warning)}
.command-head{margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:12px;border-top:1px solid var(--line);padding-top:10px}
.command-head span{font-weight:600;font-size:14px}
pre{
  background:var(--inset);border:1px solid var(--line);padding:10px 12px;border-radius:6px;
  margin:8px 0 0;font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.65
}
pre code{display:block;user-select:all}
.copy-status{min-height:20px;font-size:13px;margin-top:4px}
.failure-grid>.empty{grid-column:1/-1;margin-top:0}

.replay-scene{margin-top:16px;border:1px solid var(--line);border-radius:8px;background:var(--panel);padding:16px 18px}
.replay-path,.replay-nodes,.replay-invariant{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px}
.replay-path{justify-content:space-between}
.replay-nodes .mono{padding:3px 8px;border:1px solid var(--control);border-radius:5px;background:var(--inset);color:var(--accent)}
.replay-invariant>span{color:var(--muted);font-size:13px}
.replay-invariant strong{font-size:14px;overflow-wrap:anywhere}
.replay-frame{flex-direction:column;gap:10px;padding-top:14px;margin-top:14px;border-top:1px solid var(--line)}
#replay-frame{font-size:13px}
.replay-track{height:6px;border-radius:3px;background:var(--raised);overflow:hidden}
#replay-fill{height:100%;transform-origin:left;background:var(--accent);border-radius:3px}
.replay-controls{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.replay-controls button[aria-disabled="true"]{cursor:default;color:var(--muted);background:var(--inset)}
.replay-controls label{display:flex;align-items:center;flex:1 1 230px;flex-wrap:wrap;gap:4px 10px;min-width:0;font-size:14px}
.replay-controls input{min-width:0;flex:1 1 85px;min-height:28px;margin:0;accent-color:var(--accent)}
.replay-status,.visually-hidden{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.replay-history{margin-top:6px}
.replay-history ol{font-size:14px;color:var(--muted);padding-left:26px;margin:0 0 8px}
.replay-history li+li{margin-top:4px}
.trace-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-top:14px}
.trace-pair figure{border:1px solid var(--line);border-radius:8px;background:var(--panel);min-width:0}
.trace-pair figcaption{border-bottom:1px solid var(--line);color:var(--text);font-weight:600}
.trace-rows{list-style:none;margin:0;padding:0}
.trace-rows li{padding:6px 12px 6px 14px;border-left:2px solid transparent}
.trace-rows li+li{border-top:1px solid var(--line)}
.trace-rows .trace-affected{border-left-color:var(--accent);background:var(--selection)}
.trace-call{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:0 10px;font-size:14px}
.trace-meta{font:12px/1.6 var(--mono);color:var(--muted);overflow-wrap:anywhere}
.trace-note{font-size:13px;margin-top:10px}
footer{max-width:1440px;margin:auto;padding:0 clamp(20px,4vw,64px) 32px;display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center;color:var(--muted);font-size:14px}
footer p{flex:1}
footer .brand{font-size:16px}
.noscript{max-width:1440px;margin:0 auto 24px;padding:0 20px;color:var(--muted)}
[data-enhance]{display:none}
.enhanced [data-enhance]{display:flex}
.enhanced button[data-enhance]{display:inline-flex}

@media(max-width:1100px){
  .workbench{grid-template-columns:minmax(0,1fr)}
  .case-index{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr))}
  .case-index li+li{border-top:0;border-left:1px solid var(--line)}
}
@media(max-width:800px){
  .topbar{grid-template-columns:1fr auto;gap:0 12px;padding-block:6px 0}
  .nav{grid-column:1/-1;grid-row:2;border-top:1px solid var(--line);margin-top:4px;gap:0 16px}
  .intro{grid-template-columns:1fr;align-items:start;gap:16px;padding:28px 0 20px}
  .scope p{max-width:60ch}
  .metrics{grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:28px}
  .metrics article{padding:12px}
  .metrics article:nth-child(2){border-right:0}
  .metrics article:nth-child(-n+2){border-bottom:1px solid var(--line)}
  .metrics strong{font-size:32px}
  .report-section{padding-bottom:24px;margin-bottom:28px}
  .filters p{margin-left:0}
  .failure-grid,.trace-pair{grid-template-columns:minmax(0,1fr)}
  #experiments,#comparison table{min-width:600px}
}
@media(max-width:500px){
  .run-meta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px}
  .run-meta div{display:grid;gap:2px}
  .section-head{gap:5px 12px}
  .search-field,.filters input[type="search"]{width:100%}
  .filters p{flex-basis:100%}
  .case-index{display:block}
  .case-index li+li{border-left:0;border-top:1px solid var(--line)}
  footer p{flex-basis:100%;order:3}
}
@media(prefers-reduced-motion:no-preference){
  button,select,a{transition:background-color .12s,border-color .12s,color .12s}
}
@media(forced-colors:active){
  .graph-scroll rect,.graph-scroll line,.graph-scroll marker path{stroke:CanvasText}
  .graph-scroll text{fill:CanvasText}
  .graph-scroll .edge-label{stroke:Canvas}
  .graph-scroll .selected rect,.graph-scroll .selected line{stroke:Highlight}
  .replay-track{border:1px solid CanvasText}
  #replay-fill{forced-color-adjust:none;background:Highlight}
  .trace-rows .trace-affected{border-left-color:Highlight}
}
@page{margin:14mm}
@media print{:root,:root[data-theme="light"]{color-scheme:light;--bg:#fff;--panel:#fff;--raised:#f4f4f4;--inset:#fff;--text:#111;--muted:#444;--line:#aaa;--accent:#294e9f;--warning:#805110;--warning-bg:#fff;--danger:#962e3d;--danger-bg:#fff;--success:#235d3c;--success-bg:#fff}
  .header,.filters,button,footer,.skip,.copy-status,#filter-empty,.inspector,[data-enhance]{display:none!important}
  main{max-width:none;padding:0}
  .intro{padding:0 0 12px;grid-template-columns:1fr;gap:8px}
  .scope{padding:0;border:0}
  .workbench{display:block}
  .metrics,.report-section{margin-bottom:16px}
  .report-section{padding-bottom:16px}
  h2,h3,caption{break-after:avoid}
  figure,.metrics,.failure,tr{break-inside:avoid}
  .failure-grid{display:block}
  .failure{margin-bottom:12px}
  .graph-scroll,.table-scroll{overflow:visible}
  .graph-scroll{background-image:none}
  .graph-scroll svg{min-width:0;max-height:none}
  #experiments,#comparison table{min-width:0}
  #experiment-region[hidden]{display:block!important}
  #experiments tr[hidden]{display:table-row!important}
}
`
