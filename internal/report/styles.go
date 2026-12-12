package report

const reportStyles = `
:root{color-scheme:dark;--bg:#111c26;--panel:#1b2a36;--raised:#223442;--inset:#0d1720;--text:#e5edf4;--muted:#9dafbc;--line:#35495a;--control:#6f8799;--accent:#e6a26d;--accent-ink:#1a1108;--accent-hover:#f0b887;--selection:#263a4c;--warning:#f0c674;--warning-bg:#2e2a1f;--success:#a9d8b8;--danger:#f2a3a3;--danger-bg:#3a2530;--success-bg:#1d3329;--grid:#1a2834;--edge:#58707f;--font:"IBM Plex Sans","Segoe UI",system-ui,-apple-system,BlinkMacSystemFont,sans-serif;--mono:"IBM Plex Mono",ui-monospace,SFMono-Regular,Consolas,monospace}
*{box-sizing:border-box}
html{scroll-padding-top:24px}
body{margin:0;background:var(--bg);color:var(--text);font:15px/1.55 var(--font);font-variant-numeric:tabular-nums}
[hidden]{display:none!important}
h1,h2,h3,p,figure,dl{margin:0}
h1{font-size:clamp(28px,2.6vw,36px);font-weight:700;letter-spacing:-.02em;line-height:1.15}
h2{font-size:20px;font-weight:700;line-height:1.25;letter-spacing:-.01em}
h3{font-size:16px;font-weight:700;line-height:1.3}
a{color:var(--accent);text-underline-offset:4px}
a:hover{color:var(--accent-hover)}
button,input,select{font:inherit}
button,summary,select{cursor:pointer}
button,select,input[type="search"]{
  min-height:44px;padding:8px 12px;border:1px solid var(--control);border-radius:6px;
  background:var(--inset);color:var(--text)
}
button{font-size:14px;font-weight:600}
button:hover,select:hover,input[type="search"]:hover{background:var(--raised)}
button[aria-disabled="true"]{cursor:wait}
:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.mono,code{font-family:var(--mono)}
.muted,figcaption{color:var(--muted)}
.measure{max-width:72ch}
.eyebrow{font:600 12px/1.4 var(--mono);color:var(--muted);letter-spacing:.04em;text-transform:uppercase;margin-bottom:4px}
main{max-width:1440px;padding-inline:clamp(16px,3.4vw,48px);margin:auto}

.header{border-bottom:1px solid var(--line)}
.topbar{
  max-width:1440px;margin:auto;padding:6px clamp(16px,3.4vw,48px);
  display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:0 40px
}
.brand{display:inline-flex;align-items:center;gap:10px;color:var(--text);font-size:18px;font-weight:700;text-decoration:none;min-height:44px}
.brand:hover{color:var(--text)}
.mark{display:grid;place-items:center;width:28px;height:28px;color:var(--accent)}
.mark svg{width:22px;height:22px}
.nav{display:flex;flex-wrap:wrap;gap:0 24px}
.nav a{display:inline-flex;align-items:center;min-height:44px;color:var(--muted);font-size:14px;text-decoration:none;border-bottom:2px solid transparent}
.nav a:hover{color:var(--text);border-bottom-color:var(--line)}
.header-status{font:12px/1.4 var(--mono);color:var(--muted)}
.skip{position:absolute;top:-100px;left:20px;background:var(--accent);color:var(--accent-ink);padding:12px 16px;z-index:5}
.skip:focus{top:12px}

.intro{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:16px 40px;padding:28px 0 18px;border-bottom:1px solid var(--line)}
.lead{font-size:15px;max-width:64ch;color:var(--muted);margin-top:6px}
.run-meta{display:flex;gap:8px 28px;flex-wrap:wrap;align-items:baseline;font-size:14px}
.run-meta div{display:grid;gap:0}
.run-meta dt{color:var(--muted);font-size:12px}
.run-meta dd{margin:0;font:600 14px/1.5 var(--mono);overflow-wrap:anywhere}

.workbench{display:grid;grid-template-columns:300px minmax(0,1fr);gap:0 32px;margin:24px 0 40px}
.inspector{align-self:start;position:sticky;top:16px;background:var(--panel);border-radius:6px;min-width:0}
.inspector-head{padding:18px 20px 12px}
.case-index{list-style:none;margin:0;padding:0 8px;counter-reset:case}
.case-index li{position:relative}
.case-index a{
  display:grid;gap:4px;padding:12px 12px 12px 22px;color:var(--text);overflow-wrap:anywhere;text-decoration:none;
  border-radius:4px;border-left:2px solid transparent
}
.case-index li::before{content:"";position:absolute;left:12px;top:0;bottom:0;border-left:1px solid var(--line)}
.case-index li:first-child::before{top:20px}
.case-index li:last-child::before{bottom:calc(100% - 20px)}
.case-index a::before{content:"";position:absolute;left:8px;top:17px;width:9px;height:9px;border-radius:50%;background:var(--panel);border:2px solid var(--danger)}
.case-index a:hover{background:var(--raised)}
.case-index a:focus-visible{outline-offset:-3px}
.case-index a[aria-current="true"]{background:var(--selection)}
.case-index a[aria-current="true"]::before{background:var(--danger)}
.case-position{font:12px/1.4 var(--mono);color:var(--muted)}
.case-index strong{font:600 14px/1.4 var(--mono)}
.case-index small{color:var(--muted);font:12px/1.5 var(--mono)}
.case-index .index-arrow{display:flex;justify-content:space-between;align-items:start;gap:8px}
.index-arrow span{color:var(--accent)}
.inspector .empty{border:0;border-radius:0;background:none;padding:8px 20px 16px;text-align:left;margin:0}
.inspector-summary{margin-top:8px;padding:16px 20px 20px;border-top:1px solid var(--line)}
.inspector-summary h3{font-size:13px;color:var(--muted);font-weight:600;margin-bottom:8px}
.metrics{display:grid;gap:0}
.metrics div{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:6px 0;border-bottom:1px solid var(--line)}
.metrics dt{font-size:13px;color:var(--muted)}
.metrics dd{margin:0;font:600 14px/1.4 var(--mono);text-align:right}
.metrics div:first-child dd{color:var(--warning)}
.text-action{display:inline-flex;align-items:center;gap:6px;min-height:44px;font-size:14px;font-weight:600;text-decoration:none}
.text-action:hover{text-decoration:underline}

.investigation{min-width:0;display:grid;gap:24px;align-content:start}
.diagram{min-width:0}
.graph-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:12px 24px;margin-bottom:12px}
.graph-tools{gap:12px 16px;align-items:end;flex-wrap:wrap}
.graph-tools label{display:grid;gap:4px;font-size:13px;font-weight:600;color:var(--muted)}
.graph-tools select{min-width:180px;color:var(--text)}
.graph-scroll{
  overflow:auto;background-color:var(--inset);background-image:radial-gradient(var(--grid) 1px,transparent 1px);
  background-size:18px 18px;padding:12px;border:1px solid var(--line);border-radius:6px
}
.graph-scroll:focus-visible{outline-offset:-4px}
.graph-scroll svg{display:block;width:100%;height:auto;min-width:720px;max-height:400px}
.graph-scroll rect{fill:var(--panel);stroke:var(--control);stroke-width:1}
.graph-scroll .edge-line,.graph-scroll marker path{fill:none;stroke:var(--edge);stroke-width:1.5}
.graph-scroll .edge-hit{fill:none;stroke:transparent;stroke-width:14}
.graph-scroll text{fill:var(--text);font:500 14px var(--mono)}
.graph-scroll .edge-label{
  font-size:12px;fill:var(--muted);paint-order:stroke;stroke:var(--inset);
  stroke-width:5px;stroke-linejoin:round
}
.graph-scroll .implicated .edge-line{stroke:var(--danger);stroke-dasharray:5 4}
.graph-scroll .live-edge .edge-line{stroke:var(--danger);stroke-width:3;stroke-dasharray:none}
.graph-scroll .selected rect{fill:var(--selection);stroke:var(--accent);stroke-width:2}
.graph-scroll .selected .edge-line{stroke:var(--accent);stroke-width:2.6;stroke-dasharray:none}
.graph-scroll .selected .edge-label{fill:var(--accent)}
.graph-scroll .selected text{font-weight:700}
.enhanced .graph-scroll [data-service],.enhanced .graph-scroll [data-caller]{cursor:pointer}
figcaption{font-size:13px;padding:8px 0 0}
.graph-details{margin-top:4px}
summary{min-height:44px;padding:10px 0;color:var(--accent);font-size:14px;font-weight:600}
summary:hover{text-decoration:underline}
details p{margin-block:8px 14px;color:var(--muted)}

.reproduction-drawer{background:var(--panel);border-radius:6px;border-top:2px solid var(--accent);padding:16px 20px 20px;min-width:0}
.drawer-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:8px 20px}

.table-scroll{overflow:auto;margin-top:12px}
.table-scroll:focus-visible{outline-offset:-3px}
table{width:100%;border-collapse:collapse;text-align:left;font-size:14px}
caption{text-align:left;padding:8px 12px;color:var(--muted);font-size:13px}
thead{background:var(--panel)}
th{font-weight:650}
td,th{padding:10px 12px;border-bottom:1px solid var(--line);vertical-align:middle}
tbody tr:hover,tbody tr.selected{background:var(--selection)}
tbody tr.selected th{border-left:3px solid var(--accent);padding-left:9px}
.num{text-align:right}
.verdict{display:inline-block;font-size:12px;font-weight:700;border:1px solid currentColor;border-radius:4px;padding:2px 7px;white-space:nowrap}
.danger{background:var(--danger-bg);color:var(--danger)}
.success{background:var(--success-bg);color:var(--success)}
.filters{flex-wrap:wrap;align-items:end;gap:12px 16px;margin-top:16px;padding:12px 0;border-block:1px solid var(--line)}
.filters label{font-size:13px;font-weight:600;color:var(--muted)}
.filters input[type="search"],.filters select{display:block;margin-top:4px}
.filters input[type="search"]{width:290px;max-width:100%}
.filters input::placeholder{color:var(--muted)}
.check{display:flex;align-items:center;gap:8px;min-height:44px;cursor:pointer;color:var(--text)!important}
.check input{width:18px;height:18px;accent-color:var(--accent);margin:0}
.filters p{font-size:13px;align-self:center;margin-left:auto}
.empty{margin-top:12px;text-align:center;padding:24px 16px;background:var(--panel);border:1px solid var(--line);border-radius:6px}
.empty p{color:var(--muted);max-width:60ch;margin:6px auto 12px}
.empty code{overflow-wrap:anywhere}
#filter-empty{min-height:104px}
.notice{padding:12px 16px;border-left:2px solid var(--warning);background:var(--warning-bg);margin-top:16px;color:var(--text);font-size:14px}

.failure-grid{display:grid;gap:16px;margin-top:12px}
.failure{min-width:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:4px 28px;padding-top:12px;border-top:1px solid var(--line)}
.failure>*{grid-column:1}
.failure .command-head,.failure pre,.failure .copy-status{grid-column:2}
.failure .command-head{grid-row:1}
.failure pre{grid-row:2 / span 3;align-self:start}
.enhanced .failure-grid .failure{display:none}
.enhanced .failure-grid .failure.selected{display:grid}
.failure .section-head{justify-content:space-between;align-items:center;margin:0}
.failure h3{font:650 17px/1.4 var(--mono);overflow-wrap:anywhere}
.failure>p{color:var(--muted);font-size:14px}
.failure dl div{padding:6px 0;border-top:1px solid var(--line)}
.failure dl div:first-child{border-top:0}
.failure dt{color:var(--muted);font-size:12px}
.failure dd{margin:2px 0 0;font-size:14px;overflow-wrap:anywhere}
.reduction{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px}
.reduction .mono{font-weight:650}
.reduction .retained{color:var(--accent)}
.reduction .reduction-arrow{color:var(--muted)}
.command-head{display:flex;align-items:start;justify-content:space-between;gap:12px}
.command-head p{font-size:13px;margin-top:2px}
.command-head button{border-color:var(--accent);color:var(--text);flex:none}
.command-head button:hover{background:var(--selection)}
pre{
  background:var(--inset);border:1px solid var(--line);padding:12px 14px;border-radius:6px;
  margin:8px 0 0;font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.65
}
pre code{display:block;user-select:all}
.copy-status{min-height:20px;font-size:13px;margin-top:4px}
.failure-grid>.empty{margin-top:0}
.section-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 18px;margin-bottom:8px}
.section-meta{font:13px/1.5 var(--mono);color:var(--muted)}
.report-section{border-top:1px solid var(--line);padding:28px 0 12px;margin-bottom:24px}

.replay-scene{margin-top:16px;border-radius:6px;background:var(--panel);padding:16px 18px}
.replay-path,.replay-nodes,.replay-invariant{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px}
.replay-path{justify-content:space-between}
.replay-nodes .mono{padding:3px 8px;border:1px solid var(--accent);border-radius:4px;background:var(--inset);color:var(--text)}
.replay-nodes>span[aria-hidden]{color:var(--accent)}
.replay-invariant>span{color:var(--muted);font-size:13px}
.replay-invariant strong{font-size:14px;overflow-wrap:anywhere;color:var(--danger)}
.replay-frame{flex-direction:column;gap:10px;padding-top:14px;margin-top:14px;border-top:1px solid var(--line)}
#replay-frame{font-size:13px}
.replay-track{height:6px;border-radius:3px;background:var(--inset);overflow:hidden}
#replay-fill{height:100%;transform-origin:left;background:var(--accent);border-radius:3px}
.replay-controls{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
#replay-play{background:var(--accent);color:var(--accent-ink);border-color:var(--accent);min-width:88px}
#replay-play:hover{background:var(--accent-hover)}
.replay-controls button[aria-disabled="true"]{cursor:default;color:var(--muted);background:var(--inset)}
.replay-controls label{display:flex;align-items:center;flex:1 1 230px;flex-wrap:wrap;gap:4px 10px;min-width:0;font-size:14px}
.replay-controls input{min-width:0;flex:1 1 85px;min-height:28px;margin:0;accent-color:var(--accent)}
.replay-status,.visually-hidden{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.replay-history{margin-top:6px}
.replay-history ol{font-size:14px;color:var(--muted);padding-left:26px;margin:0 0 8px}
.replay-history li+li{margin-top:4px}
.trace-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;margin-top:16px}
.trace-pair figure{min-width:0;border-top:1px solid var(--line)}
.trace-pair figcaption{color:var(--text);font-weight:600;padding:10px 0 8px}
.trace-rows{list-style:none;margin:0;padding:0}
.trace-rows li{padding:6px 12px 6px 14px;border-left:2px solid transparent}
.trace-rows li+li{border-top:1px solid var(--line)}
.trace-rows .trace-affected{border-left-color:var(--accent);background:var(--selection)}
.trace-call{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:0 10px;font-size:14px}
.trace-meta{font:12px/1.6 var(--mono);color:var(--muted);overflow-wrap:anywhere}
.trace-note{font-size:13px;margin-top:10px}
footer{max-width:1440px;margin:auto;padding:16px clamp(16px,3.4vw,48px) 32px;border-top:1px solid var(--line);display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center;color:var(--muted);font-size:14px}
footer p{flex:1}
footer .brand{font-size:16px}
.noscript{max-width:1440px;margin:0 auto 24px;padding:0 20px;color:var(--muted)}
[data-enhance]{display:none}
.enhanced [data-enhance]{display:flex}
.enhanced button[data-enhance]{display:inline-flex}

@media(max-width:1100px){
  .workbench{grid-template-columns:240px minmax(0,1fr);gap:0 20px}
  .failure{grid-template-columns:minmax(0,1fr)}
  .failure .command-head,.failure pre,.failure .copy-status{grid-column:1}
  .failure .command-head,.failure pre{grid-row:auto}
  .failure .command-head{margin-top:8px}
}
@media(max-width:800px){
  .topbar{grid-template-columns:1fr auto;gap:0 12px;padding-block:4px 0}
  .nav{grid-column:1/-1;grid-row:2;gap:0 18px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}
  .nav a{white-space:nowrap}
  .intro{padding:20px 0 14px}
  .run-meta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 16px;width:100%}
  .workbench{grid-template-columns:minmax(0,1fr);gap:20px;margin-top:16px}
  .inspector{position:static}
  .investigation{gap:20px}
  .graph-tools,.graph-tools label{width:100%}
  .graph-tools select{width:100%}
  .reproduction-drawer{padding:14px 14px 16px}
  .filters p{margin-left:0}
  .trace-pair{grid-template-columns:minmax(0,1fr)}
  #experiments,#comparison table{min-width:600px}
}
@media(max-width:500px){
  .header-status{display:none}
  .topbar{grid-template-columns:1fr}
  .section-head{gap:5px 12px}
  .search-field,.filters input[type="search"]{width:100%}
  .filters p{flex-basis:100%}
  .command-head{flex-wrap:wrap}
  .command-head button{width:100%}
  footer p{flex-basis:100%;order:3}
}
@media(prefers-reduced-motion:no-preference){
  button,select,a{transition:background-color .12s,border-color .12s,color .12s}
  .graph-scroll .edge-line,.graph-scroll rect{transition:stroke .14s,fill .14s}
  .graph-scroll .flash .edge-line{animation:edge-flash .6s ease-out 1}
  .enhanced .failure-grid .failure.selected{animation:drawer-in .2s ease-out}
}
@keyframes edge-flash{0%{stroke-width:6}100%{stroke-width:2.6}}
@keyframes drawer-in{from{opacity:.4}to{opacity:1}}
@media(forced-colors:active){
  .graph-scroll rect,.graph-scroll .edge-line,.graph-scroll marker path{stroke:CanvasText}
  .graph-scroll text{fill:CanvasText}
  .graph-scroll .edge-label{stroke:Canvas}
  .graph-scroll .selected rect,.graph-scroll .selected .edge-line{stroke:Highlight}
  .replay-track{border:1px solid CanvasText}
  #replay-fill{forced-color-adjust:none;background:Highlight}
  .trace-rows .trace-affected{border-left-color:Highlight}
}
@page{margin:14mm}
@media print{:root{color-scheme:light;--bg:#fff;--panel:#fff;--raised:#f4f4f4;--inset:#fff;--text:#111;--muted:#444;--line:#aaa;--accent:#8a4a12;--warning:#805110;--warning-bg:#fff;--danger:#962e3d;--danger-bg:#fff;--success:#235d3c;--success-bg:#fff}
  .header,.filters,button,footer,.skip,.copy-status,#filter-empty,[data-enhance],.text-action{display:none!important}
  main{max-width:none;padding:0}
  .intro{padding:0 0 12px}
  .workbench{display:block}
  .inspector{position:static;margin-bottom:16px}
  .report-section{padding-bottom:16px;margin-bottom:16px}
  h2,h3,caption{break-after:avoid}
  figure,.failure,tr{break-inside:avoid}
  .enhanced .failure-grid .failure,.failure{display:block!important;margin-bottom:12px}
  .graph-scroll,.table-scroll{overflow:visible}
  .graph-scroll{background-image:none}
  .graph-scroll svg{min-width:0;max-height:none}
  #experiments,#comparison table{min-width:0}
  #experiment-region[hidden]{display:block!important}
  #experiments tr[hidden]{display:table-row!important}
}
`
