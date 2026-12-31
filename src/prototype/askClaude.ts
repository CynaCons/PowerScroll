/** Lets Claude draw live when the prototype is opened as an artifact: each line it writes is one shape. */
type Sample = (
  input: { role: 'user' | 'assistant'; content: string }[],
  opts: { onText: (e: { text: string }) => void; signal: AbortSignal; cache: boolean },
) => Promise<{ text: string }>;

export async function loadSample(): Promise<Sample | null> {
  const claude = (window as unknown as { claude?: { use?: (name: string) => Promise<unknown> } }).claude;
  if (!claude?.use) return null;
  try {
    return (await claude.use('sample')) as Sample | null;
  } catch {
    return null;
  }
}

export const RULES = `You are drawing live on a whiteboard while a person watches. Each line you write appears at once as one shape, so draw in the order a person would: a box, the next box, then the arrow between them.

Answer ONLY with JSON objects, one per line. No code fences, no prose, no blank lines.

Shapes:
{"kind":"rect","id":"api","x":0,"y":80,"w":160,"h":64,"label":"API","color":"blue"}
  kind is rect, circle, diamond or triangle. The label is centred inside, about 9 px per character on a line, so make the shape wide enough.
{"kind":"arrow","from":"api","to":"db","label":"reads"}
  arrow or line. from and to are ids drawn earlier. Or give x, y, x2, y2. Optional "dashed":true.
{"kind":"text","x":0,"y":0,"text":"Title","size":22,"bold":true}
{"kind":"ink","points":[[0,0],[12,8],[25,11]],"color":"red","width":3}
  freehand pen, for sketches, circling and underlining. Use 12 to 60 points per stroke for smooth curves.

Colors: ink, blue, green, amber, red, violet, or #rrggbb (outline only).
Space: x from 0 to 1100, y from 0 to 620, origin at the top left. Leave at least 70 px between boxes and never let shapes overlap by accident. For a picture rather than a diagram, combine shapes and ink. Use 8 to 40 lines.
When asked to change an earlier drawing, only write the new shapes; the ids you used before still work.`;

/** Calls `onItem` for each complete line as it streams in. Returns the full text. */
export async function streamItems(
  sample: Sample,
  messages: { role: 'user' | 'assistant'; content: string }[],
  signal: AbortSignal,
  onItem: (item: Record<string, unknown>) => void,
): Promise<string> {
  let read = 0;
  const feed = (text: string, last: boolean) => {
    for (;;) {
      const end = text.indexOf('\n', read);
      if (end < 0 && !last) return;
      const line = text.slice(read, end < 0 ? undefined : end).trim();
      read = end < 0 ? text.length : end + 1;
      if (line.startsWith('{')) {
        try { onItem(JSON.parse(line.replace(/,$/, ''))); } catch { /* not a shape */ }
      }
      if (end < 0) return;
    }
  };
  const { text } = await sample(messages, { signal, cache: false, onText: (e) => feed(e.text, false) });
  feed(text, true);
  return text;
}
