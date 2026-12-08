# Visualization cheat sheet

Decision rules for choosing charts, decluttering, directing attention, and structuring an analytic story.

## Chart-type picker

| Need | Prefer | Avoid |
| --- | --- | --- |
| Compare category magnitudes | Bars with a common zero baseline; horizontal if labels are long | Pies with many slices; 3D |
| One number to remember | Large simple text | Decorative gauges or lonely pies |
| Part-to-whole over time | 100% stacked with stable category order | Changing stack order each period |
| Association of two quantitatives | Scatter (or hexbin when dense) | Dual axes implying false linkage |
| Before/after across many items | Slopegraph or paired dots | Crowded grouped bars by default |
| Start → adds/cuts → end | Waterfall / bridge | Separate unrelated pies |
| Continuous time | Line; gap missing intervals | Connecting across outages as if measured |

## Declutter checklist

- Drop chart borders and heavy gridlines that do not aid reading
- Prefer direct labels over a redundant legend when series are few
- Align related labels; put callouts next to the evidence
- Keep non-data ink only when it encodes structure the audience needs

## Emphasis rules

- Grey context series; accent one focal series (or one region)
- Use a single primary preattentive cue (color, size, or position)—not all at once
- Write a takeaway title that states the finding, not just the metric name
- Do not rely on hue alone; add labels or shapes for accessibility

## Story arc

1. **Who / what** — decision maker and desired action before choosing a visual
2. **Big Idea** — one sentence with the point and the stake
3. **Context → tension → ask** — setup, cost of inaction, recommended decision plus uncertainty
4. **Mechanism** — progressive reveal for live talks; denser annotated views for leave-behinds
5. **Honesty** — association is not causation; show rates beside totals when exposure changed

Iterate two variants side by side when stuck; practice with real decisions, not chart catalogs.

Further reading: Cole Nussbaumer Knaflic, *Storytelling with Data* (Wiley, 2015).
