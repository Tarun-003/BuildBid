import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, ChevronDown, Compass, FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

export function HeroSection() {
  const { dict } = useI18n();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const line1Words = dict.hero.headlineLine1.split(" ");
  const line2Words = dict.hero.headlineLine2.split(" ");

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      const reduced = mq.matches;
      setReducedMotion(reduced);
      if (reduced) {
        videoRef.current?.pause();
      } else {
        void videoRef.current?.play().catch(() => {});
      }
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const scrollToFeatures = () => {
    document
      .getElementById("features")
      ?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  };

  return (
    <section
      aria-label="BuildBid Hero"
      className="relative flex min-h-[100svh] w-full items-center overflow-hidden bg-[#141518]"
    >
      {/* Edge-to-edge full-screen HTML5 architectural video background */}
      <div className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden">
        {videoFailed || reducedMotion ? (
          <img
            src="/site/hero-villa.jpg"
            alt={dict.hero.heroImageAlt}
            width={1600}
            height={900}
            fetchPriority="high"
            className="h-full w-full object-cover object-center"
          />
        ) : (
          <video
            ref={videoRef}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            poster="/site/hero-villa.jpg"
            onError={() => setVideoFailed(true)}
            aria-hidden="true"
            className="h-full w-full object-cover object-center"
          >
            <source src="/site/hero-villa.mp4" type="video/mp4" />
            <source src="https://assets.mixkit.co/videos/24945/24945-720.mp4" type="video/mp4" />
          </video>
        )}

        {/* Subtle black gradient overlays for crisp text & transparent navbar contrast */}
        <div className="absolute inset-0 bg-black/35" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0d0e11]/85 via-[#0d0e11]/55 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0d0e11]/70 via-transparent to-[#0d0e11]/88" />
      </div>

      {/* Centered content container layered cleanly above the video */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-20 pt-28 sm:px-6 sm:pb-24 sm:pt-32">
        <div className="max-w-3xl">
          <div className="bb-fade-in">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C6A875]/45 bg-[#141518]/65 px-3.5 py-1.5 text-xs font-medium tracking-wide text-[#C6A875] backdrop-blur-md">
              <BadgeCheck className="size-3.5 shrink-0" />
              {dict.hero.badge}
            </span>
          </div>

          <h1 className="font-display mt-6 text-4xl font-semibold leading-[1.12] tracking-tight text-[#F4F0E8] drop-shadow-[0_2px_18px_rgba(0,0,0,0.55)] sm:text-5xl lg:text-6xl">
            {line1Words.map((word, idx) => (
              <span
                key={`l1-${word}-${idx}`}
                className="bb-hero-word mr-3 inline-block"
                style={{ animationDelay: `${90 + idx * 65}ms` }}
              >
                {word}
              </span>
            ))}
            {line2Words.map((word, idx) => (
              <span
                key={`l2-${word}-${idx}`}
                className="bb-hero-word mr-3 inline-block text-[#C6A875]"
                style={{ animationDelay: `${90 + (line1Words.length + idx) * 65}ms` }}
              >
                {word}
              </span>
            ))}
          </h1>

          <p className="bb-stagger-2 mt-5 max-w-xl text-base leading-relaxed text-[#F4F0E8]/88 drop-shadow-[0_1px_10px_rgba(0,0,0,0.5)] sm:text-lg">
            {dict.hero.subtitle}
          </p>

          <div className="bb-stagger-3 mt-8 flex flex-wrap items-center gap-3.5">
            <Button
              size="lg"
              asChild
              className="bg-[#C6A875] font-semibold text-[#18191c] shadow-[0_10px_30px_-8px_rgba(198,168,117,0.55)] hover:bg-[#d2b583]"
            >
              <Link to="/properties">
                {dict.hero.exploreProperties}
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
              className="border-[#F4F0E8]/35 bg-[#141518]/55 text-[#F4F0E8] backdrop-blur-md hover:border-[#C6A875]/75 hover:bg-[#141518]/80 hover:text-[#F4F0E8]"
            >
              <Link to="/user/login">
                <Compass className="size-4 text-[#C6A875]" />
                {dict.hero.userPortalSignIn}
              </Link>
            </Button>
            <Button
              size="lg"
              variant="ghost"
              asChild
              className="border border-[#C6A875]/45 bg-[#C6A875]/12 text-[#F4F0E8] backdrop-blur-md hover:border-[#C6A875] hover:bg-[#C6A875]/22 hover:text-[#F4F0E8]"
            >
              <Link to="/demo">
                <FlaskConical className="size-4 text-[#C6A875]" />
                {dict.nav.trySampleDemo}
              </Link>
            </Button>
          </div>

          <div className="bb-stagger-4 mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#F4F0E8]/18 pt-5 text-[11px] font-medium tracking-wider text-[#F4F0E8]/78 uppercase sm:text-xs">
            <span>{dict.hero.pill1}</span>
            <span className="hidden text-[#C6A875] sm:inline">•</span>
            <span>{dict.hero.pill2}</span>
            <span className="hidden text-[#C6A875] sm:inline">•</span>
            <span>{dict.hero.pill3}</span>
            <span className="hidden text-[#C6A875] sm:inline">•</span>
            <span>{dict.hero.pill4}</span>
          </div>
        </div>
      </div>

      {/* Subtle scroll cue anchored cleanly at bottom center */}
      <button
        type="button"
        onClick={scrollToFeatures}
        aria-label={dict.hero.exploreCue}
        className="bb-fade-in absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 cursor-pointer flex-col items-center gap-1 text-[10px] font-medium uppercase tracking-[0.22em] text-[#F4F0E8]/70 transition-colors hover:text-[#C6A875] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#C6A875]"
      >
        <span>{dict.hero.exploreCue}</span>
        <ChevronDown className="size-4 animate-bounce text-[#C6A875]" />
      </button>
    </section>
  );
}
