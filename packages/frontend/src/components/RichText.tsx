import katex from 'katex';

function renderMath(latex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(latex, { throwOnError: false, displayMode });
  } catch {
    return latex;
  }
}

export function RichText({ text }: { text: string }) {
  const html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, latex: string) => renderMath(latex, true))
    .replace(/\$([^$]+?)\$/g, (_, latex: string) => renderMath(latex, false));

  return <span className="rich-text" dangerouslySetInnerHTML={{ __html: html }} />;
}

export function MathBlock({ latex }: { latex: string }) {
  return (
    <div
      className="my-4 overflow-x-auto rounded-2xl border px-4 py-3"
      style={{ borderColor: 'var(--line)', background: 'var(--bg-elevated)' }}
      dangerouslySetInnerHTML={{ __html: renderMath(latex, true) }}
    />
  );
}
