export interface AiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AiCompletionRequest {
  messages: AiMessage[];
  temperature?: number;
  json?: boolean;
}

export interface AiProvider {
  readonly name: string;
  readonly available: boolean;
  complete(request: AiCompletionRequest): Promise<string>;
}

export class UnavailableAiProvider implements AiProvider {
  readonly name = 'unavailable';
  readonly available = false;

  async complete(): Promise<string> {
    throw new Error('AI provider is not configured');
  }
}
