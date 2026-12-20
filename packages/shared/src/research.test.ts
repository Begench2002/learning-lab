import { describe, expect, it } from 'vitest';
import {
  authorityScore,
  canonicalizeUrl,
  crossReferenceClaims,
  deduplicateSources,
  extractPassages,
  formatCitation,
  generateSearchQueries,
  rankSources,
} from './research.js';
import type { ResearchSource } from './types.js';

const mit: ResearchSource = {
  id: '1',
  title: 'MIT 6.004 Computation Structures',
  url: 'https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/?utm_source=test',
  snippet: 'Architecture of digital systems and performance measures.',
  authorityScore: 0,
  kind: 'research',
};

const blog: ResearchSource = {
  id: '2',
  title: 'A blog about computers',
  url: 'https://medium.com/example/computer-architecture',
  snippet: 'A casual overview.',
  authorityScore: 0,
  kind: 'research',
};

describe('research utilities', () => {
  it('canonicalizes URLs and strips tracking params', () => {
    expect(canonicalizeUrl('https://OCW.MIT.EDU/courses/demo/?utm_source=x#top')).toBe(
      'https://ocw.mit.edu/courses/demo',
    );
  });

  it('scores academic hosts above blogs', () => {
    expect(authorityScore(mit.url, mit.title)).toBeGreaterThan(authorityScore(blog.url, blog.title));
  });

  it('deduplicates sources by canonical URL and merges passages', () => {
    const duplicate: ResearchSource = {
      ...mit,
      id: '3',
      url: 'https://ocw.mit.edu/courses/6-004-computation-structures-spring-2017/',
      passages: ['Gates then registers then instructions.'],
      authorityScore: 90,
    };
    const result = deduplicateSources([
      { ...mit, authorityScore: 80, passages: ['Architecture of digital systems.'] },
      duplicate,
    ]);
    expect(result).toHaveLength(1);
    expect(result[0].passages).toEqual(
      expect.arrayContaining(['Architecture of digital systems.', 'Gates then registers then instructions.']),
    );
  });

  it('ranks higher authority sources first', () => {
    const ranked = rankSources([
      { ...blog, authorityScore: 10 },
      { ...mit, authorityScore: 90 },
    ]);
    expect(ranked[0].id).toBe('1');
  });

  it('formats clickable citation text', () => {
    expect(formatCitation({ ...mit, authors: 'Chris Terman', year: '2017' }, 1)).toContain(
      '[1] Chris Terman. MIT 6.004 Computation Structures (2017).',
    );
  });

  it('extracts passages that match query terms', () => {
    const passages = extractPassages(
      'Caches exploit temporal locality. Sorting algorithms compare keys. Temporal locality keeps recent data nearby.',
      'temporal locality cache',
    );
    expect(passages[0]).toMatch(/temporal locality/i);
  });

  it('generates targeted educational search queries', () => {
    const queries = generateSearchQueries('computer architecture');
    expect(queries[0]).toContain('site:.edu');
    expect(queries.length).toBeGreaterThan(1);
  });

  it('flags claims with insufficient support', () => {
    const flags = crossReferenceClaims(['quantum teleportation of textbooks'], [
      { ...mit, authorityScore: 90 },
    ]);
    expect(flags[0]?.kind).toBe('insufficient');
  });
});
