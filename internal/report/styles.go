package report

const reportStyles = `
:root{color-scheme:dark;--bg:#0b1017;--panel:#121b26;--raised:#182332;--text:#edf2f8;--muted:#a7b5c7;--line:#354359;--control:#73869f;--accent:#fb923c;--accent-ink:#181009;--success:#9bd8b1;--danger:#ffb1b8;--danger-bg:#3d242e;--success-bg:#1c3229;--font:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;--mono:ui-monospace,SFMono-Regular,Consolas,monospace}
:root[data-theme="light"]{color-scheme:light;--bg:#f4f6f9;--panel:#fff;--raised:#edf1f6;--text:#172132;--muted:#4b5d73;--line:#9aa9bc;--control:#64748b;--accent:#9a3d0a;--accent-ink:#fff;--success:#195b32;--danger:#a31c38;--danger-bg:#fbe8ed;--success-bg:#e3f3e8}
*{box-sizing:border-box}
html{scroll-padding-top:24px}
body{margin:0;background:var(--bg);color:var(--text);font:15px/1.6 var(--font);font-variant-numeric:tabular-nums}
a{color:inherit;text-underline-offset:4px}
button,input{font:inherit}
button,a,input,summary{-webkit-tap-highlight-color:transparent}
button,summary{cursor:pointer}
button{min-height:40px;padding:8px 12px;border:1px solid var(--control);border-radius:6px;background:var(--raised);color:var(--text)}
button:hover{border-color:var(--muted)}
button:disabled{cursor:wait}
button:focus-visible,a:focus-visible,input:focus-visible,summary:focus-visible,[tabindex]:focus-visible{outline:3px solid var(--accent);outline-offset:4px}
h1,h2,h3,p,figure{margin:0}
h1{font-size:clamp(36px,4.7vw,62px);font-weight:650;letter-spacing:-.05em;line-height:1.08;margin:14px 0 20px}
h1 span{color:var(--muted)}
h2{font-size:23px;font-weight:620;line-height:1.3;letter-spacing:-.025em}
h3{font-size:19px;font-weight:620;letter-spacing:-.02em}
strong{font-weight:600}
main{max-width:1280px;padding:0 32px;margin:auto}
.topbar{max-width:1440px;margin:auto;min-height:80px;padding:20px 48px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);gap:16px}
.brand{display:inline-flex;gap:12px;align-items:center;font-size:18px;font-weight:650;letter-spacing:-.025em;text-decoration:none}
.edition{font-weight:400;color:var(--muted);font-size:13px;letter-spacing:0}
.mark{width:32px;height:32px;display:grid;place-items:center;background:var(--accent);color:var(--accent-ink);border-radius:6px;position:relative;font-family:var(--mono);font-size:23px;font-weight:800}
.mark span{position:absolute;height:3px;width:27px;top:15px;left:10px;background:var(--bg);transform:rotate(-25deg)}
.header-actions{display:flex;align-items:center;gap:16px}
.badge{border:1px solid var(--line);padding:4px 9px;border-radius:5px;color:var(--muted);font-size:12px;letter-spacing:.04em;white-space:nowrap}
.nav{max-width:1280px;margin:auto;display:flex;gap:28px;padding:18px 32px;border-bottom:1px solid var(--line);overflow-x:auto}
.nav a{font-size:13px;white-space:nowrap;text-decoration:none;color:var(--muted);padding:8px 0}
.nav a:hover{color:var(--text)}
.intro{display:grid;grid-template-columns:1.6fr 1fr;gap:64px;padding:56px 0 36px;align-items:center}
.eyebrow{font:12px/1.5 var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.lead{font-size:16px;max-width:560px;color:var(--muted);line-height:1.7}
.run-meta{display:flex;flex-wrap:wrap;gap:8px 20px;margin-top:24px;font-size:13px;color:var(--muted)}
.run-meta strong{color:var(--text);font-family:var(--mono);padding-left:4px}
.scope{border-left:2px solid var(--line);padding:8px 0 8px 28px}
.scope h2{font-size:19px;margin:18px 0 10px}
.scope p{color:var(--muted);margin-bottom:24px}
.primary{display:inline-flex;align-items:center;justify-content:space-between;gap:24px;min-height:42px;padding:9px 14px;background:var(--accent);color:var(--accent-ink);border-radius:6px;font-weight:650;font-size:13px;text-decoration:none}
.primary:hover{filter:brightness(1.1)}
.metrics{display:grid;grid-template-columns:repeat(4,1fr);border:1px solid var(--line);border-radius:10px;overflow:hidden;margin-bottom:36px;background:var(--panel)}
.metrics article{padding:22px 20px;border-right:1px solid var(--line)}
.metrics article:last-child{border-right:0}
.metrics p{color:var(--muted);font-size:12px}
.metrics strong{display:block;font:38px/1.5 var(--mono);letter-spacing:-.05em}
.metrics article:first-child strong{color:var(--accent)}
.metrics small{font:12px var(--font);letter-spacing:0;color:var(--muted)}
.metrics span{display:block;font-size:12px;color:var(--muted);margin-top:4px}
.panel{border:1px solid var(--line);background:var(--panel);padding:26px;border-radius:10px;margin-bottom:28px}
.section-head{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:14px}
.section-head .eyebrow{margin-bottom:5px}
.muted,figcaption{color:var(--muted)}
.panel>p{max-width:920px}
.graph-scroll{margin:20px 0 12px;overflow:auto;background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:16px}
.graph-scroll svg{display:block;width:100%;height:auto;min-width:730px;max-height:380px}
svg rect{fill:var(--raised);stroke:var(--line)}
svg line,svg marker path{stroke:var(--muted);stroke-width:1.5}
svg text{fill:var(--text);font-family:var(--mono);font-size:13px}
.edge-label{font-size:11px;fill:var(--muted);paint-order:stroke;stroke:var(--bg);stroke-width:5px;stroke-linejoin:round}
figcaption{font-size:12px}
details{margin-top:18px}
summary{color:var(--muted);min-height:30px;padding:3px 0}
details p{margin-top:8px}
.table-scroll{overflow:auto;margin-top:18px}
table{width:100%;border-collapse:collapse;text-align:left;font-size:13px}
caption{text-align:left;padding-bottom:12px;color:var(--muted);font-size:12px}
th{font-weight:500;color:var(--muted);font-size:12px}
td,th{padding:13px 14px;border-bottom:1px solid var(--line);vertical-align:middle}
th:first-child,td:first-child{padding-left:0}
tbody tr:last-child td,tbody tr:last-child th{border-bottom:0}
tbody tr:hover{background:var(--raised)}
.mono,code{font-family:var(--mono)}
.verdict{display:inline-block;font-size:12px;font-weight:650;border:1px solid currentColor;border-radius:4px;padding:2px 6px;white-space:nowrap}
.danger{background:var(--danger-bg);color:var(--danger)}
.success{background:var(--success-bg);color:var(--success)}
.filters{display:flex;align-items:center;gap:24px;margin-top:22px}
.filters label{font-size:12px;color:var(--muted)}
.filters input[type="search"]{display:block;width:290px;max-width:100%;padding:9px 12px;min-height:40px;border:1px solid var(--control);background:var(--bg);color:var(--text);border-radius:6px;margin-top:5px}
.filters input::placeholder{color:var(--muted)}
.check{display:flex;align-items:center;gap:8px;min-height:30px;padding-top:16px}
.check input{width:18px;height:18px;accent-color:var(--accent);margin:0}
.filters p{font-size:12px;margin-left:auto;padding-top:16px}
.empty{text-align:center;padding:36px 20px}
.empty p{color:var(--muted);max-width:640px;margin:10px auto 18px}
.empty code{overflow-wrap:anywhere}
.failure-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;margin:24px 0 28px}
.failure{margin:0;min-width:0;display:flex;flex-direction:column}
.failure h3{font-family:var(--mono);font-size:17px;margin-bottom:12px;overflow-wrap:anywhere}
.failure>p{color:var(--muted)}
.failure dl{margin:20px 0 0}
.failure dl div{padding:9px 0;border-top:1px solid var(--line)}
dt{color:var(--muted);font-size:12px}
dd{margin:2px 0 0;font-size:12px;overflow-wrap:anywhere}
.failure details{font-size:12px;margin-top:12px;margin-bottom:20px}
.command-head{margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:8px}
.command-head span{font-size:12px;color:var(--muted)}
.command-head button{font-size:12px}
pre{background:var(--bg);border:1px solid var(--line);padding:14px;border-radius:6px;margin:10px 0 0;font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.8}
pre code{display:block;user-select:all}
.copy-status{min-height:20px;font-size:12px;margin-top:6px}
.notice{padding:14px 16px;border:1px solid var(--line);border-radius:6px;margin-top:20px!important;color:var(--muted);font-size:12px}
.failure-grid>.empty{grid-column:1/-1}
footer{border-top:1px solid var(--line);padding:28px 0 36px;display:flex;gap:24px;align-items:center;color:var(--muted);font-size:12px}
footer p{flex:1}
footer .brand{font-size:14px}
.skip{position:absolute;top:-100px;left:20px;background:var(--accent);color:var(--accent-ink);padding:10px 16px;z-index:5}
.skip:focus{top:10px}
.noscript{max-width:1216px;margin:0 auto 30px;padding:0 32px;color:var(--muted)}
[data-enhance]{display:none}
.enhanced [data-enhance]{display:flex}
.enhanced button[data-enhance]{display:inline-flex}
[hidden]{display:none!important}
@media(max-width:900px){.intro{gap:28px;grid-template-columns:1.3fr 1fr}.metrics article{padding:18px 14px}.metrics strong{font-size:30px}.edition{display:none}.failure-grid{grid-template-columns:1fr}.filters{flex-wrap:wrap}.filters p{margin-left:0}}
@media(max-width:640px){main{padding:0 18px}.topbar{padding:16px 18px}.topbar .badge{display:none}.header-actions{gap:8px}.nav{padding:14px 18px;gap:22px}.intro{grid-template-columns:1fr;padding:32px 0;gap:28px}.scope{padding:0 0 0 18px}.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.metrics article{border-bottom:1px solid var(--line)}.metrics article:nth-child(2){border-right:0}.metrics article:nth-child(n+3){border-bottom:0}.section-head{align-items:flex-start;flex-wrap:wrap}.panel{padding:18px}h2{font-size:20px}.filters{gap:12px}.filters label:first-child{width:100%}.filters input[type="search"]{width:100%}.check,.filters p{padding-top:0}.table-scroll table{min-width:640px}.graph-scroll{padding:4px}footer{flex-wrap:wrap}footer p{flex-basis:100%;order:3}.failure h3{font-size:15px}.brand{font-size:16px}.primary{gap:12px}}
@media(prefers-reduced-motion:no-preference){button,a{transition:background-color .12s,border-color .12s,color .12s}}
@media print{:root,:root[data-theme="light"]{color-scheme:light;--bg:#fff;--panel:#fff;--raised:#f4f4f4;--text:#111;--muted:#444;--line:#aaa;--accent:#9a3d0a;--danger:#a31c38;--danger-bg:#fff;--success:#195b32;--success-bg:#fff}.topbar,.nav,.filters,button,footer,.primary{display:none!important}main{max-width:none;padding:0}.intro{padding:0 0 24px}.metrics{margin-bottom:24px}.panel{break-inside:avoid}.failure-grid{display:block}.failure{margin-bottom:20px}.graph-scroll{overflow:visible;padding:4px}.graph-scroll svg{min-width:0;max-height:none}.table-scroll{overflow:visible}.table-scroll table{min-width:0}pre{white-space:pre-wrap;overflow-wrap:anywhere}}
`
