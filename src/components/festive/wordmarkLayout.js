import { hwfFitSize } from "../ui/halftone-wordmark-footer";

/**
 * Where the footer wordmark's letters fall, in px from the footer's top-left.
 * Mirrors the layout in halftone-wordmark-footer.tsx (fit to 102% of the
 * width, centred, baseline pushed down by `crop` of the cap height).
 *
 * Each letter has its left and right edge by advance, its centre, and `ink`:
 * the box its glyph actually covers.
 */
export function measureWordmark({ width, height, wordmark, fontFamily, fontWeight, crop }) {
  const canvas = document.createElement("canvas");
  const m = canvas.getContext("2d");
  if (!m) return null;
  m.font = `${fontWeight} 100px ${fontFamily}`;
  const fit = hwfFitSize(m.measureText(wordmark).width, width * 1.02);
  const font = `${fontWeight} ${fit}px ${fontFamily}`;
  m.font = font;
  const word = m.measureText(wordmark);
  const cap = word.actualBoundingBoxAscent || fit * 0.72;
  const x0 = (width - word.width) / 2;
  const baseline = height + cap * crop;
  const advance = (text) => m.measureText(text).width;

  const letters = [...wordmark].map((char, i) => {
    const left = x0 + advance(wordmark.slice(0, i));
    const right = x0 + advance(wordmark.slice(0, i + 1));
    const glyph = m.measureText(char);
    return {
      char,
      left,
      right,
      center: (left + right) / 2,
      ink: {
        left: left - glyph.actualBoundingBoxLeft,
        right: left + glyph.actualBoundingBoxRight,
        top: baseline - glyph.actualBoundingBoxAscent,
        bottom: baseline + glyph.actualBoundingBoxDescent,
      },
    };
  });
  return {
    font,
    letters,
    // The x-height line the lowercase letters share (taken from "n").
    xTop: baseline - m.measureText("n").actualBoundingBoxAscent,
  };
}
