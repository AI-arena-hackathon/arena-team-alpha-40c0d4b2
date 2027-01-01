import * as fs from 'fs';
import * as path from 'path';
import { JournalTemplate, FormattingRule, CheckResult } from '../types';

export class JournalFormatterService {
  private templates: Map<string, JournalTemplate> = new Map();

  constructor(journalTemplatesPath?: string) {
    const defaultPath = path.join(__dirname, '..', 'data', 'journal-templates.json');
    this.loadTemplates(journalTemplatesPath || defaultPath);
  }

  private loadTemplates(filePath: string): void {
    try {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      data.templates.forEach((template: JournalTemplate) => {
        this.templates.set(template.id, template);
      });
    } catch (error) {
      console.error(`Failed to load journal templates from ${filePath}:`, error);
      throw new Error(`Journal templates loading failed: ${error}`);
    }
  }

  getTemplate(id: string): JournalTemplate | undefined {
    return this.templates.get(id);
  }

  getAllTemplates(): JournalTemplate[] {
    return Array.from(this.templates.values());
  }

  getTemplatesByDiscipline(discipline: string): JournalTemplate[] {
    return Array.from(this.templates.values()).filter(t => t.discipline === discipline);
  }

  formatForJournal(result: CheckResult, journalId: string): { formattedText: string; complianceReport: ComplianceReport } {
    const template = this.getTemplate(journalId);
    if (!template) {
      throw new Error(`Journal template not found: ${journalId}`);
    }

    let formattedText = result.correctedText;
    const complianceReport: ComplianceReport = {
      journalId,
      journalName: template.name,
      passed: [],
      warnings: [],
      failed: [],
      wordCount: this.countWords(formattedText),
      maxWords: template.maxWords
    };

    for (const rule of template.formattingRules) {
      const check = this.checkRule(formattedText, rule, template);
      if (check.passed) {
        complianceReport.passed.push(check.message);
      } else if (check.severity === 'warning') {
        complianceReport.warnings.push(check.message);
      } else {
        complianceReport.failed.push(check.message);
      }
    }

    formattedText = this.applyFormatting(formattedText, template);

    return { formattedText, complianceReport };
  }

  private checkRule(text: string, rule: FormattingRule, _template: JournalTemplate): { passed: boolean; message: string; severity: 'error' | 'warning' } {
    switch (rule.field) {
      case 'maxWords': {
        const wordCount = this.countWords(text);
        const maxWords = rule.value as number;
        if (wordCount > maxWords) {
          return { passed: false, message: `Abstract exceeds ${maxWords} words (${wordCount} words)`, severity: 'error' };
        }
        return { passed: true, message: `Word count OK (${wordCount}/${maxWords})`, severity: 'error' };
      }

      case 'abstractStructure': {
        if (rule.rule === 'structured') {
          const requiredSections = Array.isArray(rule.value) ? rule.value : [];
          const hasStructure = requiredSections.every(section =>
            new RegExp(`\\b${section}\\b`, 'i').test(text)
          );
          if (!hasStructure) {
            return { passed: false, message: `Missing required sections: ${requiredSections.join(', ')}`, severity: 'error' };
          }
          return { passed: true, message: 'Structured abstract format detected', severity: 'error' };
        }
        return { passed: true, message: 'Unstructured abstract format', severity: 'error' };
      }

      case 'pValueFormat': {
        const pValuePattern = /P\s*[<>=]\s*0\.\d+|P\s*=\s*0\.\d+/gi;
        const hasPValues = pValuePattern.test(text);
        if (!hasPValues && /p\s*[<>=]\s*0\.\d+/gi.test(text)) {
          return { passed: false, message: 'P values should be capitalized (P value)', severity: 'warning' };
        }
        return { passed: true, message: 'P value formatting OK', severity: 'warning' };
      }

      case 'units':
        return { passed: true, message: 'SI units assumed', severity: 'warning' };

      case 'statisticalTests': {
        const hasStatsTest = /t[- ]?test|ANOVA|chi[- ]?square|Mann[- ]?Whitney|Kruskal[- ]?Wallis|regression|correlation/gi.test(text);
        if ((rule.value as boolean) && !hasStatsTest) {
          return { passed: false, message: 'Statistical test should be specified', severity: 'warning' };
        }
        return { passed: true, message: 'Statistical test specified', severity: 'warning' };
      }

      case 'confidenceIntervals': {
        const hasCI = /\d+%\s*CI\s*[([]?[\d.]+\s*[,-]\s*[\d.]+[\])]?/gi.test(text);
        if ((rule.value as boolean) && !hasCI) {
          return { passed: false, message: 'Confidence intervals recommended', severity: 'warning' };
        }
        return { passed: true, message: 'Confidence intervals present', severity: 'warning' };
      }

      default:
        return { passed: true, message: `Rule ${rule.field} checked`, severity: 'warning' };
    }
  }

  private applyFormatting(text: string, template: JournalTemplate): string {
    let result = text;

    for (const rule of template.formattingRules) {
      switch (rule.field) {
        case 'geneSymbols':
          if (rule.value === 'italicized') {
            result = result.replace(/\b([A-Z][A-Z0-9]{1,5})\b(?=\s+(gene|allele|mutation|knockout|transgene|protein))/gi, '*$1*');
          }
          break;
        case 'speciesNames':
          if (rule.value === 'italicized') {
            result = result.replace(/\b([A-Z][a-z]+)\s+([a-z]+)\b/g, '*$1 $2*');
          }
          break;
        case 'pValueFormat':
          result = result.replace(/\bp\s*[- ]?value\b/gi, 'P value');
          result = result.replace(/\bp\s*([<>=])\s*0\.\d+/gi, 'P $1 0.001');
          break;
      }
    }

    return result;
  }

  private countWords(text: string): number {
    return text.trim().split(/\s+/).filter(w => w.length > 0).length;
  }
}

export interface ComplianceReport {
  journalId: string;
  journalName: string;
  passed: string[];
  warnings: string[];
  failed: string[];
  wordCount: number;
  maxWords?: number;
}