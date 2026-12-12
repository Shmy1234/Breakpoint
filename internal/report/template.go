package report

const pageTemplate = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Trace-guided fault discovery in a deterministic checkout simulation. Inspect the dependency graph, campaign results and minimal reproductions.">
<title>Breakpoint report | Fault discovery</title>
<style>` + reportStyles + `</style>
</head>
<body>
<a class="skip" href="#overview">Skip to results</a>
<header class="header">
<div class="topbar">
<a class="brand" href="#overview"><span class="mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 13h5l3-7 4 12 2-5h6"/></svg></span>Breakpoint</a>
<nav class="nav" aria-label="Report sections"><a href="#overview">Overview</a><a href="#dependencies">Dependencies</a>{{if .Replay}}<a href="#fault-replay">Fault replay</a>{{end}}<a href="#campaign">Experiments</a><a href="#reproductions">Reproductions</a>{{if .Comparison}}<a href="#comparison">Baselines</a>{{end}}</nav>
<span class="header-status">Offline report</span>
</div>
</header>
<main id="overview" tabindex="-1">
<div id="interactive-error" class="notice" role="alert" hidden></div>
<section class="intro" aria-labelledby="report-title">
<div><h1 id="report-title">Checkout fault discovery</h1><p class="lead">Seeded checkout fixture with deliberately planted reliability bugs.</p></div>
<dl class="run-meta"><div><dt>Strategy</dt><dd>{{.Strategy}}</dd></div><div><dt>Seed</dt><dd>{{.Seed}}</dd></div><div><dt>Budget</dt><dd>{{.Budget}} experiments</dd></div><div><dt>Workload</dt><dd>{{.OrderCount}} orders</dd></div></dl>
</section>
<div class="workbench">
<aside class="inspector" aria-labelledby="inspector-title">
<div class="inspector-head"><p class="eyebrow">Simulated campaign</p><h2 id="inspector-title" tabindex="-1">Incident chronology</h2></div>
{{if .Failures}}<ol class="case-index">{{range .Failures}}<li><a href="#case-{{.Number}}" data-case-link><span class="case-position">{{if .Experiment}}Experiment {{printf "%02d" .Experiment}}{{else}}Case {{printf "%02d" .Number}}{{end}}</span><span class="index-arrow"><strong>{{.Invariant}}</strong><span aria-hidden="true">&rarr;</span></span><small>{{.Trigger}}</small></a></li>{{end}}</ol>
{{else}}<p class="empty">No invariant violations within the campaign budget.</p>{{end}}
<div class="inspector-summary">
<h3>Campaign evidence</h3>
<dl class="metrics" aria-label="Campaign summary, all counts simulated">
<div><dt>First failing experiment</dt><dd>{{if .FirstViolation}}{{.FirstViolation}} of {{.ExperimentCount}}{{else}}Not found{{end}}</dd></div>
<div><dt>Replay-verified failures</dt><dd>{{len .Failures}}</dd></div>
<div><dt>Experiments / catalogue</dt><dd>{{.ExperimentCount}} / {{.CandidateCount}}</dd></div>
<div><dt>Trace-derived services</dt><dd>{{.ServiceCount}}</dd></div>
</dl>
<a class="text-action" href="#campaign">Inspect experiments <span aria-hidden="true">&darr;</span></a>
</div>
</aside>
<div class="investigation">
<section class="diagram" id="dependencies" aria-labelledby="graph-title">
<div class="graph-head"><div><p class="eyebrow">Simulated baseline</p><h2 id="graph-title">Service dependency graph</h2></div>


{{if .Graph.Nodes}}<div class="graph-tools" data-enhance><label for="service">Highlight service<select id="service" aria-controls="dependency-diagram dependency-table"><option value="">All services</option>{{range .Graph.Nodes}}<option value="{{.Name}}">{{.Name}}</option>{{end}}</select></label>{{if .Graph.Edges}}<label for="edge">Inspect dependency<select id="edge" aria-controls="dependency-diagram dependency-table"><option value="">All dependencies</option>{{range .Graph.Edges}}<option value="{{.Caller}}>{{.Callee}}">{{.Caller}} &rarr; {{.Callee}}</option>{{end}}</select></label>{{end}}</div>{{end}}
</div>
{{if .Graph.Nodes}}
<figure>
<div class="graph-scroll" id="dependency-diagram" tabindex="0" role="region" aria-label="Scrollable dependency diagram">
<svg role="img" aria-labelledby="graph-svg-title graph-svg-desc" viewBox="0 0 {{.Graph.Width}} {{.Graph.Height}}" width="{{.Graph.Width}}" height="{{.Graph.Height}}">
<title id="graph-svg-title">Checkout service dependency graph</title><desc id="graph-svg-desc">Directed service calls and their simulated baseline counts. The table below lists the same dependencies.</desc>
<defs><marker id="arrow" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto" markerUnits="userSpaceOnUse"><path d="M 1 1.5 L 8 5 L 1 8.5" fill="none"></path></marker></defs>
{{range .Graph.Edges}}<g{{if and $.Live (eq .Caller "orders") (eq .Callee $.Live.Service)}} class="live-edge"{{end}} data-caller="{{.Caller}}" data-callee="{{.Callee}}"><path class="edge-hit" d="M {{.FromX}} {{.FromY}} C {{.LabelX}} {{.FromY}}, {{.LabelX}} {{.ToY}}, {{.ToX}} {{.ToY}}"></path><path class="edge-line" d="M {{.FromX}} {{.FromY}} C {{.LabelX}} {{.FromY}}, {{.LabelX}} {{.ToY}}, {{.ToX}} {{.ToY}}" marker-end="url(#arrow)"></path><text class="edge-label" x="{{.LabelX}}" y="{{.LabelY}}" text-anchor="middle">{{.Calls}} calls{{if and $.Live (eq .Caller "orders") (eq .Callee $.Live.Service)}}, live {{$.Live.Fault}}{{end}}</text></g>
{{end}}{{range .Graph.Nodes}}<g data-service="{{.Name}}"><rect x="{{.X}}" y="{{.Y}}" width="144" height="44" rx="5"></rect><text x="{{.X}}" y="{{.MidY}}" dx="14" dy="5">{{.Name}}</text></g>
{{end}}</svg></div>
<figcaption>Caller &rarr; callee. Counts come from the fault-free workload. The fault catalogue excludes the client entry.</figcaption>
</figure>
<details class="graph-details"><summary>Read dependencies as a table</summary><div class="table-scroll"><table id="dependency-table"><caption>Simulated baseline service calls</caption><thead><tr><th scope="col">Caller</th><th scope="col">Callee</th><th scope="col" class="num">Calls</th></tr></thead><tbody>{{range .Graph.Edges}}<tr data-caller="{{.Caller}}" data-callee="{{.Callee}}"><th scope="row" class="mono">{{.Caller}}</th><td class="mono">{{.Callee}}</td><td class="mono num">{{.Calls}}</td></tr>{{end}}</tbody></table></div></details>
{{else}}<div class="empty"><h3>No trace data.</h3><p>Run a campaign with a nonzero order workload to build the dependency graph.</p></div>{{end}}
</section>
{{with .Live}}<section class="live-evidence" id="live-evidence" aria-labelledby="live-title" data-live-edge="orders&gt;{{.Service}}"><p class="eyebrow">Measured, real worker processes</p><h2 id="live-title">Live process evidence on orders &rarr; {{.Service}}</h2><p>Fault: <span class="mono">{{.Fault}}</span>. {{if eq .Fault "latency"}}The {{.Service}} worker process durably wrote the {{if eq .Service "inventory"}}reservation{{else}}charge{{end}} for order <span class="mono">{{.Order}}</span>, then delayed its reply beyond the caller timeout. The caller stopped the process and retried.{{else}}The {{.Service}} worker process exited after durably writing the {{if eq .Service "inventory"}}reservation{{else}}charge{{end}} for order <span class="mono">{{.Order}}</span>, and the caller retried.{{end}} The ledger shows order {{.Order}} {{if eq .Service "inventory"}}reserved {{.Entries}} units from one available (stock-never-negative violated).{{else}}charged {{.Entries}} times.{{end}} Worker exits observed: {{.WorkerExits}}. Timeouts observed: {{.Timeouts}}. Minimized from {{.Orders}} orders to {{.MinimalOrders}}. Only the owned local demo was used.</p><pre class="mono"><code>{{.Command}}</code></pre></section>
{{end}}<section class="reproduction-drawer" id="reproductions" aria-labelledby="repro-title">
<div class="drawer-head"><div><p class="eyebrow">Deterministic replay</p><h2 id="repro-title">Minimized reproductions</h2></div>{{if .Failures}}<a class="text-action" href="#inspector-title">Case list <span aria-hidden="true">&uarr;</span></a>{{end}}</div>
<div class="failure-grid">{{range $index, $failure := .Failures}}
<article class="failure" id="case-{{.Number}}" tabindex="-1" data-case-edge="{{.Edge}}">
<div class="section-head"><h3>{{.Invariant}}</h3><span class="verdict danger">Invariant violated</span></div><p>{{.Explanation}}</p>
<dl><div><dt>Trigger</dt><dd class="mono">{{.Trigger}}</dd></div><div><dt>Workload reduction (simulated)</dt><dd class="reduction"><span>Original <strong class="mono">{{.OriginalOrders}}</strong> orders</span><span class="reduction-arrow" aria-hidden="true">&rarr;</span><span class="retained">Minimal <strong class="mono">{{.MinimalOrders}}</strong> {{if eq .MinimalOrders 1}}order{{else}}orders{{end}} &middot; <strong class="mono">{{.MinimalFaults}}</strong> {{if eq .MinimalFaults 1}}fault{{else}}faults{{end}}</span></dd></div></dl>
<details><summary>Original observed evidence</summary><p>{{.Detail}}</p></details>
<div class="command-head"><div><strong>Minimal reproduction</strong><p class="muted">Run from the repository root. Exit code 1 confirms the violation.</p></div><button type="button" data-copy="repro-{{$index}}" aria-describedby="copy-status-{{$index}}" data-enhance>Copy command</button></div>
<pre><code id="repro-{{$index}}" tabindex="0">{{.Command}}</code></pre><p id="copy-status-{{$index}}" class="copy-status muted" role="status" aria-atomic="true"></p>
</article>
{{else}}<div class="empty"><h3>No invariant violations found within the budget.</h3><p>This result applies to the faults and workload tested in this campaign.</p></div>{{end}}</div>
</section>
</div>
</div>
{{template "replay" .}}
<section class="report-section" id="campaign" aria-labelledby="campaign-title">
<div class="section-head"><h2 id="campaign-title">Fault campaign</h2><span class="section-meta">{{.Strategy}} strategy</span></div>
<p class="muted measure">Every row is an isolated experiment against the same seeded workload. {{if .StopOnFirst}}Discovery stops at the first experiment that violates an invariant or when the budget is spent.{{else}}The campaign uses its budget to find distinct failures. First discovery is recorded separately.{{end}}</p>
{{if .Rows}}
<div class="filters" data-enhance>
<label class="search-field" for="search">Filter fault or invariant<input id="search" type="search" placeholder="Try payments latency" autocomplete="off" aria-controls="experiment-region"></label>
<label for="fault-kind">Fault type<select id="fault-kind" aria-controls="experiment-region"><option value="">All types</option>{{range .FaultKinds}}<option value="{{.}}">{{.}}</option>{{end}}</select></label>
<label for="violations-only" class="check"><input id="violations-only" type="checkbox" aria-controls="experiment-region">Violations only</label>
<button type="button" id="reset-filter" hidden>Clear filters</button><p id="filter-status" class="muted" role="status" aria-atomic="true"></p>
</div>
<div class="table-scroll" id="experiment-region" tabindex="0" role="region" aria-label="Scrollable fault experiments"><table id="experiments"><caption>Fault experiments &middot; all outcomes simulated</caption><thead><tr><th scope="col">Experiment</th><th scope="col">Injected fault</th><th scope="col">Outcome</th><th scope="col">Violated invariants</th></tr></thead><tbody>
{{range .Rows}}<tr{{if .Violated}} class="violated"{{end}} data-violated="{{.Violated}}" data-kind="{{.Kind}}"><th scope="row" class="mono">{{printf "%02d" .Number}}</th><td class="mono">{{.Fault}}</td><td><span class="verdict {{if .Violated}}danger{{else}}success{{end}}">{{if .Violated}}Violation{{else}}Pass{{end}}</span></td><td>{{if .Violations}}{{.Violations}}{{else}}No invariant violated{{end}}</td></tr>{{end}}
</tbody></table></div><div id="filter-empty" class="empty" hidden><h3>No matching experiments.</h3><p>Try a different fault or invariant, or clear the filters.</p></div>
{{else}}<div class="empty"><h3>No experiments were run.</h3><p>A zero budget or empty workload produces no fault experiments. Increase the budget and orders to start discovery.</p><code>go run ./cmd/breakpoint discover -seed {{.Seed}} -orders 8 -budget 20 -report artifacts/report.html</code></div>{{end}}
</section>
{{if .Comparison}}<section class="report-section" id="comparison" aria-labelledby="comparison-title">
<div class="section-head"><h2 id="comparison-title">Strategy comparison</h2><span class="section-meta">Simulated baselines</span></div>
<p class="muted measure">Seeds 1 through {{(index .Comparison 0).Seeds}} &middot; {{.CompareBudget}} experiments per strategy per seed &middot; {{.OrderCount}} orders per seed. Mean to first failure includes successful discovery runs only.</p>
<div class="table-scroll" tabindex="0" role="region" aria-label="Scrollable baseline comparison"><table><caption>Strategy comparison &middot; all results simulated</caption><thead><tr><th scope="col">Strategy</th><th scope="col" class="num">Runs with a failure</th><th scope="col" class="num">Mean experiments to first</th><th scope="col" class="num">Mean distinct invariants / run</th></tr></thead><tbody>{{range .Comparison}}<tr><th scope="row" class="mono">{{.Strategy}}</th><td class="mono num">{{.Found}} / {{.Seeds}}</td><td class="mono num">{{if .Found}}{{printf "%.2f" .MeanToFirst}}{{else}}Not found{{end}}</td><td class="mono num">{{printf "%.2f" .MeanDistinct}}</td></tr>{{end}}</tbody></table></div>
<p class="notice">Ranking uses mutation and invariant-owner hints from the deliberately buggy fixture. These results describe this fixture only.</p>
</section>{{end}}
</main>
<footer><span class="brand">Breakpoint</span><p>A deterministic reliability lab for the bundled checkout simulation.</p><a href="#overview">Back to overview &uarr;</a></footer>
<noscript><p class="noscript">All report data is available without JavaScript. Enable JavaScript for graph highlighting, filters, replay controls and copying.</p></noscript>
<script>` + reportScript + `</script>
</body>
</html>
`
