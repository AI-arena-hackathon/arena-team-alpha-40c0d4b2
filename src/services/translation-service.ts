import { GlossaryService } from './glossary';
import { StyleCheckerService } from './style-checker';
import { JournalFormatterService, ComplianceReport } from './journal-formatter';
import {
  CheckResult,
  Issue,
  Suggestion,
  UsageLog,
  PluginConfig,
  JournalTemplate
} from '../types';
import * as fs from 'fs';
import * as path from 'path';

export class TranslationService {
  private glossary: GlossaryService;
  private styleChecker: StyleCheckerService;
  private journalFormatter: JournalFormatterService;
  private usageLogPath: string;
  private config: PluginConfig;

  constructor(config?: Partial<PluginConfig>) {
    this.config = {
      glossaryPath: config?.glossaryPath || path.join(__dirname, '..', 'data', 'stem-glossary.json'),
      styleRulesPath: config?.styleRulesPath || path.join(__dirname, '..', 'data', 'style-rules.json'),
      journalTemplatesPath: config?.journalTemplatesPath || path.join(__dirname, '..', 'data', 'journal-templates.json'),
      apiEndpoint: config?.apiEndpoint,
      enableHumanReview: config?.enableHumanReview ?? true
    };

    this.glossary = new GlossaryService(this.config.glossaryPath);
    this.styleChecker = new StyleCheckerService(this.config.styleRulesPath);
    this.journalFormatter = new JournalFormatterService(this.config.journalTemplatesPath);
    this.usageLogPath = path.join(__dirname, '..', 'logs', 'usage.log');

    this.ensureLogDirectory();
  }

  private ensureLogDirectory(): void {
    const logDir = path.dirname(this.usageLogPath);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
  }

  async checkAbstract(text: string, discipline?: string): Promise<CheckResult> {
    const terminologyIssues = this.glossary.checkTerminology(text, discipline);
    const styleIssues = this.styleChecker.checkText(text, discipline);

    const allIssues: Issue[] = [
      ...terminologyIssues.map(t => ({
        id: `TERM_${t.location.start}`,
        type: 'terminology' as const,
        severity: 'warning' as const,
        message: `Consider using "${t.entry.preferredForm}" instead of "${t.term}"`,
        location: t.location,
        suggestedFix: t.entry.preferredForm,
        ruleId: 'TERMINOLOGY'
      })),
      ...styleIssues
    ];

    const correctedText = this.styleChecker.applyFixes(text, styleIssues);
    const complianceScore = this.calculateComplianceScore(text, allIssues);
    const suggestions = this.generateSuggestions(allIssues);

    return {
      originalText: text,
      correctedText,
      issues: allIssues,
      complianceScore,
      suggestions
    };
  }

  private calculateComplianceScore(text: string, issues: Issue[]): number {
    if (text.length === 0) return 100;

    const errorCount = issues.filter(i => i.severity === 'error').length;
    const warningCount = issues.filter(i => i.severity === 'warning').length;
    const infoCount = issues.filter(i => i.severity === 'info').length;

    const penalty = errorCount * 10 + warningCount * 5 + infoCount * 1;
    const maxPenalty = Math.min(penalty, 100);

    return Math.max(0, 100 - maxPenalty);
  }

  private generateSuggestions(issues: Issue[]): Suggestion[] {
    const suggestions: Suggestion[] = [];

    for (const issue of issues) {
      if (issue.severity === 'error' && issue.suggestedFix) {
        suggestions.push({
          type: 'accept',
          text: issue.suggestedFix,
          reason: `Fix ${issue.type} error: ${issue.message}`
        });
      } else if (issue.severity === 'warning' && issue.suggestedFix) {
        suggestions.push({
          type: 'review',
          text: issue.suggestedFix,
          reason: `Review ${issue.type} warning: ${issue.message}`
        });
      } else if (issue.severity === 'info') {
        suggestions.push({
          type: 'ignore',
          text: issue.message,
          reason: `Informational: ${issue.message}`
        });
      }
    }

    return suggestions;
  }

  async exportToJournal(result: CheckResult, journalId: string): Promise<{ formattedText: string; complianceReport: ComplianceReport }> {
    return this.journalFormatter.formatForJournal(result, journalId);
  }

  getAvailableJournals(discipline?: string): JournalTemplate[] {
    return discipline
      ? this.journalFormatter.getTemplatesByDiscipline(discipline)
      : this.journalFormatter.getAllTemplates();
  }

  getGlossaryDisciplines(): string[] {
    return this.glossary.getAllDisciplines();
  }

  logUsage(log: UsageLog): void {
    const logEntry = {
      ...log,
      timestamp: new Date().toISOString()
    };

    fs.appendFileSync(this.usageLogPath, JSON.stringify(logEntry) + '\n');
  }

  getUsageLogs(): UsageLog[] {
    if (!fs.existsSync(this.usageLogPath)) return [];

    const content = fs.readFileSync(this.usageLogPath, 'utf-8');
    return content.trim().split('\n').filter(line => line).map(line => JSON.parse(line));
  }

  applySuggestions(result: CheckResult, acceptedSuggestionIds: string[]): string {
    let text = result.correctedText;
    const acceptedSuggestions = result.suggestions.filter((_, i) => acceptedSuggestionIds.includes(String(i)));

    for (const suggestion of acceptedSuggestions) {
      if (suggestion.type === 'accept' || suggestion.type === 'review') {
        text = text.replace(new RegExp(this.escapeRegExp(suggestion.text), 'g'), suggestion.text);
      }
    }

    return text;
  }

  requestHumanReview(result: CheckResult, userId?: string): UsageLog {
    const log: UsageLog = {
      timestamp: new Date().toISOString(),
      userId,
      discipline: 'general',
      wordCount: result.originalText.split(/\s+/).length,
      issuesFound: result.issues.length,
      correctionsApplied: result.suggestions.filter(s => s.type === 'accept').length,
      humanReviewRequested: true
    };

    this.logUsage(log);
    return log;
  }

  private escapeRegExp(string: string): string {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}