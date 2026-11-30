/**
 * ============================================================================
 * Automated Web Accessibility (WCAG 2.1 / 2.2) Audit Proof of Concept
 * PoC für automatisierte Web-Barrierefreiheitsprüfungen (WCAG 2.1 / 2.2)
 * Author: Hymavathi Gorli | Senior QA / Test Automation Engineer
 * ============================================================================
 *
 * Purpose / Zweck:
 * Demonstrates automated accessibility testing using Playwright and axe-core
 * targeting WCAG 2.0, 2.1, and 2.2 (Level A & AA) standards — key compliance
 * benchmarks for European (EN 301 549) and German digital accessibility laws
 * (BITV 2.0 / BFSG).
 * Zeigt automatisierte Barrierefreiheitstests mit Playwright und axe-core
 * nach WCAG 2.0, 2.1 und 2.2 (Konformitätsstufen A und AA) – wichtige
 * Maßstäbe für die europäischen und deutschen Vorschriften zur digitalen
 * Barrierefreiheit (EN 301 549, BITV 2.0 und BFSG).
 *
 * QA Strategy Note / Hinweis zur QA-Strategie:
 * Automated rules catch ~30–40% of accessibility defects (missing alt text,
 * color contrast, broken ARIA attributes, missing form labels). This suite
 * can serve as an opt-in CI/CD quality gate and should be paired with manual
 * keyboard-only and screen-reader (NVDA / VoiceOver) testing documented in
 * the repository README.
 * Automatisierte Regeln erkennen etwa 30–40 % der Barrierefreiheitsprobleme
 * (fehlende Alternativtexte, unzureichende Farbkontraste, fehlerhafte ARIA-
 * Attribute und fehlende Formularbeschriftungen). Diese Tests können optional
 * als CI/CD-Qualitätsschranke dienen und sollten durch manuelle Prüfungen nur
 * mit Tastatur sowie mit Screenreadern (NVDA / VoiceOver) ergänzt werden.
 * Die manuellen Prüfungen sind in der README dokumentiert.
 */

import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import * as fs from 'fs';
import * as path from 'path';

// The default W3C "Before" demo is intentionally inaccessible so violations are
// demonstrated out of the box. Set TARGET_URL to audit another page.
// Die W3C-Demoseite „Before“ ist absichtlich nicht barrierefrei und zeigt daher
// direkt mögliche Verstöße. Mit TARGET_URL lässt sich eine andere Seite prüfen.
const TARGET_URL = process.env.TARGET_URL || 'https://www.w3.org/WAI/demos/bad/before/home.html';

// axe-core currently maps WCAG 2.2 rules primarily to wcag22aa; including
// wcag22a is harmless and keeps the requested Level A tag future-proof.
// axe-core ordnet WCAG-2.2-Regeln derzeit hauptsächlich wcag22aa zu. Das
// zusätzliche Tag wcag22a ist unbedenklich und hält die Prüfung zukunftssicher.
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'];
const FAIL_ON_VIOLATIONS = process.env.FAIL_ON_VIOLATIONS?.toLowerCase() === 'true';

interface AuditSummary {
  url: string;
  timestamp: string;
  standardsTested: string[];
  violationCount: number;
  totalViolations: number;
  criticalOrSeriousCount: number;
  violations: Array<{
    ruleId: string;
    impact: string | null | undefined;
    description: string;
    wcagReference: string;
    affectedElementsCount: number;
    sampleHtmlSnippets: string[];
  }>;
}

async function runAccessibilityAudit(): Promise<void> {
  console.log(`\n[A11y Audit] Launching headless Chromium to audit: ${TARGET_URL}`);

  // Launch Chromium in headless mode for fast, reproducible execution in CI/CD.
  // Chromium für eine schnelle und reproduzierbare Ausführung in CI/CD headless starten.
  const browser = await chromium.launch({ headless: true });

  // Use a standard desktop viewport; can be extended to mobile viewports for WCAG 1.4.10 Reflow checks.
  // Standard-Desktop-Ansichtsfenster verwenden; für WCAG-1.4.10-Reflow-Prüfungen kann es um mobile Ansichten ergänzt werden.
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  const page = await context.newPage();

  try {
    // Step 1: Navigate to the target page and wait until network activity settles
    // so dynamically rendered UI components are included in the DOM scan.
    // Schritt 1: Zielseite öffnen und warten, bis die Netzwerkaktivität abklingt,
    // damit dynamisch gerenderte Komponenten in die DOM-Prüfung einbezogen werden.
    await page.goto(TARGET_URL, { waitUntil: 'networkidle', timeout: 30000 });

    // Step 2: Execute axe-core accessibility analysis scoped to WCAG 2.0, 2.1, and 2.2 A/AA rules.
    // Schritt 2: axe-core-Barrierefreiheitsanalyse für WCAG 2.0, 2.1 und 2.2, Stufen A/AA, ausführen.
    console.log(`[A11y Audit] Running axe-core scan with tags: ${WCAG_TAGS.join(', ')}`);
    const axeResults = await new AxeBuilder({ page })
      .withTags(WCAG_TAGS)
      .analyze();

    // Step 3: Structure the raw axe-core output into a clean, actionable QA defect report
    // grouped by severity (critical, serious, moderate, minor) for developers and Product Owners.
    // Schritt 3: axe-core-Ergebnisse als übersichtlichen, umsetzbaren QA-Bericht
    // für Entwicklung und Produktverantwortliche nach Schweregrad gruppieren.
    const criticalOrSerious = axeResults.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );

    const auditSummary: AuditSummary = {
      url: TARGET_URL,
      timestamp: new Date().toISOString(),
      standardsTested: WCAG_TAGS,
      violationCount: axeResults.violations.length,
      totalViolations: axeResults.violations.length,
      criticalOrSeriousCount: criticalOrSerious.length,
      violations: axeResults.violations.map((violation) => ({
        ruleId: violation.id,
        impact: violation.impact,
        description: violation.description,
        wcagReference: violation.helpUrl,
        affectedElementsCount: violation.nodes.length,
        // Include up to 3 failing DOM snippets to speed up developer debugging.
        // Bis zu 3 fehlerhafte DOM-Ausschnitte zur Unterstützung der Fehlersuche aufnehmen.
        sampleHtmlSnippets: violation.nodes.slice(0, 3).map((node) => node.html),
      })),
    };

    // Step 4: Persist the JSON audit report to disk (ready for Jira/Xray attachment or CI artifacts).
    // Schritt 4: JSON-Prüfbericht speichern, z. B. als Jira-/Xray-Anhang oder CI-Artefakt.
    const reportDirectory = path.resolve(__dirname, '..', 'reports');
    fs.mkdirSync(reportDirectory, { recursive: true });

    const reportFilePath = path.join(reportDirectory, 'a11y-report.json');
    fs.writeFileSync(reportFilePath, JSON.stringify(auditSummary, null, 2), 'utf-8');

    // Step 5: Print a clear console summary for immediate visibility in terminal & CI logs.
    // Schritt 5: Eine übersichtliche Zusammenfassung für Terminal und CI-Protokolle ausgeben.
    console.log('------------------------------------------------------------------');
    console.log(`[A11y Audit] Completed for: ${TARGET_URL}`);
    console.log(`[A11y Audit] Total WCAG Rule Violations : ${auditSummary.totalViolations}`);
    console.log(`[A11y Audit] Critical / Serious Issues  : ${auditSummary.criticalOrSeriousCount}`);
    console.log(`[A11y Audit] JSON Report Saved To       : ${reportFilePath}`);
    console.log('------------------------------------------------------------------\n');

    if (FAIL_ON_VIOLATIONS && auditSummary.criticalOrSeriousCount > 0) {
      throw new Error(
        `Accessibility quality gate failed: ${auditSummary.criticalOrSeriousCount} critical/serious WCAG violations found.`
      );
    }
  } finally {
    // Always close browser resources cleanly even if an error occurs.
    // Browser-Ressourcen auch bei einem Fehler immer ordnungsgemäß schließen.
    await browser.close();
  }
}

runAccessibilityAudit().catch((error) => {
  console.error('[A11y Audit] Execution failed:', error);
  process.exit(1);
});