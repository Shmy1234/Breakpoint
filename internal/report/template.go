package report

const pageTemplate = `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Trace-guided fault discovery in a deterministic checkout simulation. Inspect the dependency graph, campaign results and minimal reproductions.">
<title>Breakpoint report | Fault discovery</title>
<style>` + reportStyles + `</style>
</head>
<body>
<a class="skip" href="#overview">Skip to results</a>
<header class="topbar">
<a class="brand" href="#overview"><span class="mark" aria-hidden="true">B<span></span></span>Breakpoint <span class="edition">/ reliability lab</span></a>
<div class="header-actions"><span class="badge">Local simulation</span><button type="button" id="theme" data-enhance aria-label="Switch to light theme">Light theme</button></div>
</header>
<nav class="nav" aria-label="Report sections"><a href="#overview">Overview</a><a href="#dependencies">Dependencies</a><a href="#campaign">Experiments</a><a href="#reproductions">Reproductions</a>{{if .Comparison}}<a href="#comparison">Baselines</a>{{end}}</nav>
<main id="overview">
<div id="interactive-error" class="notice" role="alert" hidden></div>
<section class="intro" aria-labelledby="report-title">
<div><p class="eyebrow">Trace. Inject. Minimize. Replay.</p><h1 id="report-title">Find the fault.<br><span>Keep the proof.</span></h1><p class="lead">Follow a checkout dependency graph from a fault experiment to a business invariant failure and a minimal reproduction.</p>
<div class="run-meta"><span>Strategy <strong>{{.Strategy}}</strong></span><span>Seed <strong>{{.Seed}}</strong></span><span>Budget <strong>{{.Budget}} experiments</strong></span><span>Workload <strong>{{.OrderCount}} orders</strong></span></div></div>
<aside class="scope"><span class="badge">SIMULATED EVIDENCE</span><h2>A small, owned checkout app.</h2><p>Virtual time, seeded orders and deliberately planted reliability bugs. Results describe this fixture only.</p><a class="primary" href="#reproductions">Inspect the reproductions <span aria-hidden="true">&rarr;</span></a></aside>
</section>
<div class="metrics" aria-label="Campaign summary, all counts simulated">
<article><p>First invariant failure</p><strong>{{if .FirstViolation}}{{.FirstViolation}}<small> experiments</small>{{else}}&mdash;<small> not found</small>{{end}}</strong><span>Simulated &middot; within this campaign</span></article>
<article><p>Distinct invariant failures</p><strong>{{len .Failures}}<small> found</small></strong><span>Simulated &middot; replay-verified</span></article>
<article><p>Fault experiments</p><strong>{{.ExperimentCount}}<small> / {{.CandidateCount}}</small></strong><span>Simulated &middot; single-fault catalogue</span></article>
<article><p>Trace-derived services</p><strong>{{.ServiceCount}}<small> nodes</small></strong><span>Simulated &middot; includes client entry</span></article>
</div>
<section class="panel" id="dependencies" aria-labelledby="graph-title">
<div class="section-head"><div><p class="eyebrow">01 / Observe</p><h2 id="graph-title">Service dependency graph</h2></div><span class="badge">Baseline traces &middot; simulated</span></div>
<p class="muted">Edges come from the fault-free workload. Arrow direction shows the caller and callee; labels count simulated service calls.</p>
<figure>
{{if .Graph.Nodes}}
<div class="graph-scroll" tabindex="0" role="region" aria-label="Scrollable dependency diagram">
<svg role="img" aria-labelledby="graph-svg-title graph-svg-desc" viewBox="0 0 {{.Graph.Width}} {{.Graph.Height}}" width="{{.Graph.Width}}" height="{{.Graph.Height}}">
<title id="graph-svg-title">Checkout service dependency graph</title><desc id="graph-svg-desc">Dependencies and baseline call counts. The client calls orders, which coordinates inventory, payments, shipping and notifications. Payments calls fraud. The same dependencies are listed in the table below.</desc>
<defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M 0 1 L 7 4 L 0 7" fill="none"></path></marker></defs>
{{range .Graph.Edges}}<g><line x1="{{.FromX}}" y1="{{.FromY}}" x2="{{.ToX}}" y2="{{.ToY}}" marker-end="url(#arrow)"></line><text class="edge-label" x="{{.LabelX}}" y="{{.LabelY}}" text-anchor="middle">{{.Calls}} calls</text></g>
{{end}}{{range .Graph.Nodes}}<g><rect x="{{.X}}" y="{{.Y}}" width="144" height="44" rx="8"></rect><text class="node-label" x="{{.X}}" y="{{.MidY}}" dx="16" dy="5">{{.Name}}</text></g>
{{end}}</svg></div>
<figcaption>Simulated baseline only. The client entry is visible for context and is excluded from the fault catalogue.</figcaption>
<details><summary>Read dependencies as a table</summary><div class="table-scroll"><table><caption>Simulated baseline service calls</caption><thead><tr><th scope="col">Caller</th><th scope="col">Callee</th><th scope="col">Calls</th></tr></thead><tbody>{{range .Graph.Edges}}<tr><td>{{.Caller}}</td><td>{{.Callee}}</td><td>{{.Calls}}</td></tr>{{end}}</tbody></table></div></details>
{{else}}<div class="empty"><h3>No trace data.</h3><p>Run a campaign with a nonzero order workload to build the dependency graph.</p></div>{{end}}
</figure>
</section>
<section class="panel" id="campaign" aria-labelledby="campaign-title">
<div class="section-head"><div><p class="eyebrow">02 / Explore</p><h2 id="campaign-title">Fault campaign</h2></div><span class="badge">{{.Strategy}} strategy</span></div>
<p class="muted">Every row is an isolated experiment against the same seeded workload. {{if .StopOnFirst}}Discovery stops at the first experiment that violates an invariant or when the budget is spent.{{else}}The campaign uses its budget to find distinct failures. First discovery is recorded separately.{{end}}</p>
{{if .Rows}}
<div class="filters" data-enhance><label for="search">Filter fault or invariant<input id="search" type="search" placeholder="Try payments or latency" autocomplete="off"></label><label class="check"><input id="violations-only" type="checkbox">Violations only</label><p id="filter-status" class="muted" role="status" aria-live="polite"></p></div>
<div class="table-scroll" tabindex="0" role="region" aria-label="Scrollable fault experiments"><table id="experiments"><caption>Fault experiments &middot; all outcomes simulated</caption><thead><tr><th scope="col">Experiment</th><th scope="col">Injected fault</th><th scope="col">Outcome</th><th scope="col">Violated invariants</th></tr></thead><tbody>
{{range .Rows}}<tr{{if .Violated}} class="violated"{{end}} data-violated="{{.Violated}}"><td class="mono">{{printf "%02d" .Number}}</td><td class="mono">{{.Fault}}</td><td><span class="verdict {{if .Violated}}danger{{else}}success{{end}}">{{if .Violated}}Violation{{else}}Pass{{end}}</span></td><td>{{if .Violations}}{{.Violations}}{{else}}No invariant violated{{end}}</td></tr>{{end}}
</tbody></table></div><div id="filter-empty" class="empty" hidden><h3>No matching experiments.</h3><p>Clear the search or turn off the violations filter.</p><button type="button" id="reset-filter">Clear filters</button></div>
{{else}}<div class="empty"><h3>No experiments were run.</h3><p>A zero budget or empty workload produces no fault experiments. Increase the budget and orders to start discovery.</p><code>go run ./cmd/breakpoint discover -seed {{.Seed}} -orders 8 -budget 20 -report artifacts/report.html</code></div>{{end}}
</section>
<section id="reproductions" aria-labelledby="repro-title">
<div class="section-head"><div><p class="eyebrow">03 / Reproduce</p><h2 id="repro-title">Small cases. Concrete failures.</h2></div><span class="badge">Deterministic replay checked</span></div>
<p class="muted">Each case is minimized and replayed before it is reported. Run commands from the repository root; exit code 1 means the invariant violation reproduced.</p>
<div class="failure-grid">{{range $index, $failure := .Failures}}<article class="panel failure"><div class="section-head"><span class="verdict danger">Invariant violated</span><span class="mono muted">CASE {{printf "%02d" .Number}}</span></div><h3>{{.Invariant}}</h3><p>{{.Explanation}}</p><dl><div><dt>Trigger</dt><dd class="mono">{{.Trigger}}</dd></div><div><dt>Workload reduction (simulated)</dt><dd>{{.OriginalOrders}} &rarr; {{.MinimalOrders}} orders &middot; {{.MinimalFaults}} fault</dd></div></dl><details><summary>Original observed evidence</summary><p>{{.Detail}}</p></details><div class="command-head"><span>Minimal reproduction</span><button type="button" data-copy="repro-{{$index}}" data-enhance>Copy command</button></div><pre><code id="repro-{{$index}}" tabindex="0">{{.Command}}</code></pre><p class="copy-status muted" role="status" aria-live="polite"></p></article>
{{else}}<div class="panel empty"><h3>No invariant violations found within the budget.</h3><p>This result is bounded by the tested faults and workload. It does not establish that the application is reliable.</p></div>{{end}}</div>
</section>
{{if .Comparison}}<section class="panel" id="comparison" aria-labelledby="comparison-title"><div class="section-head"><div><p class="eyebrow">04 / Compare</p><h2 id="comparison-title">Same budget. Different search order.</h2></div><span class="badge">Simulated baselines</span></div><p class="muted">Seeds 1 through {{(index .Comparison 0).Seeds}} &middot; {{.CompareBudget}} experiments per strategy per seed &middot; {{.OrderCount}} orders per seed. Mean to first failure includes successful discovery runs only; misses are reported separately.</p><div class="table-scroll" tabindex="0" role="region" aria-label="Scrollable baseline comparison"><table><caption>Strategy comparison &middot; all results simulated</caption><thead><tr><th scope="col">Strategy</th><th scope="col">Runs with a failure</th><th scope="col">Mean experiments to first</th><th scope="col">Mean distinct invariants / run</th></tr></thead><tbody>{{range .Comparison}}<tr><th scope="row">{{.Strategy}}</th><td>{{.Found}} / {{.Seeds}}</td><td>{{if .Found}}{{printf "%.2f" .MeanToFirst}}{{else}}Not found{{end}}</td><td>{{printf "%.2f" .MeanDistinct}}</td></tr>{{end}}</tbody></table></div><p class="notice">Ranking uses mutation and invariant-owner hints in this deliberately buggy fixture. A win here is fixture-specific evidence, not a claim about production systems.</p></section>{{end}}
<footer><span class="brand">Breakpoint</span><p>A deterministic reliability lab. No real services receive faults.</p><a href="#overview">Back to overview &uarr;</a></footer>
</main>
<noscript><p class="noscript">All report data is available without JavaScript. Enable JavaScript for filters, theme switching and copy controls.</p></noscript>
<script>` + reportScript + `</script>
</body>
</html>
`
