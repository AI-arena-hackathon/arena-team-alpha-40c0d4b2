import { StyleCheckerService } from './style-checker';

describe('StyleCheckerService', () => {
  let checker: StyleCheckerService;

  beforeAll(() => {
    checker = new StyleCheckerService();
  });

  test('should load style rules', () => {
    const rules = checker.getRules();
    expect(rules.length).toBeGreaterThan(0);
  });

  test('should filter rules by discipline', () => {
    const statsRules = checker.getRules('statistics');
    expect(statsRules.length).toBeGreaterThan(0);
    statsRules.forEach(rule => {
      expect(rule.discipline).toBe('statistics');
    });
  });

  test('should detect P-value capitalization error', () => {
    const text = 'The p-value was 0.03';
    const issues = checker.checkText(text, 'statistics');
    const pValueIssue = issues.find(i => i.ruleId === 'STAT_001');
    expect(pValueIssue).toBeDefined();
    expect(pValueIssue?.severity).toBe('error');
    expect(pValueIssue?.suggestedFix).toBe('P value');
  });

  test('should detect "significant" without "statistically"', () => {
    const text = 'The results were significant';
    const issues = checker.checkText(text, 'statistics');
    const sigIssue = issues.find(i => i.ruleId === 'STAT_002');
    expect(sigIssue).toBeDefined();
    expect(sigIssue?.severity).toBe('warning');
  });

  test('should detect "trend toward significance"', () => {
    const text = 'There was a trend toward significance';
    const issues = checker.checkText(text, 'statistics');
    const trendIssue = issues.find(i => i.ruleId === 'STAT_003');
    expect(trendIssue).toBeDefined();
    expect(trendIssue?.severity).toBe('error');
  });

  test('should detect et al. formatting', () => {
    const text = 'Smith et al found that';
    const issues = checker.checkText(text);
    const etAlIssue = issues.find(i => i.ruleId === 'STYLE_002');
    expect(etAlIssue).toBeDefined();
    expect(etAlIssue?.severity).toBe('error');
  });

  test('should apply fixes to text', () => {
    const text = 'The p-value was 0.03 and the results were significant';
    const issues = checker.checkText(text, 'statistics');
    const fixed = checker.applyFixes(text, issues);
    expect(fixed).toContain('P value');
    expect(fixed).toContain('statistically significant');
  });

  test('should add custom rules', () => {
    const initialCount = checker.getRules().length;
    checker.addCustomRule({
      id: 'CUSTOM_001',
      name: 'Custom rule',
      description: 'Test custom rule',
      pattern: /test/gi,
      replacement: 'exam',
      severity: 'warning'
    });
    expect(checker.getRules().length).toBe(initialCount + 1);
  });
});