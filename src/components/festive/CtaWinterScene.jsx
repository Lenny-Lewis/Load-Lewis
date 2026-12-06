/**
 * A Christmas-card scene for the hero's call-to-action button: snow falling
 * over a line of white pines and a reindeer standing on a snowy ground line.
 * Everything sits in the bottom band of the button so the label stays clear.
 * Styled under "Festive hero button" in index.css. Purely decorative.
 */
const Pine = ({ d, star }) => (
  <g>
    <path d={d} />
    {star && (
      <path
        className="cta-scene__star"
        d={`M${star[0]} ${star[1] - 2.6}l.75 1.85 1.85.75-1.85.75-.75 1.85-.75-1.85-1.85-.75 1.85-.75Z`}
      />
    )}
  </g>
);

// A standing reindeer facing left, drawn in a ~37 × 33 box (antler tips at
// y ≈ -2, hooves at y = 31). One silhouette for head, neck, body and four legs
// with hocks and hooves; branched antlers, an ear, a dark eye, a few fine
// contour lines for shoulder and haunch, and a collar with a gold bell.
const Reindeer = () => (
  <g transform="translate(50 26)">
    {/* Far antler, slightly fainter so the pair reads in depth. */}
    <path
      className="cta-scene__antler cta-scene__antler--far"
      d="M8.4 7.2C7.6 5 6.4 3.4 4.6 2.4 3.6 1.8 3 .6 3-.8M6.6 4C7 2.8 7 1.6 6.6.4M5 2.7C4.4 1.6 4.4.4 4.8-.8M4.1 2C2.8 2 1.8 1.4 1.2.4"
    />
    <path
      className="cta-scene__antler"
      d="M9.4 7.2c.4-2.4 1.2-4.2 3.2-5.6 1-.8 1.4-2.2 1.2-3.6M10.2 4.6C9.4 3.6 9 2.4 9.2.8M11.4 2.6c-.4-1.2-.2-2.4.4-3.6M12.9 1.1c1.3-.2 2.3-.9 2.9-1.9M9.6 6.4c-1-.4-1.8-1.2-2-2.2"
    />
    <path
      d="M1 10.2c.2 1.2 2 1.4 3.6 1l1.9-.2c1.1.2 1.9 1.5 2.5 3l1.5 3.5c.5 1.5 1 2.3 2.1 2.9l-.2 1.6-.2 3.5.4.7-.2 3.8-.8 1h2l.3-1 .1-3.8.4-.8.6-3.4.4.4.2 4 .6 4.2-.6.8h2v-1l-.4-4.2.2-3.6c2.6 1 7.6 1 10.2 0l.2 1.1 1.2 2.5-.4 1.2-.4 3-.6.8h2l.2-.8.5-2.8.5-1.4-.2-2 .6.4 1.2 2.2-.2 1-.2 2.6-.5.8h2l.1-.8.4-2.6.4-1.6c.2-2 0-4-.2-5.5 1-1 1.4-2.9.8-3.9l1.4-1c.2-.8-.8-.8-1.6-.2l-.6.4c-4.4-.6-14.4-.2-19.6-1.2-2.2-.4-3.6-2.8-4.2-5.2l-.2-.8L9.2 7.4C7.4 6.8 5.8 7.6 4.8 8.4 3.4 9 1.6 9.3 1 10.2Z"
    />
    <path d="M10 8.4c1-1.6 2.6-2.4 3.6-2.2-.4 1.2-1.8 2.4-3.2 2.6Z" />
    <circle className="cta-scene__eye" cx="6.6" cy="9.1" r=".55" />
    <path
      className="cta-scene__contour"
      d="M15.2 15.6c-1 1.6-1.4 3.6-1 5.6M28 18.4c1.6 1.4 2.4 3.4 2.4 5.6M3.2 10.4c.8.2 1.6.1 2.2-.2"
    />
    <path className="cta-scene__collar" d="M9.9 13.4c1.3.7 2.8.9 4.3.4" />
    <circle className="cta-scene__bell" cx="12.1" cy="15.1" r=".95" />
  </g>
);

const HILLS = "M0 50c50-6 90 2 140-2 60-5 110 3 180-2v18H0Z";
const GROUND = "M0 56c40-4 80 1 120-1 50-3 90 2 140-1 30-2 50 1 60 0v10H0Z";

const LeftGroup = () => (
  <>
    <Pine d="M18 28l-7 12h14ZM18 34 9 48h18ZM18 41 7 56h22ZM16.5 55h3v4h-3Z" star={[18, 27]} />
    <Pine d="M40 38l-5 8h10ZM40 43l-7 9h14ZM40 48l-9 9h18Z" />
    <Reindeer />
  </>
);

const RightGroup = () => (
  <>
    <Pine d="M284 42l-4 6h8ZM284 45l-6 7h12ZM284 49l-8 8h16Z" />
    <Pine d="M304 32l-6 10h12ZM304 37l-8 12h16ZM304 43l-10 13h20ZM302.5 55h3v4h-3Z" star={[304, 31]} />
  </>
);

/**
 * variant:
 * - default: the whole scene as one picture (the hero button).
 * - "wide": the same, lower and fainter, for labels that run nearly edge to
 *   edge (the pricing cards).
 * - "split": for short, very wide buttons (the contact form). The pines and
 *   reindeer pin to the left edge, the other pines to the right, and the snowy
 *   ground stretches between, so the centred label stays clear at any width.
 */
const CtaWinterScene = ({ variant }) => (
  <span className={variant ? `cta-scene cta-scene--${variant}` : "cta-scene"} aria-hidden="true">
    <span className="cta-scene__snow" />
    {variant === "split" ? (
      <>
        <svg className="cta-scene__ground" viewBox="0 46 320 18" preserveAspectRatio="none">
          <path className="cta-scene__hills" d={HILLS} />
          <path className="cta-scene__fill" d={GROUND} />
        </svg>
        <svg className="cta-scene__side cta-scene__side--left" viewBox="0 23 90 37">
          <g className="cta-scene__fill">
            <LeftGroup />
          </g>
        </svg>
        <svg className="cta-scene__side cta-scene__side--right" viewBox="270 27 50 33">
          <g className="cta-scene__fill">
            <RightGroup />
          </g>
        </svg>
      </>
    ) : (
      <svg className="cta-scene__art" viewBox="0 0 320 64" preserveAspectRatio="xMidYMax meet">
        <path className="cta-scene__hills" d={HILLS} />
        <g className="cta-scene__fill">
          <LeftGroup />
          <RightGroup />
          <path d={GROUND} />
        </g>
      </svg>
    )}
  </span>
);

export default CtaWinterScene;
