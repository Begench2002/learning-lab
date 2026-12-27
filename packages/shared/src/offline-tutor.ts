import type { TutorRequest, TutorResponse } from './types.js';

function latexToPlain(latex: string): string {
  return latex
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\,/g, ' ')
    .replace(/\\ /g, ' ')
    .replace(/\\cdot/g, '·')
    .replace(/\\sum_\{([^}]+)\}\^\{([^}]+)\}/g, 'sum from $1 to $2')
    .replace(/\^\{([^}]+)\}/g, '^$1')
    .replace(/_\{([^}]+)\}/g, (_, sub: string) => (/^\d+$/.test(sub) ? ` base ${sub}` : ` ${sub}`))
    .replace(/_(\d+)/g, ' base $1')
    .replace(/\^(\d+)/g, '^$1')
    .replace(/\\[a-zA-Z]+/g, '')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function readable(text: string): string {
  const withoutDelimiters = text
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, latex: string) => latexToPlain(latex))
    .replace(/\$([^$]+?)\$/g, (_, latex: string) => latexToPlain(latex));
  return latexToPlain(withoutDelimiters);
}

function sentences(text: string): string[] {
  return readable(text)
    .split(/(?<=[.!?])\s+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 30);
}

const TERM_ALIASES: Record<string, string[]> = {
  hexadecimal: ['hex', 'hexadecimal'],
  binary: ['binary', 'bits', 'bit'],
  decimal: ['decimal'],
};

function scoreSentence(sentence: string, query: string): number {
  const terms = query
    .toLowerCase()
    .split(/[^a-z0-9\u0900-\u097f]+/i)
    .filter(
      (term) =>
        term.length > 2 &&
        !['why', 'the', 'and', 'for', 'used', 'instead', 'what', 'how'].includes(term),
    );
  const lower = sentence.toLowerCase();
  return terms.reduce((sum, term) => {
    const aliases = TERM_ALIASES[term] ?? [term];
    return sum + (aliases.some((alias) => lower.includes(alias)) ? 1 : 0);
  }, 0);
}

export function offlineTutorReply(request: TutorRequest): TutorResponse {
  const query = [request.message, request.selectedText, request.action].filter(Boolean).join(' ');
  const ranked = sentences(request.lessonText)
    .map((sentence) => ({ sentence, score: scoreSentence(sentence, query) }))
    .sort((a, b) => b.score - a.score);
  const best = ranked.filter((item) => item.score > 0).slice(0, 2);
  const excerpts = best.map((item) => item.sentence);

  const sourceLines = request.sources.slice(0, 3).map((source, index) => {
    return `[${index + 1}] ${source.title}`;
  });

  let lead = `From “${request.lessonTitle}”`;
  if (request.action === 'hint') {
    lead = `Look for this clue in the lesson.`;
  } else if (request.action === 'explain' && request.selectedText) {
    lead = `For “${request.selectedText.slice(0, 180)}”, compare this passage from the lesson.`;
  } else if (request.action === 'check') {
    lead = `Compare your answer with the lesson. Which part of your reasoning matches?`;
  }

  const reply = [
    lead,
    '',
    excerpts.length
      ? excerpts.join(' ')
      : 'I cannot answer that from this lesson. Ask about a term, equation, or exercise that appears on the page.',
    request.learnerActivity ? `\nYour last activity · ${request.learnerActivity}` : '',
    sourceLines.length ? `\nCourse references\n${sourceLines.join('\n')}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return {
    mode: 'offline',
    reply,
    citations: request.sources
      .slice(0, 3)
      .map((source) => ({ sourceId: source.id, label: source.title })),
  };
}
