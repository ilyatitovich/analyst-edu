import type { Components } from 'react-markdown';
import type { ReactNode } from 'react';
import bash from 'highlight.js/lib/languages/bash';
import python from 'highlight.js/lib/languages/python';
import sql from 'highlight.js/lib/languages/sql';
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import 'highlight.js/styles/github-dark.css';
import 'katex/dist/katex.min.css';

const highlightLanguages = { bash, python, sql };

export function flattenText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(flattenText).join('');
  }
  if (node && typeof node === 'object' && 'props' in node) {
    return flattenText(
      (node as { props: { children?: ReactNode } }).props.children,
    );
  }
  return '';
}

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-');
}

const components: Components = {
  a({ href, children }) {
    const external = href?.startsWith('http');
    return (
      <a
        href={href}
        className="font-medium text-teal-700 underline-offset-2 hover:underline"
        {...(external
          ? { target: '_blank', rel: 'noreferrer noopener' }
          : {})}
      >
        {children}
      </a>
    );
  },
  h2({ children }) {
    const id = slugifyHeading(flattenText(children));
    return (
      <h2 id={id || undefined} className="scroll-mt-24">
        {children}
      </h2>
    );
  },
  h3({ children }) {
    const id = slugifyHeading(flattenText(children));
    return (
      <h3 id={id || undefined} className="scroll-mt-24">
        {children}
      </h3>
    );
  },
  pre({ children }) {
    return (
      <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-[0.8125rem] leading-relaxed text-slate-100">
        {children}
      </pre>
    );
  },
  code({ className, children }) {
    const isBlock = Boolean(className?.includes('language-'));
    if (isBlock) {
      return <code className={className}>{children}</code>;
    }
    return (
      <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[0.9em] text-slate-800">
        {children}
      </code>
    );
  },
  table({ children }) {
    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          {children}
        </table>
      </div>
    );
  },
  th({ children }) {
    return (
      <th className="border-b border-slate-300 bg-slate-50 px-3 py-2 font-semibold text-slate-800">
        {children}
      </th>
    );
  },
  td({ children }) {
    return (
      <td className="border-b border-slate-200 px-3 py-2 align-top text-slate-700">
        {children}
      </td>
    );
  },
};

/**
 * remark-math (via micromark) only tokenizes `$...$` / `$$...$$`.
 * CommonMark treats `\(` / `\,` as escapes, so TeX `\(...\)` never becomes math.
 * Normalize LaTeX-style delimiters before parsing. Keep `$` math on so `$E[X]$` works;
 * bare currency like `$10` usually stays text (no valid close). Prefer `\$` or "USD" for money.
 */
export function normalizeMathDelimiters(markdown: string): string {
  return markdown
    .replace(/\\\[([\s\S]*?)\\\]/g, (_match, tex: string) => `$$\n${tex.trim()}\n$$`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_match, tex: string) => `$${tex}$`);
}

export function Markdown({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  return (
    <div className={['prose-lite', className].filter(Boolean).join(' ')}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[
          rehypeKatex,
          [rehypeHighlight, { languages: highlightLanguages }],
        ]}
        components={components}
      >
        {normalizeMathDelimiters(children)}
      </ReactMarkdown>
    </div>
  );
}
