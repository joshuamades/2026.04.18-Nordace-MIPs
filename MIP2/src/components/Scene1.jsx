import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import logo from "../images/logo.webp";
import topText from "../images/top_text.webp";
import promo from "../images/promo.webp";
import guideText from "../images/guide_text.webp";
import bottomText from "../images/bottom_text.webp";
import cta from "../images/cta.webp";
import bag1 from "../images/bag_1.webp";
import bag2 from "../images/bag_2.webp";
import bag3 from "../images/bag_3.webp";
import handCursor from "../images/hand_cursur.webp";
import spinningSfx from "../images/spinning.mp3";
import winSfx from "../images/win.mp3";
import { useSound } from "../hooks/useSound";

// Each reel uses a unique order so columns don't mirror each other.
const REEL_SEQUENCES = [
  [bag2, bag1, bag3, bag2, bag1, bag3, bag2, bag1, bag3],
  [bag2, bag3, bag3, bag1, bag3, bag1, bag2, bag3, bag1],
  [bag3, bag1, bag2, bag3, bag1, bag2, bag3, bag1, bag2],
];
const BAGS = [bag1, bag2, bag3];
const VISIBLE_ITEMS = 3;
// spinning.mp3 is ~2s, designed to cover N bag-flips. Match reel speed to it.
const SFX_LOOP_MS = 2000;
const ITEMS_PER_SFX_LOOP = 8; // → 4 bags/sec → ~250ms per bag click
// 3 reels × STOP_DURATION_MS = SFX_LOOP_MS → whole stop sequence is exactly one sfx loop.
const STOP_DURATION_MS = Math.round(SFX_LOOP_MS / 3);

const Reel = ({ reelIndex, state, winBag, won, onLanded }) => {
  const sequence = REEL_SEQUENCES[reelIndex];
  const winIndex = sequence.indexOf(winBag);
  const reelRef = useRef(null);
  const stripRef = useRef(null);
  const [itemHeight, setItemHeight] = useState(0);
  const [winningStripIndex, setWinningStripIndex] = useState(null);
  const rafRef = useRef(null);
  const timersRef = useRef([]);
  const currentYRef = useRef(0);
  const onLandedRef = useRef(onLanded);
  useEffect(() => {
    onLandedRef.current = onLanded;
  }, [onLanded]);

  useLayoutEffect(() => {
    const el = reelRef.current;
    if (!el) return;
    const update = () => {
      const h = el.getBoundingClientRect().height;
      if (h > 0) {
        setItemHeight((prev) => {
          const next = h / VISIBLE_ITEMS;
          return Math.abs(prev - next) < 0.5 ? prev : next;
        });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (itemHeight <= 0) return;
    const strip = stripRef.current;
    if (!strip) return;

    const clearTimers = () => {
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
    };

    const loopHeight = sequence.length * itemHeight;

    if (state === "spinning") {
      strip.style.transition = "none";
      const start = performance.now();
      // Tempo-locked to the sfx: ITEMS_PER_SFX_LOOP items pass per SFX_LOOP_MS.
      const speed = (ITEMS_PER_SFX_LOOP * itemHeight) / SFX_LOOP_MS;

      const tick = (now) => {
        const elapsed = now - start;
        const y = -((elapsed * speed) % loopHeight);
        currentYRef.current = y;
        strip.style.transform = `translate3d(0, ${y}px, 0)`;
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);

      return () => {
        cancelAnimationFrame(rafRef.current);
        clearTimers();
      };
    }

    if (state === "stopping") {
      cancelAnimationFrame(rafRef.current);

      const centerOffset = itemHeight;
      const baseLandingY = -(winIndex * itemHeight) + centerOffset;
      const EXTRA_LOOPS = 1;
      const startY = currentYRef.current;
      let target = baseLandingY;
      while (target >= startY - 1) {
        target -= loopHeight;
      }
      target -= loopHeight * EXTRA_LOOPS;
      // Strip index whose center lines up with the reel center when strip is at `target`.
      // item k is centered when target + k * itemHeight = centerOffset → k = (centerOffset - target) / itemHeight
      const landedIndex = Math.round((centerOffset - target) / itemHeight);

      // Drive the deceleration with rAF using a custom curve whose initial
      // velocity matches the spin velocity — no jump, no speed-up.
      strip.style.transition = "none";
      const spinSpeed = (ITEMS_PER_SFX_LOOP * itemHeight) / SFX_LOOP_MS; // px/ms
      const distance = startY - target; // positive
      const duration = STOP_DURATION_MS;
      // For the custom easing to start at exactly spinSpeed, the derivative at
      // t=0 must equal spinSpeed / (distance / duration). We use a quadratic
      // ease-out: progress(t) = 1 - (1-t)^2, whose derivative at t=0 is 2.
      // So we scale time so the initial velocity matches the spin.
      // f(t) = 1 - (1 - t)^p  with p chosen so p = initialVelocity * duration / distance.
      const p = Math.max(2, (spinSpeed * duration) / distance);

      const start = performance.now();
      const decelTick = (now) => {
        const t = Math.min(1, (now - start) / duration);
        const progress = 1 - Math.pow(1 - t, p);
        const y = startY - distance * progress;
        currentYRef.current = y;
        strip.style.transform = `translate3d(0, ${y}px, 0)`;
        if (t < 1) {
          rafRef.current = requestAnimationFrame(decelTick);
        } else {
          strip.style.transform = `translate3d(0, ${target}px, 0)`;
          setWinningStripIndex(landedIndex);
          onLandedRef.current?.();
        }
      };
      rafRef.current = requestAnimationFrame(decelTick);

      return clearTimers;
    }
  }, [state, sequence, winIndex, itemHeight]);

  return (
    <div
      ref={reelRef}
      className={`relative h-full overflow-hidden bg-white ${
        reelIndex > 0 ? "border-l-[2px] border-[#C5C5C5]" : ""
      }`}
    >
      <div
        ref={stripRef}
        className="flex flex-col will-change-transform"
      >
        {[...sequence, ...sequence, ...sequence, ...sequence, ...sequence].map((src, i) => {
          const isWinningSlot = won && i === winningStripIndex;
          return (
            <div
              key={i}
              className="flex items-center justify-center p-[10px] box-border"
              style={{ height: itemHeight || undefined }}
            >
              <img
                src={src}
                alt="bag"
                draggable={false}
                className={`max-w-full max-h-full object-contain ${
                  isWinningSlot ? "animate-win-pulse landscape:animate-win-pulse-sm z-10 relative" : ""
                }`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const Scene1 = ({ onComplete }) => {
  const [reelStates, setReelStates] = useState(["spinning", "spinning", "spinning"]);
  const [won, setWon] = useState(false);
  const stoppingStartedRef = useRef(false);
  const winBagRef = useRef(BAGS[Math.floor(Math.random() * BAGS.length)]);
  const spinningAudioRef = useRef(null);
  const playWinSfx = useSound(winSfx, 0.8);

  useEffect(() => {
    const audio = new Audio(spinningSfx);
    audio.loop = true;
    audio.volume = 0.6;
    spinningAudioRef.current = audio;
    audio.play().catch(() => {});
    return () => {
      audio.pause();
      spinningAudioRef.current = null;
    };
  }, []);

  const setReelAt = (index, value) => {
    setReelStates((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const [tapped, setTapped] = useState(false);

  const handleTap = () => {
    if (stoppingStartedRef.current) return;
    stoppingStartedRef.current = true;
    setTapped(true);
    const audio = spinningAudioRef.current;
    if (audio && audio.paused) {
      audio.play().catch(() => {});
    }
    setReelAt(0, "stopping");
  };

  const handleLanded = useCallback((index) => {
    if (index < 2) {
      setReelAt(index + 1, "stopping");
    } else {
      spinningAudioRef.current?.pause();
      playWinSfx();
      setWon(true);
      setTimeout(() => {
        onComplete?.();
      }, 1500);
    }
  }, [onComplete, playWinSfx]);

  const handleCTA = (e) => {
    e.stopPropagation();
    const mraid = window.mraid || {};
    if (mraid.open && typeof mraid.open === "function") {
      mraid.open();
    } else {
      window.open();
    }
  };

  return (
    <div className="absolute inset-0 flex items-center justify-center select-none bg-white">
      {/* Portrait layout */}
      <div className="landscape:hidden w-full h-full bg-white px-[5vw] py-[2vh] flex flex-col items-center justify-between box-border max-w-[720px] mx-auto">
        <div className="flex flex-col items-center w-full">
          <img src={logo} alt="Nordace" className="h-[14%] w-auto mb-2" />
          <img
            src={topText}
            alt="Big Summer Sale"
            className="w-[82%] max-w-[360px] h-auto mb-[-1vh]"
          />
          <img
            src={promo}
            alt="Up to 50% off"
            className="w-[53%] max-w-[320px] h-auto"
          />
          <img
            src={guideText}
            alt="Tap to Stop"
            className="w-[46%] h-auto mt-[4vh] animate-guide-pulse"
          />
        </div>

        <div
          className="relative grid grid-cols-3 w-full bg-white flex-1 min-h-0 border-[2px] border-[#C5C5C5] cursor-pointer"
          style={{ boxShadow: "0px 4px 10.6px 0px #00000040" }}
          onClick={handleTap}
        >
          <Reel reelIndex={0} state={reelStates[0]} winBag={winBagRef.current} won={won} onLanded={() => handleLanded(0)} />
          <Reel reelIndex={1} state={reelStates[1]} winBag={winBagRef.current} won={won} onLanded={() => handleLanded(1)} />
          <Reel reelIndex={2} state={reelStates[2]} winBag={winBagRef.current} won={won} onLanded={() => handleLanded(2)} />
          {!tapped && (
            <img
              src={handCursor}
              alt=""
              draggable={false}
              className="pointer-events-none absolute left-1/2 top-1/2 w-[28%] max-w-[180px] h-auto animate-tap z-20 drop-shadow-[0_6px_10px_rgba(0,0,0,0.35)]"
            />
          )}
        </div>

        <div className="flex flex-col items-center w-full gap-[1.2vh]">
          <img
            src={bottomText}
            alt="Selling out fast"
            className="w-[78%] max-w-[340px] h-auto mt-[5vh] mb-[4vh]"
          />
          <button
            className="bg-transparent border-none p-0 cursor-pointer block w-[52%] max-w-[280px] animate-pulsing"
            onClick={handleCTA}
          >
            <img src={cta} alt="Shop Now" className="block w-full h-auto" />
          </button>
        </div>
      </div>

      {/* Landscape layout */}
      <div className="portrait:hidden w-full h-full bg-white px-[4vw] py-[3vh] flex flex-row items-stretch justify-center gap-[4vw] box-border max-w-[1400px] mx-auto">
        {/* Left column: guide text + slot machine */}
        <div className="flex flex-col items-center justify-center h-full flex-[1.1] min-w-0">
          <img
            src={guideText}
            alt="Tap to Stop"
            className="h-[6vh] w-auto animate-guide-pulse mb-[2vh]"
          />
          <div
            className="relative grid grid-cols-3 w-full bg-white flex-1 min-h-0 border-[2px] border-[#C5C5C5] cursor-pointer"
            style={{ boxShadow: "0px 4px 10.6px 0px #00000040" }}
            onClick={handleTap}
          >
            <Reel reelIndex={0} state={reelStates[0]} winBag={winBagRef.current} won={won} onLanded={() => handleLanded(0)} />
            <Reel reelIndex={1} state={reelStates[1]} winBag={winBagRef.current} won={won} onLanded={() => handleLanded(1)} />
            <Reel reelIndex={2} state={reelStates[2]} winBag={winBagRef.current} won={won} onLanded={() => handleLanded(2)} />
            {!tapped && (
              <img
                src={handCursor}
                alt=""
                draggable={false}
                className="pointer-events-none absolute left-1/2 top-1/2 h-[22vh] w-auto animate-tap z-20 drop-shadow-[0_6px_10px_rgba(0,0,0,0.35)]"
              />
            )}
          </div>
        </div>

        {/* Right column: logo, title, promo, bottom text, CTA */}
        <div className="flex flex-col items-center justify-center h-full flex-1 min-w-0 gap-[2vh]">
          <img src={logo} alt="Nordace" className="h-[4vh] w-auto" />
          <img
            src={topText}
            alt="Big Summer Sale"
            className="w-[90%] max-w-[360px] h-auto"
          />
          <img
            src={promo}
            alt="Up to 50% off"
            className="w-[80%] max-w-[320px] h-auto"
          />
          <img
            src={bottomText}
            alt="Selling out fast"
            className="w-[90%] max-w-[340px] h-auto mt-[2vh]"
          />
          <button
            className="bg-transparent border-none p-0 cursor-pointer block w-[60%] max-w-[260px] animate-pulsing"
            onClick={handleCTA}
          >
            <img src={cta} alt="Shop Now" className="block w-full h-auto" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Scene1;
