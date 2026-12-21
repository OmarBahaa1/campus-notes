import * as fontkit from "fontkit";

/*
 * Satori (behind next/og ImageResponse) joins Arabic letters but measures
 * words with their unjoined widths and lays words out left to right, which
 * breaks spacing, wrapping and word order. So for the OG image we shape
 * Arabic with fontkit and hand Satori ready-made SVG paths instead of text.
 */

export type ShapedLine = { d: string; width: number; height: number };

type Font = fontkit.Font;

export function loadFont(data: Buffer): Font {
  const f = fontkit.create(data);
  if ("fonts" in f) throw new Error("Expected a single font, got a collection");
  return f as Font;
}

function advance(font: Font, text: string, size: number) {
  const run = font.layout(text);
  return (run.advanceWidth * size) / font.unitsPerEm;
}

/** Shape `text`, wrap it to `maxWidth` (px), return one SVG path per line. */
export function shapeLines(
  font: Font,
  text: string,
  size: number,
  maxWidth: number,
  lineHeight = 1.5,
): ShapedLine[] {
  const s = size / font.unitsPerEm;
  const words = text.trim().split(/\s+/);

  // Greedy wrap using real shaped widths.
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && advance(font, candidate, size) > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);

  const height = size * lineHeight;
  // Center the font's ascent/descent box inside the line box.
  const contentHeight = (font.ascent - font.descent) * s;
  const baseline = (height - contentHeight) / 2 + font.ascent * s;

  return lines.map((line) => {
    // fontkit returns RTL runs in visual (left-to-right) glyph order.
    const run = font.layout(line);
    let x = 0;
    let d = "";
    run.glyphs.forEach((glyph, i) => {
      const pos = run.positions[i];
      const path = glyph.path
        .scale(s, -s)
        .translate(x + pos.xOffset * s, baseline - pos.yOffset * s);
      d += path.toSVG();
      x += pos.xAdvance * s;
    });
    return { d, width: Math.ceil(x), height: Math.ceil(height) };
  });
}
