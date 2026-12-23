import { useNavigate } from "react-router-dom";
import HalftoneWordmarkFooter from "@/components/ui/halftone-wordmark-footer";
import SignatureDraw from "@/components/ui/SignatureDraw";
import { certificates, socialImgs } from "../constants";
import { track } from "../lib/analytics";
import { lazy, Suspense } from "react";
import { useMediaQuery } from "react-responsive";
import { isFestive } from "../lib/season";

// In season (desktop), the original robot stands on the wordmark's "e"
// (see festive/FooterFestive). Its own chunk.
const FooterFestive = isFestive() ? lazy(() => import("./festive/FooterFestive")) : null;
// In season (every screen), a Santa hat drops onto the wordmark's "o" when the
// footer comes into view (see festive/FooterHat). Its own chunk.
const FooterHat = isFestive() ? lazy(() => import("./festive/FooterHat")) : null;

// The dots warm to purple when pushed by the pointer; in season, Christmas red.
const FOOTER_PALETTE = {
  background: "#000000",
  ink: "#e9e4da",
  warm: isFestive() ? "#d42a35" : "#8b5cf6",
};

// The wordmark's type, shared with FooterFestive so it can find the letters.
const WORDMARK = "lennox";
const WORDMARK_FONT = '"Archivo", "Helvetica Neue", Arial, sans-serif';
const WORDMARK_WEIGHT = 800;

// A small overlapping stack of certificates; each card opens its own certificate.
const CertificateStack = () => (
  <div className="footer-certs-stack">
    {certificates.map(({ title, preview, href }, index) => (
      <a
        key={title}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        title={title}
        aria-label={`${title} (opens in a new tab)`}
        style={{ "--i": index }}
      >
        <img src={preview} alt="" width={72} height={51} loading="lazy" decoding="async" />
      </a>
    ))}
  </div>
);

/**
 * The site's halftone footer, shared by every page that has a footer so they
 * all stay identical.
 *
 * The underlying component renders plain <a> tags. Clicks are intercepted here
 * so internal links ("/…") use the router (no full page reload, so the hero's
 * Spline scene and app state survive) and external links open in a new tab.
 */
const columns = [
  {
    title: "Navigate",
    links: [
      { label: "Home", href: "/" },
      { label: "Work", href: "/work" },
      { label: "Services", href: "/#services" },
      { label: "Pricing", href: "/#pricing" },
      { label: "Experience", href: "/#experience" },
      { label: "Skills", href: "/#skills" },
      { label: "Contact", href: "/#contact" },
    ],
  },
  {
    title: "Social",
    content: (
      <div className="socials">
        {socialImgs.map(({ name, url, imgPath }) => (
          <a key={name} href={url} target="_blank" rel="noopener noreferrer" className={`icon ${name}-icon`}>
            <img src={imgPath} alt={name} />
          </a>
        ))}
      </div>
    ),
  },
  {
    title: "Contact",
    className: "footer-contact",
    links: [
      { label: "dev@lennoxlewis.co.ke", href: "mailto:dev@lennoxlewis.co.ke" },
      { label: "Start a project", href: "/#contact" },
    ],
  },
  {
    title: "Certificates",
    className: "footer-certs",
    content: <CertificateStack />,
  },
];

const SignOff = () => (
  <div className="mt-3">
    <p>© {new Date().getFullYear()} Lennox Lewis. All rights reserved.</p>
    <SignatureDraw className="mt-2 h-14 w-28" />
  </div>
);

const SiteHalftoneFooter = () => {
  const isDesktop = useMediaQuery({ query: "(min-width: 769px)" });
  const navigate = useNavigate();

  const onClickCapture = (event) => {
    const anchor = event.target.closest?.("a[href]");
    if (!anchor || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const href = anchor.getAttribute("href");
    if (!href) return;

    if (href.startsWith("mailto:")) track("email_click", { email_source: "site_footer" });

    // Certificate PDFs are files, not routes: the browser opens them in a new tab.
    if (href.startsWith("/") && anchor.target !== "_blank") {
      event.preventDefault();
      navigate(href);
    } else if (/^https?:\/\//.test(href)) {
      event.preventDefault();
      window.open(href, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="relative w-full" onClickCapture={onClickCapture}>
      <HalftoneWordmarkFooter
        wordmark={WORDMARK}
        label="Lennox Lewis"
        meta="Nairobi, Kenya"
        brandExtra={<SignOff />}
        columns={columns}
        rulePosition="top"
        palette={FOOTER_PALETTE}
        fontFamily={WORDMARK_FONT}
        fontWeight={WORDMARK_WEIGHT}
        height="clamp(540px, 52vw, 640px)"
      />
      {FooterHat && (
        <Suspense fallback={null}>
          <FooterHat wordmark={WORDMARK} fontFamily={WORDMARK_FONT} fontWeight={WORDMARK_WEIGHT} />
        </Suspense>
      )}
      {FooterFestive && isDesktop && (
        <Suspense fallback={null}>
          <FooterFestive wordmark={WORDMARK} fontFamily={WORDMARK_FONT} fontWeight={WORDMARK_WEIGHT} />
        </Suspense>
      )}
    </div>
  );
};

export default SiteHalftoneFooter;
