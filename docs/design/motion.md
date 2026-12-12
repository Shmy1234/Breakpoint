# Motion: fault reduction replay

One scene in the offline report, section `#fault-replay`. Source: `internal/report/replay_template.go`, `replay_script.go`, `reduction.go`.

## Purpose

Show how the first reported failure collapses into its minimal reproduction. Each frame is a reduction that delta debugging accepted while the same invariant still failed, recorded by `minimize.DDMinWithReductions` during the run. The demo shows 8, 3, 2 and 1 orders with one `orders > inventory` latency fault, ending at "Replay verified".

## Data provenance

Every frame is a simulated dataset: counts from the seeded checkout fixture (seed 1234). The two trace lists are real spans of the same simulated run for the retained order, original and minimized. Nothing is conceptual or invented.

## Choreography

| Item | Choice |
|---|---|
| Trigger | Play button, Next step, Reset or the Reduction step slider |
| Initial state | Frame 1, original workload, full bar |
| Final state | Last frame, "Replay verified", bar scaled to retained orders over original orders |
| Property | `transform: scaleX` on the bar only; frame text swaps without animation |
| Duration and easing | 300 ms, `cubic-bezier(0.77, 0, 0.175, 1)`; one frame per second while playing |
| Interruption | Step, reset and slider pause playback and cancel the running animation; pause keeps the exact frame |
| Exit | Playback stops at the last frame with "Replay complete." |
| Visibility | IntersectionObserver and `visibilitychange` pause playback when the scene is off screen or the tab is hidden |
| Reduced motion | Play is hidden; step, reset and slider still work with no animation |
| Accessibility | Native buttons and a labeled range input with `aria-valuetext`; a polite status region announces play, pause and the current frame; the full step list sits in a `details` element |
| No JavaScript | The step list and both traces render as static HTML |
| Performance | One WAAPI animation at a time, timers only while playing, no requestAnimationFrame loop |

## Rejected

- Packet or message animation along graph edges: it would show traffic the fixture does not model as a timeline.
- Animating the trace rows: the side-by-side lists are for reading and comparing, so they stay still.
