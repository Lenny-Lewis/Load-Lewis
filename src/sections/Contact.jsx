import { Component, lazy, Suspense, useEffect, useRef, useState } from "react";
import emailjs from "@emailjs/browser";
import { track } from "../lib/analytics";
import { useLocation } from "react-router-dom";
import { useReducedMotion } from "framer-motion";

import TitleHeader from "../components/TitleHeader";
import { isFestive } from "../lib/season";
import CtaWinterScene from "../components/festive/CtaWinterScene";
import useInView from "../hooks/useInView";

// The globe (three.js + textures) loads in its own chunk, only once the visitor nears it.
const Globe3D = lazy(() => import("@/components/ui/3d-globe"));
const GLOBE_CLASS = "contact-globe-fade h-[350px] sm:h-[460px] md:h-[520px] lg:h-full lg:min-h-[520px]";

const BUDGET_OPTIONS = [
  "Under $250",
  "$250 – $1,000",
  "$1,000 – $2,500",
  "$2,500 – $5,000",
  "$5,000+",
  "Not sure yet",
];

// Kept outside the component so the globe's settings stay stable between renders.
const HOME_BASE = { lat: -1.2921, lng: 36.8219, label: "Nairobi" };

// A spread across every inhabited continent, standing in for worldwide reach.
const ROUTE_DESTINATIONS = [
  { lat: 40.7128, lng: -74.006, label: "New York" },
  { lat: 34.0522, lng: -118.2437, label: "Los Angeles" },
  { lat: 43.6532, lng: -79.3832, label: "Toronto" },
  { lat: 19.4326, lng: -99.1332, label: "Mexico City" },
  { lat: 4.711, lng: -74.0721, label: "Bogotá" },
  { lat: -23.5505, lng: -46.6333, label: "São Paulo" },
  { lat: -34.6037, lng: -58.3816, label: "Buenos Aires" },
  { lat: 51.5074, lng: -0.1278, label: "London" },
  { lat: 40.4168, lng: -3.7038, label: "Madrid" },
  { lat: 52.52, lng: 13.405, label: "Berlin" },
  { lat: 59.3293, lng: 18.0686, label: "Stockholm" },
  { lat: 41.0082, lng: 28.9784, label: "Istanbul" },
  { lat: 6.5244, lng: 3.3792, label: "Lagos" },
  { lat: 30.0444, lng: 31.2357, label: "Cairo" },
  { lat: -26.2041, lng: 28.0473, label: "Johannesburg" },
  { lat: 25.2048, lng: 55.2708, label: "Dubai" },
  { lat: 19.076, lng: 72.8777, label: "Mumbai" },
  { lat: 1.3521, lng: 103.8198, label: "Singapore" },
  { lat: -6.2088, lng: 106.8456, label: "Jakarta" },
  { lat: 31.2304, lng: 121.4737, label: "Shanghai" },
  { lat: 25.033, lng: 121.5654, label: "Taipei" },
  { lat: 35.6762, lng: 139.6503, label: "Tokyo" },
  { lat: -33.8688, lng: 151.2093, label: "Sydney" },
  { lat: -36.8509, lng: 174.7645, label: "Auckland" },
];

// Less ambient light and a stronger sun give the Moon real shadows. The starting
// turn puts Nairobi just left of centre, so the spin carries it across the view.
const GLOBE_CONFIG = {
  // NASA 3D Resources "Earth (A)".
  textureUrl: "/images/contact/globe/earth-a.jpg",
  bumpScale: 5,
  autoRotateSpeed: 1,
  showSpace: true,
  ambientIntensity: 0.3,
  pointLightIntensity: 2,
  routes: { origin: HOME_BASE, destinations: ROUTE_DESTINATIONS },
  initialRotation: { x: 0.15, y: ((-90 - HOME_BASE.lng - 25) * Math.PI) / 180 },
};
const STILL_GLOBE_CONFIG = { ...GLOBE_CONFIG, autoRotateSpeed: 0 };

// Marks the globe as ready (the preloader no longer waits for it).
const announceGlobeReady = () => {
  window.__CONTACT_3D_READY__ = true;
  window.dispatchEvent(new CustomEvent("contact-3d-ready"));
};

// No WebGL or a failed texture only loses the globe, not the page around it.
class GlobeBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    announceGlobeReady();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const Contact = () => {
  const reduceMotion = useReducedMotion();
  const { elementRef: globeRef, isInView: globeInView } = useInView({ rootMargin: "200px" });
  // Once loaded, keep the globe mounted when it scrolls away (it only pauses).
  const [globeRequested, setGlobeRequested] = useState(false);
  useEffect(() => {
    if (globeInView) setGlobeRequested(true);
  }, [globeInView]);
  const formRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const location = useLocation();
  const [form, setForm] = useState({
    name: "",
    email: "",
    budget: "",
    // Links such as "Request for profile" can start the message for the visitor.
    message: location.state?.message ?? "",
  });

  // A link on this same page (such as a pricing card) can also start the message.
  const incomingMessage = location.state?.message;
  useEffect(() => {
    if (incomingMessage) setForm((current) => ({ ...current, message: incomingMessage }));
  }, [location.key, incomingMessage]);

  const getSubmitErrorMessage = (error) => {
    const errorText = `${error?.text || ""} ${error?.message || ""}`.toLowerCase();

    if (errorText.includes("invalid grant")) {
      return "Email delivery is temporarily unavailable. The Gmail account connected to EmailJS needs to be reconnected.";
    }

    if (errorText.includes("gmail")) {
      return "Email delivery is temporarily unavailable. Please reconnect the Gmail account connected to EmailJS.";
    }

    return error?.text || "Message failed to send. Please try again.";
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (isSubmitted) setIsSubmitted(false);
    if (submitError) setSubmitError("");
    setForm({ ...form, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Basic bot trap: real users should never touch this field.
    if (honeypot.trim()) {
      return;
    }

    const trimmedForm = {
      name: form.name.trim(),
      email: form.email.trim(),
      budget: form.budget,
      message: form.message.trim(),
    };

    if (!trimmedForm.name || !trimmedForm.email || !trimmedForm.budget || !trimmedForm.message) {
      setForm(trimmedForm);
      formRef.current?.reportValidity();
      return;
    }

    setSubmitError("");
    setLoading(true); // Show loading state

    try {
      const serviceId = import.meta.env.VITE_APP_EMAILJS_SERVICE_ID;
      const templateId = import.meta.env.VITE_APP_EMAILJS_TEMPLATE_ID;
      const publicKey = import.meta.env.VITE_APP_EMAILJS_PUBLIC_KEY;

      if (!serviceId || !templateId || !publicKey) {
        throw new Error(
          "EmailJS is not configured. Set the VITE_APP_EMAILJS_* environment variables."
        );
      }

      await emailjs.send(
        serviceId,
        templateId,
        {
          name: trimmedForm.name,
          email: trimmedForm.email,
          // Also in the message, so it arrives even if the EmailJS template has no {{budget}}.
          message: `${trimmedForm.message}\n\nBudget: ${trimmedForm.budget}`,
          budget: trimmedForm.budget,
          from_name: trimmedForm.name,
          from_email: trimmedForm.email,
          reply_to: trimmedForm.email,
          to_name: "Lennox",
        },
        publicKey
      );

      // Reset form and stop loading
      track("contact_submit_success", { contact_budget: trimmedForm.budget });
      setForm({ name: "", email: "", budget: "", message: "" });
      setIsSubmitted(true);
    } catch (error) {
      console.error("EmailJS Error:", {
        status: error?.status,
        text: error?.text,
        message: error?.message,
        error,
      });
      track("contact_submit_error");
      setIsSubmitted(false);
      setSubmitError(getSubmitErrorMessage(error));
    } finally {
      setLoading(false); // Always stop loading, even on error
    }
  };

  return (
    <section id="contact" className="flex-center section-padding">
      <div className="w-full h-full md:px-10 px-5">
        <TitleHeader
          title={isFestive() ? "Let’s Build Something for the New Year" : "Get in Touch – Let’s Connect"}
        />
        <div className="grid-12-cols mt-16">
          <div className="lg:col-span-5 mt-8 lg:mt-12">
            <h2 className="contact-heading">
              Let&apos;s work
              <span>together</span>
            </h2>
            <form
              ref={formRef}
              onSubmit={handleSubmit}
              className="contact-form w-full flex flex-col gap-5"
            >
              <input
                type="text"
                name="company"
                value={honeypot}
                onChange={(event) => setHoneypot(event.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="sr-only"
              />
              <div className="flex flex-col md:flex-row gap-5 w-full">
                <div className="flex-1">
                  <label htmlFor="name">Your name</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="What’s your good name?"
                    required
                  />
                </div>

                <div className="flex-1">
                  <label htmlFor="email">Your Email</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="What’s your email address?"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="budget">Your Budget</label>
                <select
                  id="budget"
                  name="budget"
                  value={form.budget}
                  onChange={handleChange}
                  required
                >
                  <option value="" disabled>
                    What budget do you have in mind?
                  </option>
                  {BUDGET_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="message">Your Message</label>
                <textarea
                  id="message"
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  placeholder="How can I help you?"
                  rows="5"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`contact-form-submit${isFestive() ? " contact-form-submit--festive" : ""}`}
              >
                {isFestive() ? (
                  // In season: the red Christmas-card scene of the hero button.
                  <>
                    <CtaWinterScene variant="split" />
                    <span className="festive-btn__label">
                      {loading ? "Sending..." : isSubmitted ? "Message Sent" : "Send Message"}
                    </span>
                  </>
                ) : loading ? (
                  "Sending..."
                ) : isSubmitted ? (
                  "Message Sent"
                ) : (
                  "Send Message"
                )}
              </button>

              {(isSubmitted || submitError) && (
                <p
                  className={`text-sm ${
                    submitError ? "text-red-400" : "text-green-400"
                  }`}
                >
                  {submitError || "Message sent successfully."}
                </p>
              )}
            </form>
          </div>
          <div className="lg:col-span-7 min-h-96">
            <div ref={globeRef} className="relative w-full h-full rounded-3xl overflow-hidden">
              {globeRequested ? (
                <GlobeBoundary>
                  <Suspense fallback={<div className={GLOBE_CLASS} />}>
                    <Globe3D
                      className={GLOBE_CLASS}
                      config={reduceMotion ? STILL_GLOBE_CONFIG : GLOBE_CONFIG}
                      frameloop={globeInView ? "always" : "never"}
                      onReady={announceGlobeReady}
                    />
                  </Suspense>
                </GlobeBoundary>
              ) : (
                <div className={GLOBE_CLASS} />
              )}
              {/* In season, Santa's sleighs fly the routes; the Santa and reindeer models are CC BY. */}
              {isFestive() && !reduceMotion && (
                <p className="absolute bottom-3 right-4 z-10 text-[11px] text-white/35 [&_a:hover]:text-white/70 [&_a]:transition-colors">
                  <a href="https://sketchfab.com/3d-models/bc1abd353b614173af16f6a4a2b6ab1a" target="_blank" rel="noopener noreferrer">
                    Santa Claus by DobleU
                  </a>
                  {" · "}
                  <a
                    href="https://sketchfab.com/3d-models/realistic-deer-76039b75cdc0492a80680c2404725496"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Realistic Deer by pighunt3r15
                  </a>
                  {" · "}
                  <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">
                    CC BY
                  </a>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;
