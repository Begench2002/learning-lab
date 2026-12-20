export interface SearchHit {
  title: string;
  url: string;
  author?: string;
  publishedDate?: string;
  text?: string;
  highlights?: string[];
}

export interface SearchQuery {
  query: string;
  numResults?: number;
  includeDomains?: string[];
}

export interface SearchProvider {
  readonly name: string;
  readonly available: boolean;
  search(query: SearchQuery): Promise<SearchHit[]>;
}

export class UnavailableSearchProvider implements SearchProvider {
  readonly name = 'unavailable';
  readonly available = false;

  async search(): Promise<SearchHit[]> {
    return [];
  }
}
