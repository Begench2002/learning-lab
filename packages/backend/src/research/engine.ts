import {
  authorityScore,
  createId,
  crossReferenceClaims,
  detectConflictingPassages,
  extractPassages,
  generateSearchQueries,
  prioritizeEducationalSources,
  type EvidenceFlag,
  type LearnRequest,
  type ResearchSource,
} from '@learning-lab/shared';
import type { SearchProvider } from '../providers/search.js';

export interface ResearchResult {
  queries: string[];
  sources: ResearchSource[];
  evidenceFlags: EvidenceFlag[];
  notes: string[];
}

export class ResearchEngine {
  constructor(private readonly search: SearchProvider) {}

  async research(request: LearnRequest): Promise<ResearchResult> {
    const extras = [
      request.personalization?.courseName,
      request.personalization?.university,
      request.personalization?.learningObjectives,
    ].filter((value): value is string => Boolean(value));

    const queries = generateSearchQueries(request.topic, extras);
    const notes: string[] = [];
    const collected: ResearchSource[] = [];

    for (const link of request.links ?? []) {
      collected.push({
        id: createId('src'),
        title: link,
        url: link,
        authorityScore: authorityScore(link, link),
        kind: 'link',
        snippet: 'Learner-supplied link.',
      });
    }

    for (const document of request.documents ?? []) {
      collected.push({
        id: createId('src'),
        title: document.name,
        url: `local://upload/${encodeURIComponent(document.name)}`,
        snippet: document.textExcerpt?.slice(0, 400) || 'Uploaded learner document.',
        passages: document.textExcerpt ? [document.textExcerpt.slice(0, 600)] : [],
        authorityScore: 50,
        kind: 'uploaded',
      });
    }

    if (!this.search.available) {
      notes.push('Live web research is unavailable because EXA_API_KEY is not configured.');
      const sources = prioritizeEducationalSources(collected);
      return {
        queries,
        sources,
        evidenceFlags: sources.length
          ? []
          : [
              {
                kind: 'insufficient',
                claim: request.topic,
                detail: 'No live research sources were retrieved.',
                sourceIds: [],
              },
            ],
        notes,
      };
    }

    for (const query of queries.slice(0, 4)) {
      try {
        const hits = await this.search.search({ query, numResults: 5 });
        for (const hit of hits) {
          const text = [hit.text, ...(hit.highlights ?? [])].filter(Boolean).join(' ');
          collected.push({
            id: createId('src'),
            title: hit.title,
            url: hit.url,
            authors: hit.author,
            year: hit.publishedDate?.slice(0, 4),
            snippet: hit.highlights?.[0] || hit.text?.slice(0, 280),
            passages: extractPassages(text, request.topic, 3),
            authorityScore: authorityScore(hit.url, hit.title),
            kind: 'research',
          });
        }
      } catch (error) {
        notes.push(`Search query failed: ${query} (${error instanceof Error ? error.message : 'unknown error'})`);
      }
    }

    const sources = prioritizeEducationalSources(collected).slice(0, 12);
    const claims = [
      request.topic,
      request.personalization?.learningObjectives || '',
    ].filter(Boolean);
    const evidenceFlags = [
      ...crossReferenceClaims(claims, sources),
      ...detectConflictingPassages(sources),
    ];

    if (sources.filter((source) => source.kind === 'research').length < 2) {
      evidenceFlags.push({
        kind: 'insufficient',
        claim: request.topic,
        detail: 'Fewer than two independent research sources were retrieved. Treat generated explanations as provisional.',
        sourceIds: sources.map((source) => source.id),
      });
    }

    if (sources.length === 0) {
      notes.push('No sources were retrieved. The curriculum must not invent citations.');
    }

    return { queries, sources, evidenceFlags, notes };
  }
}
