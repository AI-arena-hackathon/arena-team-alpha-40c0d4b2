import { JournalFormatterService } from './journal-formatter';
import { CheckResult } from '../types';

describe('JournalFormatterService', () => {
  let formatter: JournalFormatterService;

  beforeAll(() => {
    formatter = new JournalFormatterService();
  });

  test('should load journal templates', () => {
    const templates = formatter.getAllTemplates();
    expect(templates.length).toBeGreaterThan(0);
  });

  test('should get template by id', () => {
    const nature = formatter.getTemplate('nature');
    expect(nature).toBeDefined();
    expect(nature?.name).toBe('Nature');
    expect(nature?.maxWords).toBe(300);
  });

  test('should get templates by discipline', () => {
    const medJournals = formatter.getTemplatesByDiscipline('medicine');
    expect(medJournals.length).toBeGreaterThan(0);
    medJournals.forEach(j => expect(j.discipline).toBe('medicine'));
  });

  test('should format for Nature journal', () => {
    const result: CheckResult = {
      originalText: 'Background: We tested the hypothesis. Methods: We used t-test. Results: P value < 0.05. Conclusions: Significant.',
      correctedText: 'Background: We tested the hypothesis. Methods: We used t-test. Results: P value < 0.05. Conclusions: Significant.',
      issues: [],
      complianceScore: 90,
      suggestions: []
    };

    const exportResult = formatter.formatForJournal(result, 'nature');
    expect(exportResult.formattedText).toBeDefined();
    expect(exportResult.complianceReport.journalName).toBe('Nature');
    expect(exportResult.complianceReport.wordCount).toBeGreaterThan(0);
  });

  test('should detect word count violation', () => {
    const longText = 'word '.repeat(400);
    const result: CheckResult = {
      originalText: longText,
      correctedText: longText,
      issues: [],
      complianceScore: 50,
      suggestions: []
    };

    const exportResult = formatter.formatForJournal(result, 'nature');
    expect(exportResult.complianceReport.failed.length).toBeGreaterThan(0);
    expect(exportResult.complianceReport.failed.some(f => f.includes('exceeds'))).toBe(true);
  });

  test('should detect missing structured abstract sections', () => {
    const result: CheckResult = {
      originalText: 'This is an unstructured abstract without required sections.',
      correctedText: 'This is an unstructured abstract without required sections.',
      issues: [],
      complianceScore: 80,
      suggestions: []
    };

    const exportResult = formatter.formatForJournal(result, 'nejm');
    expect(exportResult.complianceReport.failed.length).toBeGreaterThan(0);
    expect(exportResult.complianceReport.failed.some(f => f.includes('Missing required sections'))).toBe(true);
  });

  test('should apply gene symbol italicization', () => {
    const result: CheckResult = {
      originalText: 'The TP53 gene was mutated.',
      correctedText: 'The TP53 gene was mutated.',
      issues: [],
      complianceScore: 90,
      suggestions: []
    };

    const exportResult = formatter.formatForJournal(result, 'cell');
    expect(exportResult.formattedText).toContain('*TP53*');
  });

  test('should apply P value capitalization', () => {
    const result: CheckResult = {
      originalText: 'The p-value was 0.03.',
      correctedText: 'The p-value was 0.03.',
      issues: [],
      complianceScore: 90,
      suggestions: []
    };

    const exportResult = formatter.formatForJournal(result, 'nature');
    expect(exportResult.formattedText).toContain('P value');
  });
});