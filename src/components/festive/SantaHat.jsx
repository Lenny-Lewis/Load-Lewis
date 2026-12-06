/** A small Santa hat, sized in em so it scales with the text it sits on. */
const SantaHat = () => (
  <svg className="festive-hat" viewBox="0 0 40 34" aria-hidden="true">
    <path d="M5 26C7 14 15 4 26 3c6-.5 10 3 11 9-3-3-7-4-10-1-3 4-2 10 0 15Z" fill="#c8102e" />
    <path d="M26 3c6-.5 10 3 11 9-2-2-5-3-8-2 1-3 0-5-3-7Z" fill="#9b0c22" />
    <rect x="2" y="24" width="28" height="8" rx="4" fill="#f8fbff" />
    <circle cx="37" cy="13" r="3.6" fill="#f8fbff" />
  </svg>
);

export default SantaHat;
