import { GlossaryService } from './glossary';

describe('GlossaryService', () => {
  let glossary: GlossaryService;

  beforeAll(() => {
    glossary = new GlossaryService();
  });

  test('should load glossary entries', () => {
    const entry = glossary.getEntry('significant');
    expect(entry).toBeDefined();
    expect(entry?.term).toBe('significant');
    expect(entry?.preferredForm).toBe('statistically significant');
  });

  test('should return undefined for unknown terms', () => {
    const entry = glossary.getEntry('unknownterm');
    expect(entry).toBeUndefined();
  });

  test('should get entries by discipline', () => {
    const statsEntries = glossary.getEntriesByDiscipline('statistics');
    expect(statsEntries.length).toBeGreaterThan(0);
    statsEntries.forEach(entry => {
      expect(entry.discipline).toBe('statistics');
    });
  });

  test('should get all disciplines', () => {
    const disciplines = glossary.getAllDisciplines();
    expect(disciplines).toContain('statistics');
    expect(disciplines).toContain('biology');
    expect(disciplines).toContain('genetics');
  });

  test('should check terminology in text', () => {
    const text = 'The results were significant with a p-value of 0.03';
    const issues = glossary.checkTerminology(text, 'statistics');
    expect(issues.length).toBeGreaterThan(0);
    const sigIssue = issues.find(i => i.term.toLowerCase() === 'significant');
    expect(sigIssue).toBeDefined();
    expect(sigIssue?.entry.preferredForm).toBe('statistically significant');
  });

  test('should get preferred form', () => {
    expect(glossary.getPreferredForm('significant')).toBe('statistically significant');
    expect(glossary.getPreferredForm('unknown')).toBe('unknown');
  });

  test('should get alternatives', () => {
    const alts = glossary.getAlternatives('p-value');
    expect(alts).toContain('P value');
    expect(alts).toContain('p value');
  });
});