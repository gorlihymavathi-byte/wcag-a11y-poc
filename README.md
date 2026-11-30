# WCAG Accessibility Audit PoC

This proof of concept demonstrates browser-based accessibility testing with
Playwright and axe-core. It checks WCAG 2.0, 2.1, and 2.2 A/AA rules, summarizes
the results in the console, and writes a JSON report to
`reports/a11y-report.json`. The audit can run as a local check or as an opt-in
CI quality gate.

Automated checks identify only a subset of accessibility issues. Pair these
results with manual keyboard and screen-reader testing.

## Setup

Requires Node.js 22.12 or later. Install dependencies and the Chromium browser:

```sh
npm install
npx playwright install chromium
```

## Run

```sh
npm test
```

`npm test` runs the TypeScript check followed by the accessibility audit.
Individual commands are available as `npm run typecheck` and
`npm run test:a11y`.

By default, the audit targets the W3C
[Before and After Demonstration - Before page](https://www.w3.org/WAI/demos/bad/before/home.html).
This page is intentionally inaccessible so the demo produces violations; the
default run reports them but exits successfully.

To audit a different URL:

```sh
TARGET_URL=https://example.com npm run test:a11y
```

## CI quality gate

The quality gate is opt-in. Set `FAIL_ON_VIOLATIONS=true` to exit with code 1
when the scan finds any critical or serious violations:

```sh
FAIL_ON_VIOLATIONS=true npm run test:a11y
```

`FAIL_ON_VIOLATIONS` defaults to `false` so the default demo can run successfully
even though its sample page has accessibility violations. Use the gate with a
real application URL in CI.

## WCAG tags and observed findings

The audit includes `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22a`, and
`wcag22aa`. axe-core currently maps WCAG 2.2 rules primarily under `wcag22aa`;
including `wcag22a` as well is harmless and future-proof.

An observed run against the intentionally inaccessible default demo reported
six violations:

- Color contrast
- Missing document language
- Images without alternative text
- Links without discernible names
- A select control without an accessible name
- Touch targets that are too small

The report includes the current findings and affected-element samples. Results
can change if the remote demo page or axe-core rules change.

## Manual testing checklist

Automated scans cannot verify every accessibility requirement. For a fuller
review, pair the report with manual checks:

- [ ] Complete primary tasks using only the keyboard; confirm logical focus
      order and that focus is always visible.
- [ ] Confirm dialogs, menus, and other interactive components can be opened,
      used, and dismissed from the keyboard.
- [ ] Check page structure and accessible names with a screen reader, such as
      NVDA or VoiceOver.
- [ ] Verify headings, landmarks, form labels, validation messages, and status
      updates are announced meaningfully.
- [ ] Check zoom/reflow and text spacing at narrow viewport sizes.
- [ ] Confirm color contrast and that color is not the only way information is
      conveyed.
