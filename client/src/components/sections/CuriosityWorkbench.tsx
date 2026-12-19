import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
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
import { tourStops, type WorkshopFrame } from "./workshop3d/tour";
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
      "Service health, errors, analytics, and custom metrics together in one dashboard.",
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
      "I lead engineering at Somethings, connecting young people with one-to-one peer support.",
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
      "AI-assisted flashcards and spaced repetition for the ideas you want to remember.",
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
      "My sauna hid its temperature when it was off. I built an app to keep it visible, track its history, and control the fan.",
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
      "I built a practice companion with guided drills, chord loops, a metronome, a tuner, and a journal.",
    href: "https://guitar-rudiments.netlify.app/",
    link: "Open Guitar Rudiments",
  },
];
const stops = tourStops;
const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

/** Native document scroll drives one camera across a single, continuous room. */
export default function CuriosityWorkbench() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const markers = useRef<(HTMLButtonElement | null)[]>([]);
  const engine = useRef<{ invalidate: () => void; dispose: () => void } | null>(null);
  const [sceneState, setSceneState] = useState<"loading" | "ready" | "fallback">("loading");
  const progressRef = useRef(0);
  const pickRef = useRef<(index: number) => void>(() => {});
  const frameRef = useRef<WorkshopFrame>({ progress: 0, active: 0, motion: false, visible: true, fanOn: true, flipped: false, alternate: false, strumming: false, storyWidth: 0, storyHeight: 0, mobile: false });
  const lens = useRef<HTMLDivElement>(null);
  const consoleRef = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLDivElement>(null);
  const navHadFocus = useRef(false);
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

  // Focus the visible navigation, including when a station hides the initiating control.
  const focusStation = useCallback((index: number) => {
    const select = nav.current?.querySelector<HTMLSelectElement>("select");
    if (select?.offsetParent) select.focus({ preventScroll: true });
    else nav.current?.querySelector<HTMLButtonElement>(`[data-station-index="${index}"]`)
      ?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const element = intro.current;
    if (!element) return;
    let scheduled = 0;
    let previousHeight = -1;
    const measure = () => {
      scheduled = 0;
      const height = element.offsetHeight;
      if (height === previousHeight) return;
      previousHeight = height;
      section.current?.style.setProperty("--workshop-intro-height", `${height}px`);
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
          focusStation(nextActive);
        activeRef.current = nextActive;
        setActive(nextActive);
        setAnnouncement("");
      }
      progressRef.current = progress;
      frameRef.current.progress = progress;
      frameRef.current.active = nextActive;
      engine.current?.invalidate();
      // Keep the image-based room usable when WebGL is unavailable.
      const station = stations[Math.max(0, nextActive - 1)];
      const scale = nextActive ? Math.min(size.mobile ? station.mobileZoom : station.zoom, size.height * .72 / (sceneHeight * station.screenHeight)) : 1;
      cameraX.set(nextActive ? size.width * (size.mobile ? .5 : .34) - station.point.x * sceneWidth * scale : (size.width - sceneWidth) / 2);
      cameraY.set(nextActive ? size.height * .5 - station.point.y * sceneHeight * scale : (size.height - sceneHeight) / 2);
      cameraScale.set(scale);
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
    focusStation,
  ]);

  const goTo = useCallback(
    (index: number, focusNavigation = false) => {
      const element = section.current;
      if (!element) return;
      if (focusNavigation) focusStation(index);
      const top = element.getBoundingClientRect().top + window.scrollY;
      const travel =
        element.offsetHeight -
        (element.firstElementChild as HTMLElement).offsetHeight;
      window.scrollTo({
        top: top + travel * stops[index],
        behavior: paused || reducedMotion ? "instant" : "smooth",
      });
    },
    [paused, reducedMotion, focusStation],
  );

  pickRef.current = (index) => goTo(index, true);
  useEffect(() => {
    frameRef.current = {
      progress: progressRef.current, active, motion: animationEnabled, visible,
      fanOn: !alternateViews.tinker, flipped: alternateViews.remember,
      alternate: alternateViews.somethings, strumming,
      storyWidth: size.mobile || size.sideways ? 0 : (panel.current?.offsetWidth || 0) + size.width * .07,
      storyHeight: 0, mobile: size.mobile || size.sideways,
    };
    engine.current?.invalidate();
  }, [active, animationEnabled, visible, alternateViews, strumming, size]);

  useEffect(() => {
    let cancelled = false;
    void import("./workshop3d/scene").then(({ createWorkshopScene }) => {
      if (cancelled || !canvas.current) return;
      try {
        engine.current = createWorkshopScene(canvas.current, () => frameRef.current,
          index => pickRef.current(index),
          () => { if (!cancelled) setSceneState("ready"); },
          () => { if (!cancelled) setSceneState("fallback"); },
          points => {
            const overview = section.current?.querySelector<HTMLElement>(".workshop-overview");
            const limit = !frameRef.current.mobile && overview && lens.current
              ? overview.getBoundingClientRect().top - lens.current.getBoundingClientRect().top - 30
              : Infinity;
            points.forEach((point,index) => {
              const element=markers.current[index];
              if(element)element.style.transform=`translate(${point.x}px,${Math.min(point.y, limit)}px) translate(-50%, -50%)`;
            });
          });
      } catch { if (!cancelled) setSceneState("fallback"); }
    }).catch(() => { if (!cancelled) setSceneState("fallback"); });
    return () => { cancelled = true; engine.current?.dispose(); engine.current = null; };
  }, []);

  useEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [active]);

  useEffect(() => {
    const container = nav.current;
    const button = container?.querySelector<HTMLButtonElement>(`[data-station-index="${active}"]`);
    if (navHadFocus.current &&
        (document.activeElement === document.body || !(document.activeElement as HTMLElement)?.offsetParent))
      focusStation(active);
    if (container && button?.offsetParent) container.scrollTo({
      left: button.offsetLeft + button.offsetWidth / 2 - container.clientWidth / 2,
      behavior: motionEnabled ? "smooth" : "instant",
    });
  }, [active, motionEnabled, size.width, focusStation]);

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
      data-scene={sceneState}
      data-station={active}
      data-motion={animationEnabled ? "on" : "off"}
    >
      <div className="workshop-stage">
        <div
          className="workshop-lens"
          ref={lens}
          aria-label="A workshop with five interactive project stations"
        >
          <canvas ref={canvas} className="workshop-canvas" aria-hidden="true" />
          {sceneState !== "ready" && <motion.div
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
                </span>
              </motion.button>
            ))}
          </motion.div>}
          <div className="workshop-vignette" aria-hidden="true" />
          {sceneState === "ready" && stations.map((station,index) => (
            <button key={station.id} ref={element => { markers.current[index]=element; }}
              className="workshop-hotspot workshop-hotspot--3d" type="button"
              tabIndex={active === 0 ? 0 : -1} aria-hidden={active !== 0}
              aria-label={`Explore ${station.title} on the workbench`}
              onClick={() => goTo(index+1,true)}>
              <span className="workshop-hotspot-number">0{index+1}</span>
              <span className="workshop-hotspot-name">{station.title}</span>
            </button>
          ))}
        </div>

        <div
          className="workshop-overview"
          data-visible={active === 0 ? "yes" : "no"}
        >
          <div className="workshop-overview-heading">
            <p className="workshop-eyebrow">
              NICK GATTUSO III · ENGINEER & TINKERER
            </p>
            <h1 id="hero-title">
              Good things start
              <br />with curiosity.
            </h1>
          </div>
          <div className="workshop-overview-aside" ref={intro}>
            <p>
              I’m Nick, President of Collect Software and Head of Engineering
              at Somethings. I build software, lead teams, and tinker with everyday problems.
            </p>
            <button
              type="button"
              onClick={() => goTo(1, true)}
              tabIndex={active === 0 ? 0 : -1}
            >
              Explore the workbench <ArrowDown size={17} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="workshop-topbar">
          <span>The workbench</span>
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
              <h2>
                <a
                  href={current?.href}
                  aria-label={`${current?.title}: ${current?.link}${current?.href.startsWith("https") ? " (opens in a new tab)" : ""}`}
                  {...(current?.href.startsWith("https")
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                >
                  {current?.title}<ArrowUpRight size={20} aria-hidden="true" />
                </a>
              </h2>
              <p>{current?.description}{current?.id === "remember" && " Currently in beta."}</p>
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
                    ? "Strum · sound"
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
                  Full screenshot{" "}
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
            onFocusCapture={() => { navHadFocus.current = true; }}
            onBlurCapture={(event) => {
              // CSS can blur a control as its breakpoint hides it, before the resize effect.
              // Retain that focus intent; ordinary clicks outside the visible nav clear it.
              if (!event.currentTarget.contains(event.relatedTarget as Node | null) &&
                  (event.target as HTMLElement).offsetParent)
                navHadFocus.current = false;
            }}
          >
            <button
              type="button"
              data-station-index={0}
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
                data-station-index={index + 1}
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
            <div className="workshop-mobile-navigation">
              <button
                type="button"
                disabled={active === 0}
                aria-label={active > 1 ? `Previous project: ${stations[active - 2].title}` : "Back to the whole bench"}
                onClick={() => goTo(active - 1, true)}
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <label className="workshop-station-picker">
                <span className="sr-only">Choose a workbench station</span>
                <select value={active} onChange={(event) => goTo(Number(event.target.value))}>
                  <option value={0}>The whole bench</option>
                  {stations.map((station, index) => (
                    <option key={station.id} value={index + 1}>{index + 1} / {stations.length} · {station.title}</option>
                  ))}
                </select>
              </label>
              {active < stations.length ? (
                <button
                  type="button"
                  aria-label={`Next project: ${stations[active].title}`}
                  onClick={() => goTo(active + 1, true)}
                >
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              ) : (
                <a href="#projects" aria-label="Continue to all projects"><ArrowDown size={18} aria-hidden="true" /></a>
              )}
            </div>
          </div>
        </div>
        <span className="sr-only" role="status">
          {announcement}
        </span>
      </div>
    </section>
  );
}
