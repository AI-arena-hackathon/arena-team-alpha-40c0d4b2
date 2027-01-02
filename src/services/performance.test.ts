import { GlossaryService } from './glossary';
import { StyleCheckerService } from './style-checker';
import { TranslationService } from './translation-service';

describe('Performance Tests', () => {
  let glossary: GlossaryService;
  let styleChecker: StyleCheckerService;
  let translationService: TranslationService;

  beforeAll(() => {
    glossary = new GlossaryService();
    styleChecker = new StyleCheckerService();
    translationService = new TranslationService();
  });

  const sampleText = `
Background: The p-value was 0.03 and results were significant. The gene TP53 was studied in vitro and in vivo. 
Methods: We used t-test and ANOVA for statistical analysis. The sample size was n = 50 per group. 
Results: The correlation was 0.85 with a 95% CI [0.75, 0.92]. The mean ± SD was 10.5 ± 2.3. 
There was a trend toward significance for the secondary endpoint. 
Conclusions: The results are statistically significant. et al found similar results. 
The fold change was 2.5x fold. The gene was downregulated and upregulated.
  `.repeat(10);

  test('GlossaryService.checkTerminology should complete within time budget', () => {
    const start = process.hrtime.bigint();
    const issues = glossary.checkTerminology(sampleText, 'statistics');
    const end = process.hrtime.bigint();
    const durationMs = Number(end - start) / 1_000_000;

    expect(issues.length).toBeGreaterThan(0);
    expect(durationMs).toBeLessThan(100);
  });

  test('StyleCheckerService.checkText should complete within time budget', () => {
    const start = process.hrtime.bigint();
    const issues = styleChecker.checkText(sampleText, 'statistics');
    const end = process.hrtime.bigint();
    const durationMs = Number(end - start) / 1_000_000;

    expect(issues.length).toBeGreaterThan(0);
    expect(durationMs).toBeLessThan(100);
  });

  test('TranslationService.checkAbstract should complete within time budget', async () => {
    const start = process.hrtime.bigint();
    const result = await translationService.checkAbstract(sampleText, 'statistics');
    const end = process.hrtime.bigint();
    const durationMs = Number(end - start) / 1_000_000;

    expect(result.issues.length).toBeGreaterThan(0);
    expect(result.complianceScore).toBeLessThanOrEqual(100);
    expect(durationMs).toBeLessThan(200);
  });

  test('Repeated GlossaryService checks should not degrade (caching works)', () => {
    const durations: number[] = [];
    for (let i = 0; i < 10; i++) {
      const start = process.hrtime.bigint();
      glossary.checkTerminology(sampleText, 'statistics');
      const end = process.hrtime.bigint();
      durations.push(Number(end - start) / 1_000_000);
    }

    const avgDuration = durations.reduce((a, b) => a + b, 0) / durations.length;
    const firstRun = durations[0];
    const lastRun = durations[durations.length - 1];

    expect(avgDuration).toBeLessThan(100);
    expect(lastRun).toBeLessThan(firstRun * 2);
  });

  test('GlossaryService should handle all disciplines efficiently', () => {
    const disciplines = glossary.getAllDisciplines();
    const totalStart = process.hrtime.bigint();

    for (const discipline of disciplines) {
      glossary.checkTerminology(sampleText, discipline);
    }

    const totalEnd = process.hrtime.bigint();
    const totalDurationMs = Number(totalEnd - totalStart) / 1_000_000;

    expect(totalDurationMs).toBeLessThan(500);
  });
});