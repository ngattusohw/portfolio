import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Fan,
  Guitar,
  Maximize2,
  RotateCcw,
} from "lucide-react";
import { motion, useInView, useMotionValue, useTransform } from "framer-motion";
import { usePortfolioMotion } from "@/hooks/usePortfolioMotion";
import { useGuitarStrum } from "@/hooks/useGuitarStrum";
import {
  WorkshopProjectVisual,
  workshopAssets,
  type WorkshopStation,
} from "./WorkshopProjectVisuals";
import "./CuriosityWorkbench.css";

const stations = [
  {
    id: "watchpoint" as WorkshopStation,
    title: "Watchpoint",
    theme: "01 / Observability",
    point: { x: 0.256, y: 0.339 },
    marker: { x: 0.256, y: 0.51 },
    zoom: 2.6,
    mobileZoom: 3.3,
    screenHeight: 0.1915,
    screenWidth: 0.172,
    description:
      "A clearer view of the systems behind a product. Watchpoint brings service health, errors, analytics, and custom metrics into one dashboard.",
    href: "https://watchpoint.dev/",
    link: "Explore Watchpoint",
  },
  {
    id: "somethings" as WorkshopStation,
    title: "Somethings",
    theme: "02 / People",
    point: { x: 0.384, y: 0.5 },
    marker: { x: 0.384, y: 0.63 },
    zoom: 4.2,
    mobileZoom: 7,
    screenHeight: 0.17,
    screenWidth: 0.057,
    description:
      "Technology should bring us closer to a real human. I lead engineering at Somethings, connecting young people with peer support.",
    href: "https://www.somethings.com/",
    link: "Meet Somethings",
  },
  {
    id: "remember" as WorkshopStation,
    title: "Recollect AI",
    theme: "03 / Learning",
    point: { x: 0.515, y: 0.438 },
    marker: { x: 0.515, y: 0.58 },
    zoom: 3.5,
    mobileZoom: 4.7,
    screenHeight: 0.121,
    screenWidth: 0.123,
    description:
      "A little curiosity, worth keeping. AI-assisted flashcards and spaced repetition help make room for what you want to remember.",
    href: "https://recollect-ai.netlify.app/",
    link: "Explore Recollect AI · beta",
  },
  {
    id: "tinker" as WorkshopStation,
    title: "Better Saunum",
    theme: "04 / Tinkering",
    point: { x: 0.741, y: 0.443 },
    marker: { x: 0.77, y: 0.59 },
    zoom: 3.15,
    mobileZoom: 4.1,
    screenHeight: 0.089,
    screenWidth: 0.142,
    description:
      "My sauna hid the temperature when it was off. So I built an app with temperature history, fan controls, and a little less friction.",
    href: "/blog/why-i-built-better-saunum",
    link: "Why I built it",
  },
  {
    id: "guitar" as WorkshopStation,
    title: "Guitar Rudiments",
    theme: "05 / Practice",
    point: { x: 0.862, y: 0.655 },
    marker: { x: 0.927, y: 0.675 },
    zoom: 2.7,
    mobileZoom: 5.8,
    screenHeight: 0.245,
    screenWidth: 0.0635,
    description:
      "A little practice, a little progress. I built Guitar Rudiments for focused sessions: guided drills, chord loops, a metronome, a tuner, and a practice journal.",
    href: "https://guitar-rudiments.netlify.app/",
    link: "Open Guitar Rudiments",
  },
];
const stops = [0, ...stations.map((_, index) => 0.2 + index * 0.19)];
const frames = [
  { at: 0, pose: 0 },
  { at: 0.045, pose: 0 },
  ...stops.slice(1).flatMap((stop, index) => [
    { at: stop - 0.035, pose: index + 1 },
    { at: Math.min(1, stop + 0.035), pose: index + 1 },
  ]),
  { at: 1, pose: stations.length },
];
const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

/** Native document scroll drives one camera across a single, continuous room. */
export default function CuriosityWorkbench() {
  const section = useRef<HTMLElement>(null);
  const lens = useRef<HTMLDivElement>(null);
  const consoleRef = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const [size, setSize] = useState({ width: 1440, height: 900, mobile: false, sideways: false });
  const [alternateViews, setAlternateViews] = useState<
    Record<WorkshopStation, boolean>
  >({ watchpoint: false, somethings: false, remember: false, tinker: false, guitar: false });
  const [announcement, setAnnouncement] = useState("");
  const { motionEnabled, paused, reducedMotion } = usePortfolioMotion();
  const visible = useInView(section, { amount: 0 });
  const cameraX = useMotionValue(0);
  const cameraY = useMotionValue(0);
  const cameraScale = useMotionValue(1);
  const inverseScale = useTransform(cameraScale, (value) => 1 / value);
  const sceneWidth = size.mobile
    ? size.width
    : Math.max(size.width, (size.height * 1672) / 941);
  const sceneHeight = (sceneWidth * 941) / 1672;
  const current = active > 0 ? stations[active - 1] : null;
  const { strum, strumming } = useGuitarStrum(current?.id === "guitar");
  const animationEnabled = motionEnabled && visible;
  const currentAssets = current ? workshopAssets[current.id] : null;
  const alternate = current ? alternateViews[current.id] : false;
  const currentImage = currentAssets
    ? alternate && currentAssets.alternate
      ? currentAssets.alternate
      : currentAssets.primary
    : null;

  useEffect(() => {
    const element = consoleRef.current;
    if (!element) return;
    let scheduled = 0;
    let previousHeight = -1;
    const measure = () => {
      scheduled = 0;
      const height = element.offsetHeight;
      if (height === previousHeight) return;
      previousHeight = height;
      section.current?.style.setProperty(
        "--workshop-console-height",
        `${height}px`,
      );
    };
    measure();
    const observer = new ResizeObserver(() => {
      if (!scheduled) scheduled = requestAnimationFrame(measure);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(scheduled);
    };
  }, []);

  useEffect(() => {
    const element = lens.current;
    if (!element) return;
    let scheduled = 0;
    const measure = () => {
      scheduled = 0;
      const next = {
        width: element.clientWidth,
        height: element.clientHeight,
        mobile: window.matchMedia("(max-width: 900px)").matches,
        sideways: window.matchMedia("(max-height: 550px) and (min-width: 560px)").matches,
      };
      setSize((previous) =>
        previous.width === next.width &&
        previous.height === next.height &&
        previous.mobile === next.mobile &&
        previous.sideways === next.sideways
          ? previous
          : next,
      );
    };
    measure();
    const observer = new ResizeObserver(() => {
      if (!scheduled) scheduled = requestAnimationFrame(measure);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(scheduled);
    };
  }, []);

  useEffect(() => {
    const element = section.current;
    if (!element) return;
    let scheduled = 0;
    const pose = (index: number) => {
      if (index === 0) return {
        scale: 1,
        x: (size.width - sceneWidth) / 2,
        y: size.mobile
          ? (size.height - sceneHeight) * 0.36
          : clamp((size.height - sceneHeight) / 2, size.height - sceneHeight, 0),
      };
      const station = stations[index - 1];
      // On desktop the story occupies the right third. On phones the lens is
      // measured above the story, so long copy cannot cover a product screen.
      const compact = size.mobile || size.sideways;
      const availableWidth = Math.max(1, size.width * (compact ? 0.88 : 0.56));
      const availableHeight = Math.max(1, compact ? size.height * 0.78 : Math.max(120, size.height - 240) * 0.78);
      const scale = Math.min(
        compact ? station.mobileZoom : station.zoom,
        availableWidth / (sceneWidth * station.screenWidth),
        availableHeight / (sceneHeight * station.screenHeight),
      );
      const centerX = size.width * (compact ? 0.5 : 0.34);
      const centerY = size.height * (compact ? 0.51 : 0.49);
      return {
        scale,
        x: clamp(centerX - station.point.x * sceneWidth * scale,
          Math.min(0, size.width * (compact ? 1 : 0.60) - sceneWidth * scale), 0),
        y: clamp(centerY - station.point.y * sceneHeight * scale,
          Math.min(0, size.height - sceneHeight * scale), Math.max(0, size.height - sceneHeight * scale)),
      };
    };
    const update = () => {
      scheduled = 0;
      const travel = Math.max(
        1,
        element.offsetHeight -
          (element.firstElementChild as HTMLElement).offsetHeight,
      );
      const progress = clamp(
        -element.getBoundingClientRect().top / travel,
        0,
        1,
      );
      const nextActive = stops.reduce(
        (nearest, stop, index) =>
          Math.abs(progress - stop) < Math.abs(progress - stops[nearest]) ? index : nearest,
        0,
      );
      if (nextActive !== activeRef.current) {
        if (
          panel.current?.contains(document.activeElement) ||
          (nextActive !== 0 &&
            document.activeElement?.closest(
              ".workshop-overview, .workshop-hotspot",
            ))
        )
          nav.current
            ?.querySelectorAll<HTMLButtonElement>("button")
            [nextActive]?.focus({ preventScroll: true });
        activeRef.current = nextActive;
        setActive(nextActive);
        setAnnouncement("");
      }
      // Paused/reduced-motion views change only at a station boundary, without travel.
      if (!motionEnabled) {
        const target = pose(nextActive);
        cameraX.set(target.x);
        cameraY.set(target.y);
        cameraScale.set(target.scale);
        return;
      }
      let segment = 0;
      while (segment < frames.length - 2 && progress > frames[segment + 1].at)
        segment++;
      const from = frames[segment];
      const to = frames[segment + 1];
      const fraction = clamp((progress - from.at) / (to.at - from.at), 0, 1);
      const eased = fraction * fraction * (3 - 2 * fraction);
      const a = pose(from.pose);
      const b = pose(to.pose);
      cameraX.set(a.x + (b.x - a.x) * eased);
      cameraY.set(a.y + (b.y - a.y) * eased);
      cameraScale.set(a.scale + (b.scale - a.scale) * eased);
    };
    const schedule = () => {
      if (!scheduled) scheduled = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(scheduled);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [
    size,
    sceneWidth,
    sceneHeight,
    motionEnabled,
    cameraX,
    cameraY,
    cameraScale,
  ]);

  const goTo = useCallback(
    (index: number, focusNavigation = false) => {
      const element = section.current;
      if (!element) return;
      if (focusNavigation)
        nav.current
          ?.querySelectorAll<HTMLButtonElement>("button")
          [index]?.focus({ preventScroll: true });
      const top = element.getBoundingClientRect().top + window.scrollY;
      const travel =
        element.offsetHeight -
        (element.firstElementChild as HTMLElement).offsetHeight;
      window.scrollTo({
        top: top + travel * stops[index],
        behavior: paused || reducedMotion ? "instant" : "smooth",
      });
    },
    [paused, reducedMotion],
  );

  useEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [active]);

  useEffect(() => {
    const container = nav.current;
    const button = container?.querySelectorAll<HTMLButtonElement>("button")[active];
    if (container && button) container.scrollTo({
      left: button.offsetLeft + button.offsetWidth / 2 - container.clientWidth / 2,
      behavior: motionEnabled ? "smooth" : "instant",
    });
  }, [active, motionEnabled]);

  const interact = async () => {
    if (!current) return;
    if (current.id === "guitar") {
      const played = await strum();
      setAnnouncement(played
        ? "Playing an E minor chord. The guitar sound is a portfolio demo."
        : "Sound is unavailable in this browser. You can still explore Guitar Rudiments.");
      return;
    }
    setAlternateViews((views) => ({
      ...views,
      [current.id]: !views[current.id],
    }));
    setAnnouncement(
      current.id === "remember"
        ? alternate
          ? "What makes an idea stick?"
          : "Coming back to it."
        : current.id === "tinker"
          ? `Demo fan ${alternate ? "on" : "off"}. Temperature remains visible at 78 degrees Fahrenheit.`
          : `${current.title}: ${alternate ? currentAssets?.primary.alt : currentAssets?.alternate?.alt}`,
    );
  };

  return (
    <section
      id="hero"
      ref={section}
      className="workshop-tour"
      aria-labelledby="hero-title"
      data-station={active}
      data-motion={animationEnabled ? "on" : "off"}
    >
      <div className="workshop-stage">
        <div
          className="workshop-lens"
          ref={lens}
          aria-label="A workshop with five interactive project stations"
        >
          <motion.div
            className="workshop-world"
            style={{
              width: sceneWidth,
              height: sceneHeight,
              x: cameraX,
              y: cameraY,
              scale: cameraScale,
            }}
          >
            <img
              className="workshop-room"
              src="/images/workshop/nicks-workshop.webp"
              alt="A wood workbench with tools, a desktop monitor, a tablet and a handmade sauna controller. A phone sits on the table; a guitar and practice phone stand beside the bench."
              width={1672}
              height={941}
              loading="eager"
              decoding="async"
            />
            <div className="workshop-coffee-steam" aria-hidden="true">
              <i /><i /><i />
            </div>
            <div className="workshop-guitar-amp" aria-hidden="true">
              <span>GUITAR RUDIMENTS</span>
            </div>
            <div
              className="workshop-guitar"
              data-strumming={strumming && animationEnabled ? "yes" : "no"}
              aria-hidden="true"
            >
              <span className="workshop-guitar-floor-shadow" />
              <img
                src="/images/workshop/acoustic-guitar.webp"
                alt=""
                width={1194}
                height={2961}
                draggable={false}
              />
              <div className="workshop-guitar-strings">
                {[0, 1, 2, 3, 4, 5].map((string) => <i key={string} />)}
              </div>
            </div>
            {stations.map((station, index) => (
              <div
                key={station.id}
                className={`workshop-project-screen workshop-project-screen--${station.id}`}
                data-selected={active === index + 1 ? "yes" : "no"}
              >
                <WorkshopProjectVisual
                  station={station.id}
                  motionEnabled={animationEnabled && (active === 0 || active === index + 1)}
                  alternate={alternateViews[station.id]}
                />
                <span className="workshop-glass" />
              </div>
            ))}
            {stations.map((station, index) => (
              <motion.button
                key={station.id}
                className="workshop-hotspot"
                style={{
                  left: `${station.marker.x * 100}%`,
                  top: `${station.marker.y * 100}%`,
                  scale: inverseScale,
                  x: "-50%",
                  y: "-50%",
                }}
                type="button"
                onClick={() => goTo(index + 1, true)}
                tabIndex={active === 0 ? 0 : -1}
                aria-hidden={active !== 0}
                aria-label={`Explore ${station.title} on the workbench`}
              >
                <span className="workshop-hotspot-number">0{index + 1}</span>
                <span className="workshop-hotspot-name">
                  {station.title}
                  <ArrowUpRight size={12} aria-hidden="true" />
                </span>
              </motion.button>
            ))}
          </motion.div>
          <div className="workshop-vignette" aria-hidden="true" />
        </div>

        <div
          className="workshop-overview"
          data-visible={active === 0 ? "yes" : "no"}
        >
          <p className="workshop-eyebrow">
            NICK GATTUSO III · ENGINEER & TINKERER
          </p>
          <h1 id="hero-title">
            Good things start
            <br />with curiosity.
          </h1>
          <div className="workshop-overview-aside">
            <p>
              I build software, lead teams, and tinker until things work better.
              Here’s a look around.
            </p>
            <button
              type="button"
              onClick={() => goTo(1, true)}
              tabIndex={active === 0 ? 0 : -1}
            >
              Take a look around <ArrowDown size={17} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="workshop-topbar">
          <span><i aria-hidden="true" /> THE WORKBENCH</span>
          <a href="#projects">
            Skip to project list <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </div>

        <div className="workshop-console" ref={consoleRef}>
          <div
            ref={panel}
            className="workshop-project-story"
            hidden={active === 0}
          >
            <div className="workshop-project-copy">
              <p className="workshop-eyebrow">{current?.theme}</p>
              <h2>{current?.title}</h2>
              <p>{current?.description}</p>
              <a
                href={current?.href}
                {...(current?.href.startsWith("https")
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
              >
                {current?.link}
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </div>
            <div className="workshop-project-action">
              <span className="workshop-demo-label">
                {current?.id === "remember"
                  ? "PLAY WITH THE IDEA"
                  : current?.id === "tinker"
                    ? "INTERACTIVE DEMO · SAMPLE TEMPERATURE"
                    : currentAssets?.sourceLabel}
              </span>
              {current?.id !== "watchpoint" && (
                <button
                  className="workshop-demo-button"
                  type="button"
                  onClick={interact}
                  aria-pressed={
                    current?.id === "guitar" ? undefined : current?.id === "tinker" ? !alternate : alternate
                  }
                >
                  {current?.id === "guitar" ? (
                    <Guitar size={17} aria-hidden="true" />
                  ) : current?.id === "tinker" ? (
                    <Fan size={17} aria-hidden="true" />
                  ) : alternate || current?.id === "remember" ? (
                    <RotateCcw size={17} aria-hidden="true" />
                  ) : (
                    <ArrowRight size={17} aria-hidden="true" />
                  )}
                  {current?.id === "guitar"
                    ? "Strum the guitar · sound"
                    : current?.id === "remember"
                    ? alternate
                      ? "Turn the card back"
                      : "Turn the card over"
                    : current?.id === "tinker"
                      ? alternate
                        ? "Turn demo fan on"
                        : "Turn demo fan off"
                      : alternate
                        ? currentAssets?.alternateActionLabel
                        : currentAssets?.actionLabel}
                </button>
              )}
              {currentImage ? (
                <a
                  className="workshop-original-link"
                  href={currentImage?.src}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View full screenshot{" "}
                  <ArrowUpRight size={12} aria-hidden="true" />
                </a>
              ) : (
                <p className="workshop-action-note">
                  {current?.id === "remember"
                    ? alternate
                      ? "Coming back to it. That’s the idea."
                      : "What makes an idea stick?"
                    : `Sample: 78°F. Heater off. Fan ${alternate ? "off" : "on"}.`}
                </p>
              )}
            </div>
          </div>
          <div
            className="workshop-navigation"
            ref={nav}
            role="group"
            aria-label="Explore the workshop"
          >
            <button
              type="button"
              onClick={() => goTo(0)}
              aria-pressed={active === 0}
            >
              <Maximize2 size={15} aria-hidden="true" />
              <span>The whole bench</span>
              <span className="workshop-mobile-label">Overview</span>
            </button>
            {stations.map((station, index) => (
              <button
                key={station.id}
                type="button"
                onClick={() => goTo(index + 1)}
                aria-pressed={active === index + 1}
              >
                <span className="workshop-nav-number">0{index + 1}</span>
                <span className={station.id === "guitar" ? "workshop-nav-full-title" : undefined}>{station.title}</span>
                {station.id === "guitar" && <span className="workshop-mobile-label">Guitar</span>}
              </button>
            ))}
            <span className="workshop-scroll-hint">
              <span>{active === 0 ? "Scroll to explore" : `${active} of ${stations.length}`}</span>
              <ArrowDown size={15} aria-hidden="true" />
            </span>
          </div>
        </div>
        <span className="sr-only" role="status">
          {announcement}
        </span>
      </div>
    </section>
  );
}
