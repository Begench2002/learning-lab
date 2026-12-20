import type { AiCompletionRequest, AiProvider } from './ai.js';

export class OpenAiProvider implements AiProvider {
  readonly name = 'openai';
  readonly available = true;

  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async complete(request: AiCompletionRequest): Promise<string> {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        temperature: request.temperature ?? 0.3,
        response_format: request.json ? { type: 'json_object' } : undefined,
        messages: request.messages,
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`OpenAI request failed (${response.status}): ${detail.slice(0, 400)}`);
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = payload.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('OpenAI returned an empty completion');
    }
    return content;
  }
}
