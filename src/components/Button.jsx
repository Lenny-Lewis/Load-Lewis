import { isFestive } from "../lib/season";
import CtaWinterScene from "./festive/CtaWinterScene";

/**
 * A reusable CTA button component.
 * When clicked, it scrolls smoothly to the section with ID "counter",
 * with a small offset from the top for better visual placement.
 */

const Button = ({ text, className, id }) => {
  return (
    <a
      href={id ? `#${id}` : "#"}
      onClick={(e) => {
        e.preventDefault(); // Stop the link from jumping instantly

        if (!id) return;

        const target = document.getElementById(id); // Find the section with the requested ID

        // Only scroll if we found the section and an ID is passed in.
        if (target) {
          const offset = window.innerHeight * 0.15; // Leave a bit of space at the top

          // Calculate how far down the page we need to scroll
          const top =
            target.getBoundingClientRect().top + window.pageYOffset - offset;

          // Scroll smoothly to that position
          window.scrollTo({ top, behavior: "smooth" });
        }
      }}
      className={`${className ?? ""} cta-wrapper`} // Add base + extra class names
    >
      <div className="cta-button group">
        <div className="bg-circle" />
        {isFestive() && <CtaWinterScene />}
        <p className="text">{text}</p>
        <div className="arrow-wrapper">
          <img src="/images/ui/arrow-down.svg" alt="arrow" />
        </div>
      </div>
    </a>
  );
};

export default Button;
