import { useEffect, useMemo, useRef, useState } from "react";

import useInView from "../../hooks/useInView";
import { newYear } from "../../lib/season";
import SantaHatLogo from "../ui/santa-hat-logo";
import { measureWordmark } from "./wordmarkLayout";

/*
 * Christmas on the footer, every screen size: when the visitor reaches the
 * footer, a Santa hat drops onto the "o" of the giant halftone "lennox", and a
 * short "Happy Holidays" fades in once it lands. Hover tips the hat, a click
 * or tap tosses it.
 *
 * The letter keeps its halftone dots: SantaHatLogo is given the "o" only to
 * find where the hat sits (showLogo off), and its box is laid exactly over the
 * letter, measured the same way as the footer sets the wordmark.
 */

const HAT_SRC = "/santa/hat.webp";

// Where the hat sits on the letter. Tune these by eye:
//   HAT_WIDTH  hat width, as a share of the letter's width
//   HAT_X      where the hat's anchor sits across the letter (0 left, 1 right)
//   HAT_Y      how far down from the letter's top the anchor sits, as a share of its height
//   HAT_ROTATE tilt in degrees
const HAT_WIDTH = 1.1;
const HAT_X = 0.52;
const HAT_Y = 0.1;
const HAT_ROTATE = 0;
// The point on the hat image that rests on the letter (middle of the fur brim),
// and the outline of its tail with the pompom, which swings on its own.
const HAT_ANCHOR = [0.45, 0.5];
const HAT_TAIL = [
  [0.765, 0.615],
  [0.96, 0.54],
  [1.03, 0.54],
  [1.03, 1.03],
  [0.69, 1.03],
  [0.69, 0.77],
  [0.765, 0.72],
];

// The letter takes LOGO_SIZE of the box's height and sits on its bottom edge;
// the room above it is where the hat falls through.
const LOGO_SIZE = 0.4;
// The box is this many times the letter's width (the component wants room either side).
const BOX_WIDTH = 2;
// The letter is drawn once at this size for the component to measure; it is
// scaled to fit, so resizing never restarts the drop.
const GLYPH_PX = 400;

const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** The letter as a solid image, cropped to its ink, for the component to find its top edge. */
function glyphImage(char, fontFamily, fontWeight) {
  const m = document.createElement("canvas").getContext("2d");
  if (!m) return null;
  const font = `${fontWeight} ${GLYPH_PX}px ${fontFamily}`;
  m.font = font;
  const box = m.measureText(char);
  const width = Math.ceil(box.actualBoundingBoxLeft + box.actualBoundingBoxRight);
  const height = Math.ceil(box.actualBoundingBoxAscent + box.actualBoundingBoxDescent);
  if (!width || !height) return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  if (!g) return null;
  g.font = font;
  g.fillStyle = "#fff";
  g.textBaseline = "alphabetic";
  g.fillText(char, box.actualBoundingBoxLeft, box.actualBoundingBoxAscent);
  return canvas.toDataURL("image/png");
}

const FooterHat = ({ wordmark, fontFamily, fontWeight, crop = 0.2, letter = "o" }) => {
  const root = useRef(null);
  const [layout, setLayout] = useState(null);
  const [glyph, setGlyph] = useState(null);
  const [landed, setLanded] = useState(false);
  const reduceMotion = useMemo(prefersReducedMotion, []);
  const index = wordmark.indexOf(letter);

  // The hat drops once the letter is well into view, and stays after that.
  const { elementRef, isInView } = useInView({ threshold: 0.4 });
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    if (isInView) setArrived(true);
  }, [isInView]);

  // Measure the footer and its wordmark (again on resize and once fonts load).
  useEffect(() => {
    const overlay = root.current;
    const footer = overlay?.parentElement?.querySelector(".hwf-root");
    if (!overlay || !footer || index < 0) return undefined;
    let cancelled = false;
    const measure = () => {
      if (cancelled) return;
      const rect = footer.getBoundingClientRect();
      const top = footer.querySelector(".hwf-top");
      const topBottom = top ? top.getBoundingClientRect().bottom - rect.top : rect.height * 0.3;
      const word = measureWordmark({ width: rect.width, height: rect.height, wordmark, fontFamily, fontWeight, crop });
      if (word) setLayout({ height: rect.height, topBottom, xTop: word.xTop, ink: word.letters[index].ink });
    };
    measure();
    document.fonts?.load(`${fontWeight} 100px ${fontFamily}`).then(() => {
      if (cancelled) return;
      setGlyph(glyphImage(letter, fontFamily, fontWeight));
      measure();
    }, () => {});
    const observer = new ResizeObserver(measure);
    observer.observe(footer);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [wordmark, fontFamily, fontWeight, crop, index, letter]);

  // With reduced motion the hat is simply there, so the message is too.
  const showMessage = landed || (reduceMotion && arrived);

  let box = null;
  if (layout) {
    const w = layout.ink.right - layout.ink.left;
    const h = layout.ink.bottom - layout.ink.top;
    const width = w * BOX_WIDTH;
    const height = h / LOGO_SIZE;
    box = { left: layout.ink.left - (width - w) / 2, top: layout.ink.bottom - height, width, height };
  }

  return (
    <div ref={root} className="footer-hat pointer-events-none absolute inset-0 z-[2] overflow-hidden">
      {box && (
        <div ref={elementRef} className="absolute" style={box}>
          {arrived && glyph && (
            <SantaHatLogo
              src={glyph}
              hat={HAT_SRC}
              alt={`A Santa hat on the "${letter}" of ${wordmark}`}
              actionLabel="Toss the Santa hat"
              showLogo={false}
              logoSize={LOGO_SIZE}
              logoBase={1}
              hatWidth={HAT_WIDTH}
              hatX={HAT_X}
              hatY={HAT_Y}
              hatRotate={HAT_ROTATE}
              hatAnchor={HAT_ANCHOR}
              hatTail={HAT_TAIL}
              delay={0.15}
              snow={0}
              ground={false}
              glint={false}
              onLand={() => setLanded(true)}
            />
          )}
        </div>
      )}
      {layout && (
        <div
          className={`footer-hat-message${showMessage ? " is-shown" : ""}`}
          style={{ bottom: layout.height - layout.xTop + 14 }}
          aria-hidden={!showMessage}
        >
          <p className="footer-hat-title">Happy Holidays</p>
          <p className="footer-hat-text">Thanks for stopping by. See you in {newYear()}.</p>
        </div>
      )}
    </div>
  );
};

export default FooterHat;
