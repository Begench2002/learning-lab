import type { EvidenceFlag, ResearchSource } from './types.js';

const ACADEMIC_HOST_HINTS = [
  '.edu',
  '.ac.uk',
  '.edu.au',
  '.ac.jp',
  'arxiv.org',
  'doi.org',
  'ieee.org',
  'acm.org',
  'nih.gov',
  'ncbi.nlm.nih.gov',
  'nature.com',
  'science.org',
  'springer.com',
  'wiley.com',
  'jstor.org',
  'ocw.mit.edu',
  'openstax.org',
  'khanacademy.org',
];

const OFFICIAL_DOC_HINTS = [
  'developer.mozilla.org',
  'docs.python.org',
  'docs.oracle.com',
  'learn.microsoft.com',
  'riscv.org',
  'unicode.org',
  'w3.org',
];

export function canonicalizeUrl(raw: string): string {
  try {
    const url = new URL(raw.trim());
    url.hash = '';
    url.hostname = url.hostname.toLowerCase();
    if (url.pathname.endsWith('/') && url.pathname !== '/') {
      url.pathname = url.pathname.slice(0, -1);
    }
    const drop = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid'];
    drop.forEach((key) => url.searchParams.delete(key));
    return url.toString();
  } catch {
    return raw.trim().toLowerCase();
  }
}

export function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
}

export function authorityScore(url: string, title = ''): number {
  const host = hostnameOf(url);
  const haystack = `${host} ${title}`.toLowerCase();
  let score = 20;

  if (ACADEMIC_HOST_HINTS.some((hint) => host.includes(hint) || haystack.includes(hint))) {
    score += 45;
  }
  if (OFFICIAL_DOC_HINTS.some((hint) => host.includes(hint))) {
    score += 35;
  }
  if (host.endsWith('.gov') || host.endsWith('.edu')) {
    score += 15;
  }
  if (/\b(textbook|handbook|grammar|proceedings|journal|lecture notes)\b/i.test(title)) {
    score += 10;
  }
  if (host.includes('wikipedia.org')) {
    score += 8;
  }
  if (/\b(blog|medium\.com|substack|reddit|quora)\b/i.test(haystack)) {
    score -= 15;
  }
  return Math.max(0, Math.min(100, score));
}

export function deduplicateSources(sources: ResearchSource[]): ResearchSource[] {
  const byKey = new Map<string, ResearchSource>();
  for (const source of sources) {
    const key = source.url ? canonicalizeUrl(source.url) : source.title.trim().toLowerCase();
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, { ...source, url: source.url ? canonicalizeUrl(source.url) : source.url });
      continue;
    }
    const mergedPassages = uniqueStrings([...(existing.passages ?? []), ...(source.passages ?? [])]);
    const winner = source.authorityScore > existing.authorityScore ? source : existing;
    byKey.set(key, {
      ...winner,
      snippet: winner.snippet || existing.snippet || source.snippet,
      passages: mergedPassages,
      authorityScore: Math.max(existing.authorityScore, source.authorityScore),
    });
  }
  return [...byKey.values()];
}

export function rankSources(sources: ResearchSource[]): ResearchSource[] {
  return [...sources].sort((a, b) => {
    if (b.authorityScore !== a.authorityScore) return b.authorityScore - a.authorityScore;
    return a.title.localeCompare(b.title);
  });
}

export function formatCitation(source: ResearchSource, index?: number): string {
  const prefix = typeof index === 'number' ? `[${index}] ` : '';
  const authors = source.authors ? `${source.authors}. ` : '';
  const year = source.year ? ` (${source.year})` : '';
  const publisher = source.publisher ? ` ${source.publisher}.` : '';
  return `${prefix}${authors}${source.title}${year}.${publisher} ${source.url}`.replace(/\s+/g, ' ').trim();
}

export function uniqueStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const key = value.trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(key);
  }
  return result;
}

export function extractPassages(text: string, query: string, limit = 3): string[] {
  const sentences = text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 40);
  const terms = query
    .toLowerCase()
    .split(/[^a-z0-9\u0900-\u097f]+/i)
    .filter((term) => term.length > 3);
  const scored = sentences.map((sentence) => {
    const lower = sentence.toLowerCase();
    const score = terms.reduce((sum, term) => sum + (lower.includes(term) ? 1 : 0), 0);
    return { sentence, score };
  });
  return scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.sentence);
}

export function generateSearchQueries(topic: string, extras: string[] = []): string[] {
  const cleaned = topic.trim();
  const queries = [
    `${cleaned} textbook OR lecture notes site:.edu`,
    `${cleaned} introduction tutorial official documentation`,
    `${cleaned} scholarly overview review article`,
    ...extras.filter(Boolean).map((extra) => `${cleaned} ${extra}`),
  ];
  return uniqueStrings(queries).slice(0, 6);
}

export function crossReferenceClaims(
  claims: string[],
  sources: ResearchSource[],
): EvidenceFlag[] {
  const flags: EvidenceFlag[] = [];
  for (const claim of claims) {
    const terms = claim
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((term) => term.length > 4);
    const supporting = sources.filter((source) => {
      const haystack = `${source.title} ${source.snippet ?? ''} ${(source.passages ?? []).join(' ')}`.toLowerCase();
      return terms.some((term) => haystack.includes(term));
    });
    if (supporting.length === 0) {
      flags.push({
        kind: 'insufficient',
        claim,
        detail: 'No retrieved source clearly supports this claim.',
        sourceIds: [],
      });
    } else if (supporting.length === 1 && supporting[0].authorityScore < 40) {
      flags.push({
        kind: 'insufficient',
        claim,
        detail: 'Only a single lower-authority source mentions this claim.',
        sourceIds: [supporting[0].id],
      });
    }
  }
  return flags;
}

export function detectConflictingPassages(sources: ResearchSource[]): EvidenceFlag[] {
  const flags: EvidenceFlag[] = [];
  const negationPairs = [
    ['always', 'never'],
    ['increases', 'decreases'],
    ['supports', 'contradicts'],
  ];
  for (let i = 0; i < sources.length; i += 1) {
    for (let j = i + 1; j < sources.length; j += 1) {
      const left = `${sources[i].snippet ?? ''} ${(sources[i].passages ?? []).join(' ')}`.toLowerCase();
      const right = `${sources[j].snippet ?? ''} ${(sources[j].passages ?? []).join(' ')}`.toLowerCase();
      for (const [a, b] of negationPairs) {
        if ((left.includes(a) && right.includes(b)) || (left.includes(b) && right.includes(a))) {
          flags.push({
            kind: 'conflict',
            claim: `Possible conflict between "${sources[i].title}" and "${sources[j].title}"`,
            detail: `Retrieved passages use opposing language ("${a}" vs "${b}"). Treat the claim as unsettled until you inspect both sources.`,
            sourceIds: [sources[i].id, sources[j].id],
          });
        }
      }
    }
  }
  return flags;
}

export function prioritizeEducationalSources(sources: ResearchSource[]): ResearchSource[] {
  return rankSources(deduplicateSources(sources)).map((source) => ({
    ...source,
    authorityScore: source.authorityScore || authorityScore(source.url, source.title),
  }));
}
