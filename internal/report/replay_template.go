package report

const replayTemplate = `{{define "replay"}}{{if .Replay}}{{with .Replay}}{{$initial := index .Frames 0}}
<section class="report-section" id="fault-replay" aria-labelledby="replay-title">
<div class="section-head"><h2 id="replay-title">Fault reduction replay</h2><span class="section-meta">Simulated dataset</span></div>
<p class="muted measure">Each accepted step keeps the same invariant violation. Compare the retained order in the original and minimized traces.</p>
<div class="replay-scene" id="replay-scene">
  <div class="replay-path">
    <div class="replay-nodes"><span class="mono">{{.Trigger.Caller}}</span><span aria-hidden="true">&rarr;</span><span class="mono">{{.Trigger.Callee}}</span><span class="section-meta">{{.Trigger.Kind}} fault</span></div>
    <p class="replay-invariant"><span>Invariant violated</span> <strong class="mono">{{.Invariant}}</strong></p>
  </div>
  <div class="replay-frame" data-enhance>
    <p id="replay-frame" class="mono">{{$initial.Label}} &middot; {{$initial.Orders}} orders &middot; {{$initial.Faults}} faults</p>
    <div class="replay-track" aria-hidden="true"><div id="replay-fill"></div></div>
    <div class="replay-controls">
      <button id="replay-play" type="button">Play</button>
      <button id="replay-step" type="button">Next step</button>
      <button id="replay-reset" type="button">Reset</button>
      <label for="replay-seek">Reduction step
        <input id="replay-seek" type="range" min="1" max="{{len .Frames}}" step="1" value="1">
      </label>
    </div>
    <p id="replay-status" class="replay-status" role="status"></p>
  </div>
  <details class="replay-history">
    <summary>Read accepted reduction steps</summary>
    <ol>{{range .Frames}}<li data-replay-frame data-orders="{{.Orders}}" data-faults="{{.Faults}}" data-label="{{.Label}}">{{.Label}} &middot; {{.Orders}} {{if eq .Orders 1}}order{{else}}orders{{end}} &middot; {{.Faults}} {{if eq .Faults 1}}fault{{else}}faults{{end}} &middot; Simulated dataset</li>{{end}}</ol>
  </details>
</div>
<div class="trace-pair">
  <figure><figcaption>Original trace for order {{.OrderID}}</figcaption>{{template "trace-rows" .Original}}</figure>
  <figure><figcaption>Minimized trace for order {{.OrderID}}</figcaption>{{template "trace-rows" .Minimal}}</figure>
</div>
<p class="trace-note muted">Offsets are relative to each order's start. Durations include nested calls. Marked calls touch the faulted dependency.</p>
{{end}}</section>{{end}}{{end}}
{{define "trace-rows"}}<ol class="trace-rows">
{{range .}}<li{{if .Affected}} class="trace-affected"{{end}}>
<div class="trace-call"><strong>{{.Operation}}</strong><span class="section-meta">{{if .Affected}}Affected &middot; {{end}}{{.Status}}</span></div>
<div class="trace-call trace-meta"><span>{{.Edge}}</span><span><span aria-hidden="true">+</span><span class="visually-hidden">Offset </span>{{.Offset}} &middot; {{.Duration}} duration</span></div>
</li>{{end}}</ol>{{end}}
`
