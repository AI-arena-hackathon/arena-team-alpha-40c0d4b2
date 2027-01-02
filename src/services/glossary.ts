import * as fs from 'fs';
import * as path from 'path';
import { GlossaryEntry } from '../types';

interface CompiledGlossaryEntry extends GlossaryEntry {
  regex: RegExp;
}

export class GlossaryService {
  private entries: Map<string, CompiledGlossaryEntry> = new Map();
  private disciplineIndex: Map<string, Set<string>> = new Map();

  constructor(glossaryPath?: string) {
    const defaultPath = path.join(__dirname, '..', 'data', 'stem-glossary.json');
    this.loadGlossary(glossaryPath || defaultPath);
  }

  private loadGlossary(filePath: string): void {
    try {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      data.entries.forEach((entry: GlossaryEntry) => {
        const key = entry.term.toLowerCase();
        const compiledEntry: CompiledGlossaryEntry = {
          ...entry,
          regex: new RegExp(`\\b${this.escapeRegExp(entry.term)}\\b`, 'gi')
        };
        this.entries.set(key, compiledEntry);

        if (!this.disciplineIndex.has(entry.discipline)) {
          this.disciplineIndex.set(entry.discipline, new Set());
        }
        this.disciplineIndex.get(entry.discipline)!.add(key);
      });
    } catch (error) {
      console.error(`Failed to load glossary from ${filePath}:`, error);
      throw new Error(`Glossary loading failed: ${error}`);
    }
  }

  getEntry(term: string): GlossaryEntry | undefined {
    return this.entries.get(term.toLowerCase());
  }

  getEntriesByDiscipline(discipline: string): GlossaryEntry[] {
    const keys = this.disciplineIndex.get(discipline);
    if (!keys) return [];
    return Array.from(keys).map(key => this.entries.get(key)!).filter(Boolean);
  }

  getAllDisciplines(): string[] {
    return Array.from(this.disciplineIndex.keys());
  }

  checkTerminology(text: string, discipline?: string): { term: string; entry: GlossaryEntry; location: { start: number; end: number } }[] {
    const results: { term: string; entry: GlossaryEntry; location: { start: number; end: number } }[] = [];
    const entriesToCheck = discipline ? this.getEntriesByDiscipline(discipline) : Array.from(this.entries.values());

    for (const entry of entriesToCheck) {
      const compiledEntry = this.entries.get(entry.term.toLowerCase());
      if (!compiledEntry) continue;

      const regex = compiledEntry.regex;
      let match;
      while ((match = regex.exec(text)) !== null) {
        if (entry.preferredForm.toLowerCase() !== entry.term.toLowerCase()) {
          results.push({
            term: match[0],
            entry,
            location: { start: match.index, end: match.index + match[0].length }
          });
        }
        if (!regex.global) break;
      }
      regex.lastIndex = 0;
    }

    return results.sort((a, b) => a.location.start - b.location.start);
  }

  private escapeRegExp(string: string): string {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  getPreferredForm(term: string): string {
    const entry = this.getEntry(term);
    return entry?.preferredForm || term;
  }

  getAlternatives(term: string): string[] {
    const entry = this.getEntry(term);
    return entry?.alternatives || [];
  }
}