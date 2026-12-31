import { TranslationService } from './translation-service';

describe('TranslationService', () => {
  let service: TranslationService;

  beforeAll(() => {
    service = new TranslationService();
  });

  test('should check abstract and return issues', async () => {
    const text = 'The results were significant with a p-value of 0.03. The gene TP53 was studied in vitro.';
    const result = await service.checkAbstract(text, 'statistics');

    expect(result.originalText).toBe(text);
    expect(result.correctedText).toBeDefined();
    expect(result.issues.length).toBeGreaterThan(0);
    expect(result.complianceScore).toBeLessThanOrEqual(100);
    expect(result.suggestions.length).toBeGreaterThan(0);
  });

  test('should detect terminology issues', async () => {
    const text = 'The results were significant.';
    const result = await service.checkAbstract(text, 'statistics');

    const termIssue = result.issues.find(i => i.type === 'terminology');
    expect(termIssue).toBeDefined();
    expect(termIssue?.message).toContain('statistically significant');
  });

  test('should detect style issues', async () => {
    const text = 'The p-value was 0.03.';
    const result = await service.checkAbstract(text, 'statistics');

    const styleIssue = result.issues.find(i => i.ruleId === 'STAT_001');
    expect(styleIssue).toBeDefined();
    expect(styleIssue?.severity).toBe('error');
  });

  test('should calculate compliance score', async () => {
    const cleanText = 'Background: We tested. Methods: We used t-test. Results: P value = 0.03. Conclusions: Significant.';
    const cleanResult = await service.checkAbstract(cleanText);

    const dirtyText = 'The p-value was significant trend toward significance.';
    const dirtyResult = await service.checkAbstract(dirtyText);

    expect(cleanResult.complianceScore).toBeGreaterThan(dirtyResult.complianceScore);
  });

  test('should generate suggestions', async () => {
    const text = 'The p-value was significant.';
    const result = await service.checkAbstract(text);

    const acceptSuggestion = result.suggestions.find(s => s.type === 'accept');
    const reviewSuggestion = result.suggestions.find(s => s.type === 'review');

    expect(acceptSuggestion || reviewSuggestion).toBeDefined();
  });

  test('should export to journal format', async () => {
    const text = 'Background: We tested. Methods: We used t-test. Results: P value = 0.03. Conclusions: Significant.';
    const result = await service.checkAbstract(text);
    const exportResult = await service.exportToJournal(result, 'nature');

    expect(exportResult.formattedText).toBeDefined();
    expect(exportResult.complianceReport.journalName).toBe('Nature');
    expect(exportResult.complianceReport.wordCount).toBeGreaterThan(0);
  });

  test('should get available journals', () => {
    const journals = service.getAvailableJournals();
    expect(journals.length).toBeGreaterThan(0);
    journals.forEach(j => expect(j.id).toBeDefined());
  });

  test('should get journals by discipline', () => {
    const medJournals = service.getAvailableJournals('medicine');
    expect(medJournals.length).toBeGreaterThan(0);
    medJournals.forEach(j => expect(j.discipline).toBe('medicine'));
  });

  test('should get glossary disciplines', () => {
    const disciplines = service.getGlossaryDisciplines();
    expect(disciplines).toContain('statistics');
    expect(disciplines).toContain('biology');
  });

  test('should log usage', () => {
    const initialLogs = service.getUsageLogs().length;
    service.logUsage({
      timestamp: new Date().toISOString(),
      discipline: 'statistics',
      wordCount: 100,
      issuesFound: 5,
      correctionsApplied: 3,
      humanReviewRequested: false
    });
    const logs = service.getUsageLogs();
    expect(logs.length).toBe(initialLogs + 1);
  });

  test('should request human review', async () => {
    const text = 'The p-value was significant.';
    const result = await service.checkAbstract(text);
    const log = service.requestHumanReview(result, 'user123');

    expect(log.humanReviewRequested).toBe(true);
    expect(log.userId).toBe('user123');
    expect(log.wordCount).toBeGreaterThan(0);
  });
});