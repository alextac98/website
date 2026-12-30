import React, {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  FiAward,
  FiCalendar,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiChevronsLeft,
  FiChevronsRight,
  FiMinus,
  FiPlus,
  FiRotateCcw,
  FiMove,
  FiSun,
  FiGlobe,
} from "react-icons/fi";
import { FaPlay, FaPause } from "react-icons/fa";

import AsteroidMap, { type View } from "@/shortcodes/AsteroidMap";
import { DAY, solarSystem } from "@/lib/orbits";
import dateFormat from "@/lib/utils/dateFormat";
import "@/styles/asteroid.css";

const INITIAL_VIEW: View = { rotation: 0.8, elevation: 0.48, zoom: 1 };
const ISEF = Date.parse("2016-05-20");
const FIRST = Date.parse("1800-01-01");
const LAST = Date.parse("2050-12-31");
const MIN_ZOOM = 0.05;
const MAX_ZOOM = 3;
const SPEEDS = [1, 7, 30, 365];

function clampTime(time: number): number {
  return Math.max(FIRST, Math.min(LAST, time));
}

function isoDate(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

interface Props {
  children: React.ReactNode;
}

export default function AsteroidViewer({ children }: Props): React.JSX.Element {
  const sky = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; view: View } | null>(
    null,
  );
  const [view, setView] = useState(INITIAL_VIEW);
  // The static article opens on its publication date until hydration.
  const [time, setTime] = useState(ISEF);
  const [speed, setSpeed] = useState(7);
  const [playing, setPlaying] = useState(false);
  const [dateDraft, setDateDraft] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const { planets, asteroid, earthDistance, sunDistance } = solarSystem(time);
  const atEnd = time >= LAST;
  const date = isoDate(time);
  const dateLabel = useMemo(() => dateFormat(date, "MMM dd, yyyy"), [date]);

  const zoom = (factor: number): void => {
    setView((current) => {
      const zoom = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, current.zoom * factor),
      );
      // Anchor a close-up to the point where we zoomed in, not the moving body.
      const focus = zoom > 1 ? (current.focus ?? asteroid.position) : undefined;
      return { ...current, zoom, focus };
    });
  };
  const wheel = useEffectEvent((event: WheelEvent) => {
    if (
      !event.deltaY ||
      (event.deltaY > 0 && view.zoom <= MIN_ZOOM) ||
      (event.deltaY < 0 && view.zoom >= MAX_ZOOM)
    )
      return;
    event.preventDefault();
    // Wheels can report lines or pages, while trackpads usually send pixels.
    const unit =
      event.deltaMode === WheelEvent.DOM_DELTA_LINE
        ? 16
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
          ? sky.current!.clientHeight
          : 1;
    const pixels = Math.max(-160, Math.min(160, event.deltaY * unit));
    zoom(Math.exp(-pixels * 0.0025));
  });

  useEffect(() => {
    setTime(clampTime(Date.now()));
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const element = sky.current!;
    const observer = new IntersectionObserver((entries) =>
      setVisible(entries[entries.length - 1].isIntersecting),
    );
    observer.observe(element);
    const onWheel = (event: WheelEvent): void => wheel(event);
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      observer.disconnect();
      element.removeEventListener("wheel", onWheel);
    };
  }, []);

  useEffect(() => {
    if (!playing || !visible) return;
    // Advance through fractional days at display refresh rate. Only the
    // calendar rounds to a date; every orbit uses the interpolated time.
    let last: number | undefined;
    let request: number;
    const tick = (now: number): void => {
      if (last !== undefined) {
        const seconds = Math.min(100, now - last) / 1000;
        setTime((previous) => Math.min(LAST, previous + seconds * speed * DAY));
      }
      last = now;
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [playing, speed, visible]);

  useEffect(() => {
    if (atEnd) setPlaying(false);
  }, [atEnd]);

  const jump = (target: number, play = false): void => {
    const next = clampTime(target);
    setPlaying(play);
    setTime(next);
    setDateDraft(null);
    // Reframe explicit date changes only. During playback the camera stays fixed.
    setView((current) =>
      current.zoom > 1
        ? { ...current, focus: solarSystem(next).asteroid.position }
        : current,
    );
  };
  const playLabel = atEnd ? "Replay" : playing ? "Pause" : "Play";
  const rotate = (from: View, dx: number, dy: number): void => {
    setView((current) => ({
      ...current,
      rotation: from.rotation + dx * 0.008,
      elevation: Math.min(
        Math.PI / 2,
        Math.max(-Math.PI / 2, from.elevation + dy * 0.006),
      ),
    }));
  };

  const step = (count: number, icon: React.ReactNode): React.JSX.Element => {
    const days = Math.abs(count) * speed;
    const label = `${count < 0 ? "Back" : "Forward"} ${days} ${days === 1 ? "day" : "days"}`;
    return (
      <button
        title={label}
        aria-label={label}
        disabled={count < 0 ? time <= FIRST : time >= LAST}
        onClick={() => jump(time + count * speed * DAY)}
      >
        {icon}
      </button>
    );
  };

  return (
    <figure
      className="asteroid-viewer not-prose @container overflow-hidden rounded-[20px] text-[14px] font-semibold leading-[1.3] tabular-nums"
      aria-label="Orbit of asteroid 33662 Tacescu"
    >
      <div
        ref={sky}
        className="orbit-sky relative isolate overflow-hidden select-none"
      >
        <div
          className="orbit-scene absolute inset-0 cursor-grab active:cursor-grabbing"
          tabIndex={0}
          role="group"
          aria-label="Solar system map. Drag or use arrow keys to rotate. Scroll or use plus and minus to zoom. Press Home to reset."
          onPointerDown={(event) => {
            if (event.button !== 0 || !event.isPrimary) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = {
              id: event.pointerId,
              x: event.clientX,
              y: event.clientY,
              view,
            };
          }}
          onPointerMove={(event) => {
            const start = drag.current;
            if (start?.id === event.pointerId)
              rotate(
                start.view,
                event.clientX - start.x,
                event.clientY - start.y,
              );
          }}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
          onKeyDown={(event) => {
            switch (event.key) {
              case "ArrowUp":
                rotate(view, 0, 20);
                break;
              case "ArrowDown":
                rotate(view, 0, -20);
                break;
              case "ArrowLeft":
                rotate(view, -20, 0);
                break;
              case "ArrowRight":
                rotate(view, 20, 0);
                break;
              case "+":
              case "=":
                zoom(1.4);
                break;
              case "-":
                zoom(1 / 1.4);
                break;
              case "Home":
                setView(INITIAL_VIEW);
                break;
              default:
                return;
            }
            event.preventDefault();
          }}
        >
          <AsteroidMap view={view} planets={planets} asteroid={asteroid}>
            {children}
          </AsteroidMap>
        </div>
        <dl className="orbit-distances">
          <div>
            <dt>
              <FiGlobe color="#89c4ff" />
              From Earth
            </dt>
            <dd>
              {earthDistance.toFixed(3)} <span>AU</span>
            </dd>
          </div>
          <div>
            <dt>
              <FiSun color="#ffb456" />
              From Sun
            </dt>
            <dd>
              {sunDistance.toFixed(3)} <span>AU</span>
            </dd>
          </div>
        </dl>
        <div className="orbit-hint">
          <FiMove /> Drag to rotate<span> · Scroll to zoom</span>
        </div>
        <div className="orbit-zoom">
          <button
            aria-label="Zoom out"
            title="Zoom out"
            disabled={view.zoom <= MIN_ZOOM}
            onClick={() => zoom(1 / 1.4)}
          >
            <FiMinus />
          </button>
          <button
            aria-label="Zoom in"
            title="Zoom in"
            disabled={view.zoom >= MAX_ZOOM}
            onClick={() => zoom(1.4)}
          >
            <FiPlus />
          </button>
          <button
            aria-label="Reset view"
            title="Reset view"
            onClick={() => setView(INITIAL_VIEW)}
          >
            <FiRotateCcw />
          </button>
        </div>
      </div>

      <div className="orbit-toolbar">
        <div className="orbit-dates">
          <label className="orbit-date">
            <FiCalendar />
            <span>{dateLabel}</span>
            <input
              type="date"
              aria-label="Simulation date (UTC)"
              value={dateDraft ?? date}
              min={isoDate(FIRST)}
              max={isoDate(LAST)}
              onFocus={() => setPlaying(false)}
              onClick={(event) => event.currentTarget.showPicker?.()}
              onBlur={() => setDateDraft(null)}
              onChange={({ currentTarget: input }) => {
                // A partially typed year can be outside the model's range.
                if (input.validity.valid && input.value)
                  jump(input.valueAsNumber);
                else setDateDraft(input.value);
              }}
            />
          </label>
          <button onClick={() => jump(Date.now())}>Today</button>
          <button title="Jump to May 20, 2016" onClick={() => jump(ISEF)}>
            <FiAward />
            ISEF 2016
          </button>
        </div>
        <div className="orbit-playback">
          {step(-10, <FiChevronsLeft />)}
          {step(-1, <FiChevronLeft />)}
          <button
            className="orbit-play size-[44px] enabled:hover:brightness-115"
            aria-label={playLabel}
            title={playLabel}
            onClick={() => {
              if (atEnd) jump(Date.now() < LAST ? Date.now() : ISEF, true);
              else setPlaying(!playing);
            }}
          >
            {atEnd ? (
              <FiRotateCcw />
            ) : playing ? (
              <FaPause />
            ) : (
              <FaPlay className="ml-[3px]" />
            )}
          </button>
          {step(1, <FiChevronRight />)}
          {step(10, <FiChevronsRight />)}
        </div>
        <label className="orbit-speed">
          <select
            aria-label="Simulation days per second"
            value={speed}
            onChange={(event) => setSpeed(Number(event.target.value))}
          >
            {SPEEDS.map((days) => (
              <option key={days} value={days}>
                {days} {days === 1 ? "day" : "days"} / s
              </option>
            ))}
          </select>
          <FiChevronDown />
        </label>
      </div>
    </figure>
  );
}
