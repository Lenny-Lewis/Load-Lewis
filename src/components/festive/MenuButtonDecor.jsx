/**
 * A seasonal accent for the navigation's Menu button: one small gold sparkle
 * on its corner. The hairline edge and sheen come from CSS (see "Festive
 * buttons" in index.css). Purely decorative: no pointer events, hidden from
 * screen readers.
 */
const Sparkle = () => (
  <svg className="festive-star" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M10 0 11.6 8.4 20 10 11.6 11.6 10 20 8.4 11.6 0 10 8.4 8.4Z" fill="#f3d98b" />
  </svg>
);

const MenuButtonDecor = () => (
  <span className="festive-menu-decor" aria-hidden="true">
    <Sparkle />
  </span>
);

export default MenuButtonDecor;
