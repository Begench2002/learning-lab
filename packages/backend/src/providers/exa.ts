import type { SearchHit, SearchProvider, SearchQuery } from './search.js';

export class ExaSearchProvider implements SearchProvider {
  readonly name = 'exa';
  readonly available = true;

  constructor(
    private readonly apiKey: string,
    private readonly endpoint: string,
  ) {}

  async search(query: SearchQuery): Promise<SearchHit[]> {
    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        'x-api-key': this.apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: query.query,
        type: 'auto',
        numResults: query.numResults ?? 6,
        includeDomains: query.includeDomains,
        contents: {
          highlights: true,
          text: { maxCharacters: 2500 },
        },
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Exa search failed (${response.status}): ${detail.slice(0, 400)}`);
    }

    const payload = (await response.json()) as {
      results?: Array<{
        title?: string;
        url?: string;
        author?: string;
        publishedDate?: string;
        text?: string;
        highlights?: string[];
      }>;
    };

    return (payload.results ?? [])
      .filter((result) => result.url && result.title)
      .map((result) => ({
        title: result.title as string,
        url: result.url as string,
        author: result.author,
        publishedDate: result.publishedDate,
        text: result.text,
        highlights: result.highlights,
      }));
  }
}
