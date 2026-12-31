export interface GlossaryEntry {
  term: string;
  definition: string;
  discipline: string;
  preferredForm: string;
  alternatives: string[];
  context?: string;
}

export interface StyleRule {
  id: string;
  name: string;
  description: string;
  pattern: RegExp;
  replacement: string;
  severity: 'error' | 'warning' | 'info';
  discipline?: string;
}

export interface JournalTemplate {
  id: string;
  name: string;
  discipline: string;
  formattingRules: FormattingRule[];
  citationStyle: string;
  abstractStructure: string[];
  maxWords?: number;
}

export interface FormattingRule {
  field: string;
  rule: string;
  value: string | number | boolean;
}

export interface CheckResult {
  originalText: string;
  correctedText: string;
  issues: Issue[];
  complianceScore: number;
  suggestions: Suggestion[];
}

export interface Issue {
  id: string;
  type: 'terminology' | 'style' | 'formatting' | 'statistics';
  severity: 'error' | 'warning' | 'info';
  message: string;
  location: { start: number; end: number };
  suggestedFix?: string;
  ruleId?: string;
}

export interface Suggestion {
  type: 'accept' | 'review' | 'ignore';
  text: string;
  reason: string;
}

export interface UsageLog {
  timestamp: string;
  userId?: string;
  discipline: string;
  journalId?: string;
  wordCount: number;
  issuesFound: number;
  correctionsApplied: number;
  humanReviewRequested: boolean;
}

export interface PluginConfig {
  glossaryPath: string;
  styleRulesPath: string;
  journalTemplatesPath: string;
  apiEndpoint?: string;
  enableHumanReview: boolean;
}