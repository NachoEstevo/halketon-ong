# Paisanos Design System

## Decision

Paisanos will use one design system with two product layers:

1. Marketing/editorial surfaces for public narrative, demo, and trust-building.
2. Product/operator surfaces for dashboard, validation, metrics, exports, and AI-assisted review.

The approved visual direction is **Agentic Console**. The product itself should be the proof: the dashboard, inbox, validation workflow, and operator assistant become the primary visual asset. Atmospheric color and editorial typography frame the product, but do not replace operational clarity.

## Product Personality

Paisanos should feel like serious operational infrastructure for small and mid-sized ONGs:

- Calm, precise, and trustworthy.
- More product-led than institutional.
- Human enough for nonprofit teams, but not warm to the point of feeling informal.
- AI-assisted, not AI-autonomous.
- Premium without luxury cues that feel disconnected from field work.

Avoid generic SaaS language and visuals. The interface should show real operational states: incoming parts, missing fields, validation, sensitive flags, follow-ups, and monthly reporting.

## Visual Principles

### Product As Hero

Marketing pages should lead with a real or near-real product surface. The hero can use a large atmospheric product stage, but it must reveal the actual workflow: WhatsApp intake, extracted fields, validation, metrics, or the operator assistant.

Do not use abstract illustrations as the main proof.

### Atmospheric But Useful

Use soft blurred color fields inspired by the reference images:

- sky blue
- field green
- pale yellow-green
- occasional muted lavender/pink
- off-white and charcoal foundations

The atmosphere should sit behind or around product UI. Product controls and data remain crisp.

### Quiet Operations

Dashboard pages should favor:

- thin borders
- low-contrast panels
- structured rows
- measured spacing
- small but readable labels
- stronger hierarchy through alignment and typography, not heavy card shadows

Cards are allowed for distinct repeated items and modal-like tools. Dense operational tables should use lines and whitespace before boxed card grids.

### Human Validation

AI appears as an operator/copilot, not as magic. Use language like:

- "Operador Paisanos"
- "Campo faltante"
- "Listo para validar"
- "Requiere revision"

Avoid copy that implies automatic reporting without human approval.

## Typography

### Marketing Layer

Use a refined editorial serif for public hero headlines and large narrative statements. The serif should be high-contrast and calm, similar in spirit to the reference, but not a direct imitation.

Recommended implementation:

- Display: `Instrument Serif` through `next/font/google`, with `Georgia` fallback.
- Body/UI: `Geist` through `next/font/google`, with system sans fallback.

Marketing headings:

- large
- normal weight
- tight but not negative letter spacing in CSS
- line-height around `0.95-1.05`

### Product Layer

Use sans-serif for dashboards, forms, tables, and navigation. Product UI should not use serif headings except for occasional brand-level page titles outside dense tools.

Recommended implementation:

- UI: `Geist`
- Numeric/detail text: `Geist Mono` only for ids, timestamps, metrics, and technical labels when helpful

## Color Tokens

Use semantic CSS variables in `globals.css`, then expose them through Tailwind v4 `@theme`.

Core tokens:

- `--background`: warm off-white
- `--foreground`: charcoal, never pure black
- `--surface`: white or near-white panel
- `--surface-muted`: quiet warm gray
- `--border`: low-contrast warm gray
- `--muted-foreground`: gray-green text
- `--primary`: charcoal
- `--primary-foreground`: white
- `--accent-green`: field green
- `--accent-blue`: soft sky blue
- `--accent-yellow`: pale yellow-green
- `--accent-lavender`: muted lavender
- `--danger`: muted red
- `--warning`: muted ochre
- `--success`: muted green

No neon colors, saturated purple/blue gradients, or pure black.

## Shape And Material

Use restrained radii:

- Buttons and inputs: `10-12px`
- Product panels: `14-18px`
- Marketing product-stage containers: `22-28px`
- Pills: full radius

Use shadows sparingly:

- marketing product stage can use a wide soft shadow
- product dashboard panels should mostly use borders
- avoid glow effects

Use inner border and subtle surface layering for glass-like panels only when they sit over atmospheric backgrounds.

## Layout System

### Marketing Pages

Marketing pages can be more spacious:

- sticky top navigation
- centered or asymmetric hero depending on content
- product stage below hero copy
- sections built around product proof, not feature-card grids
- visual hint of the next section on first viewport

Hero headline should be literal and concrete:

- "WhatsApp reports for ONG operations"
- "Impact records without new forms"
- "From field messages to validated reports"

### Product Pages

Product pages should use a consistent app shell:

- left rail or top bar for product navigation
- page header with title, short operational context, and primary actions
- content region with tables/forms/metrics
- optional right-side operator panel for AI-assisted review

Current pages to align:

- `/`
- `/intake-tester`
- `/dashboard/reports`
- `/dashboard/reports/[id]`
- `/dashboard/metrics`
- `/dashboard/monthly-summary`

## Component Inventory

### Foundation

- `AppShell`
- `MarketingNav`
- `ProductNav`
- `PageHeader`
- `ProductStage`
- `AtmosphericBackdrop`

### Controls

- `Button`
- `IconButton`
- `Input`
- `Textarea`
- `Select`
- `FileInput`
- `SegmentedControl`
- `StatusPill`
- `InlineAlert`

### Data Surfaces

- `DataTable`
- `MetricStrip`
- `MetricTile`
- `ReportStatusRow`
- `SourceEvidencePanel`
- `ValidationForm`
- `MonthlySummaryPanel`
- `CsvExportActions`

### AI/Operator Surfaces

- `OperatorPanel`
- `MissingFieldPrompt`
- `FollowUpTaskList`
- `SensitiveDataNotice`
- `ProcessingState`

## States

Every product surface needs:

- loading state shaped like the final layout
- empty state with concrete next action
- error state with specific missing configuration or operation failure
- success/validated state
- sensitive-data state
- incomplete/missing-field state

Avoid generic spinners unless a tiny inline action truly needs one.

## Content Rules

Use restrained Spanish by default for the product:

- "Parte"
- "Validar"
- "Requiere revision"
- "Campo faltante"
- "Seguimiento"
- "Cierre mensual"

Avoid overpromising:

- no "automatic impact reporting" unless validation is mentioned
- no claims that data is complete before review
- no donor/fundraising language until that workflow exists

## Implementation Strategy

This should be implemented as a focused design-system pass, not a broad product refactor.

Suggested order:

1. Add design tokens and fonts.
2. Refine base UI primitives.
3. Add layout primitives for marketing/product layers.
4. Redesign home page as product-led marketing surface.
5. Redesign dashboard shell and reports table.
6. Redesign report detail with operator panel.
7. Redesign metrics and monthly summary.
8. Browser-verify desktop and mobile.

Do not add animation libraries for the first pass. Use CSS transitions and subtle load/hover states. Add a motion library only after there are at least three concrete interaction use cases.

## Open Decisions

These are intentionally deferred until implementation planning:

- Whether the product nav should be left rail or top nav on desktop.
- Whether marketing pages should include pricing/landing routes now or only restyle existing `/`.
- Whether `OperatorPanel` appears on all product pages or only report detail first.

## Acceptance Criteria

- The UI clearly belongs to one system across marketing and product.
- Product pages remain usable for real ONG operations.
- The dashboard no longer looks like default shadcn/Tailwind scaffolding.
- The visual direction matches Agentic Console: product proof, atmospheric stage, quiet data surfaces.
- All text fits on mobile and desktop.
- Browser verification covers desktop and mobile for the main routes.
- Existing tests, lint, typecheck, and build pass.
