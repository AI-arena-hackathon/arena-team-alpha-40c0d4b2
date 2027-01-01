import * as fs from 'fs';
import * as path from 'path';
import { StyleRule, Issue } from '../types';

interface RawStyleRule {
  id: string;
  name: string;
  description: string;
  pattern: string;
  replacement: string;
  severity: 'error' | 'warning' | 'info';
  discipline?: string;
}

export class StyleCheckerService {
  private rules: StyleRule[] = [];

  constructor(styleRulesPath?: string) {
    const defaultPath = path.join(__dirname, '..', 'data', 'style-rules.json');
    this.loadRules(styleRulesPath || defaultPath);
  }

  private loadRules(filePath: string): void {
    try {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      this.rules = data.rules.map((rule: RawStyleRule) => ({
        ...rule,
        pattern: new RegExp(rule.pattern, 'gi')
      }));
    } catch (error) {
      console.error(`Failed to load style rules from ${filePath}:`, error);
      throw new Error(`Style rules loading failed: ${error}`);
    }
  }

  getRules(discipline?: string): StyleRule[] {
    if (!discipline) return this.rules;
    return this.rules.filter(rule => !rule.discipline || rule.discipline === discipline);
  }

  checkText(text: string, discipline?: string): Issue[] {
    const issues: Issue[] = [];
    const rules = this.getRules(discipline);

    for (const rule of rules) {
      const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
      const replaceRegex = new RegExp(rule.pattern.source);
      let match;
      while ((match = regex.exec(text)) !== null) {
        const issue: Issue = {
          id: `${rule.id}_${match.index}`,
          type: this.categorizeRule(rule.id),
          severity: rule.severity,
          message: rule.description,
          location: { start: match.index, end: match.index + match[0].length },
          suggestedFix: match[0].replace(replaceRegex, rule.replacement),
          ruleId: rule.id
        };
        issues.push(issue);

        if (!regex.global) break;
      }
    }

    return issues.sort((a, b) => a.location.start - b.location.start);
  }

  private categorizeRule(ruleId: string): 'terminology' | 'style' | 'formatting' | 'statistics' {
    if (ruleId.startsWith('STAT_')) return 'statistics';
    if (ruleId.startsWith('FORMAT_')) return 'formatting';
    return 'style';
  }

  applyFixes(text: string, issues: Issue[]): string {
    let result = text;
    const sortedIssues = [...issues].sort((a, b) => b.location.start - a.location.start);

    for (const issue of sortedIssues) {
      if (issue.suggestedFix && issue.suggestedFix !== issue.message) {
        result = result.slice(0, issue.location.start) + issue.suggestedFix + result.slice(issue.location.end);
      }
    }

    return result;
  }

  addCustomRule(rule: StyleRule): void {
    this.rules.push(rule);
  }
}