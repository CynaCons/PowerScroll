import type { WorkspaceData } from '../types/data';

/** The notebook's data tag. The id predates the rename and every existing file carries it. */
export const DATA_SCRIPT_PATTERN = /<script id="powernote-data"[^>]*>[\s\S]*?<\/script>/;

/**
 * The data tag for a notebook file (REQ-FILE-027).
 *
 * `<` is written as `<`, which JSON reads back as the same character, so a
 * note that mentions `</script>` cannot close the tag early and cut the
 * notebook in half.
 */
export function dataScript(workspace: WorkspaceData): string {
  const json = JSON.stringify(workspace, null, 2).replace(/</g, '\\u003c');
  return `<script id="powernote-data" type="application/json">\n${json}\n</script>`;
}

/**
 * Put the data tag into a page: replace the one it has, else add one before
 * `</head>`, else put it first.
 *
 * The replacement is a function on purpose. A replacement STRING gives `$` a
 * meaning: `$$` (display math) would be written as `$`, and `$'` would paste
 * the rest of the page into the notebook.
 */
export function embedDataScript(html: string, script: string): string {
  if (DATA_SCRIPT_PATTERN.test(html)) return html.replace(DATA_SCRIPT_PATTERN, () => script);
  if (html.includes('</head>')) return html.replace('</head>', () => `${script}\n</head>`);
  return script + html;
}
