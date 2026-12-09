package report

const pageTemplate = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Breakpoint report</title>
<style>
:root { color-scheme: dark; --bg: #0b0f14; --panel: #131a22; --text: #e5e7eb; --muted: #9ca3af; --accent: #fb923c; --line: #2a3441; }
body { margin: 0; padding: 24px; background: var(--bg); color: var(--text); font: 14px/1.5 system-ui, sans-serif; }
h1, h2 { font-weight: 600; }
h2 { margin-top: 32px; }
.label { color: var(--muted); }
section { background: var(--panel); border: 1px solid var(--line); border-radius: 6px; padding: 16px; overflow-x: auto; }
table { border-collapse: collapse; width: 100%; }
th, td { text-align: left; padding: 6px 10px; border-bottom: 1px solid var(--line); }
tr.violated td { color: var(--accent); }
code { font-family: ui-monospace, monospace; background: #0b0f14; padding: 2px 6px; border-radius: 4px; user-select: all; }
a:focus, code:focus { outline: 2px solid var(--accent); }
svg text { fill: var(--text); font-size: 12px; }
svg rect { fill: #0b0f14; stroke: var(--line); }
svg line { stroke: var(--muted); }
</style>
</head>
<body>
<h1>Breakpoint report</h1>
<p class="label">Strategy {{.Strategy}}, seed {{.Seed}}, budget {{.Budget}}, {{.OrderCount}} orders. All results are simulated on the bundled reference app.</p>

<h2>Service dependency graph</h2>
<section>
{{if .Graph.Nodes}}
<svg role="img" aria-label="Service dependency graph" width="{{.Graph.Width}}" height="{{.Graph.Height}}">
{{range .Graph.Edges}}<line x1="{{.FromX}}" y1="{{.FromY}}" x2="{{.ToX}}" y2="{{.ToY}}"></line><text x="{{.LabelX}}" y="{{.LabelY}}">{{.Calls}} calls</text>
{{end}}{{range .Graph.Nodes}}<rect x="{{.X}}" y="{{.Y}}" width="120" height="36" rx="4"></rect><text x="{{.X}}" y="{{.MidY}}" dx="8" dy="4">{{.Name}}</text>
{{end}}</svg>
{{else}}<p class="label">No trace data.</p>{{end}}
</section>

<h2>Fault campaign</h2>
<section>
{{if .Rows}}
<p class="label">Experiments until first violation: {{if .FirstViolation}}{{.FirstViolation}} (simulated){{else}}none within budget{{end}}</p>
<table>
<tr><th>#</th><th>Fault</th><th>Violated invariants</th></tr>
{{range .Rows}}<tr{{if .Violated}} class="violated"{{end}}><td>{{.Number}}</td><td>{{.Fault}}</td><td>{{if .Violations}}{{.Violations}}{{else}}none{{end}}</td></tr>
{{end}}</table>
{{else}}<p class="label">No experiments were run.</p>{{end}}
</section>

<h2>Failures and minimized repros</h2>
{{range .Failures}}<section>
<h3>{{.Invariant}}</h3>
<p>{{.Detail}} (first triggered by <code>{{.Trigger}}</code>)</p>
<p class="label">Minimized from {{.OriginalOrders}} orders to {{.MinimalOrders}} orders and {{.MinimalFaults}} fault (simulated)</p>
<p><code tabindex="0">{{.Command}}</code></p>
</section>
{{else}}<section><p class="label">No invariant violations found within the budget.</p></section>
{{end}}
</body>
</html>
`
