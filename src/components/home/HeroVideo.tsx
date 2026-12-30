"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ListVideo, Pause, Play } from "lucide-react";
import Button from "@/components/ui/Button";
import { HERO_CLIPS } from "@/components/home/hero-clips";

type Props = {
  clips: string[];
};

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const MOBILE_MAX_WIDTH = 767;

const noopSubscribe = () => () => {};
const serverFalse = () => false;

function subscribeMotion(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
function motionAllowedSnapshot() {
  return !window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

type NetworkInfo = { saveData?: boolean; effectiveType?: string };
function videoAllowedSnapshot() {
  const conn = (navigator as Navigator & { connection?: NetworkInfo }).connection;
  if (conn?.saveData) return false;
  if (conn?.effectiveType === "2g" || conn?.effectiveType === "slow-2g") return false;
  return true;
}

type FailureState = { key: string; streak: number; failed: boolean };

export default function HeroVideo({ clips = HERO_CLIPS }: Partial<Props>) {
  const clipsKey = clips.join("|");

  const videoRef = useRef<HTMLVideoElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);

  const motionAllowed = useSyncExternalStore(subscribeMotion, motionAllowedSnapshot, serverFalse);
  const networkAllowed = useSyncExternalStore(noopSubscribe, videoAllowedSnapshot, serverFalse);

  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [clipListOpen, setClipListOpen] = useState(false);
  const [failureState, setFailureState] = useState<FailureState>({
    key: clipsKey,
    streak: 0,
    failed: false,
  });

  let failure = failureState;
  if (failureState.key !== clipsKey) {
    failure = { key: clipsKey, streak: 0, failed: false };
    setFailureState(failure);
  }

  const ioSupported = typeof IntersectionObserver !== "undefined";
  const inView = !ioSupported || visible;

  const safeIndex = index < clips.length ? index : 0;
  const current = clips[safeIndex];
  const enabled = motionAllowed && networkAllowed && !failure.failed && clips.length > 0;

  useEffect(() => {
    const el = anchorRef.current;
    if (!el || !enabled || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.25,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [enabled]);

  useEffect(() => {
    const onVisibilityChange = () => setPageHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (inView && !userPaused && !pageHidden) {
      v.play().catch((error: unknown) => {
        if ((error as { name?: string } | null)?.name === "NotAllowedError") {
          setFailureState((prev) => ({ ...prev, failed: true }));
        }
      });
    } else {
      v.pause();
    }
  }, [safeIndex, inView, userPaused, pageHidden, enabled]);

  function goTo(i: number) {
    if (i === safeIndex) return;
    setReady(false);
    setIndex(i);
  }

  function selectClip(i: number) {
    setFailureState((prev) => ({ ...prev, streak: 0 }));
    goTo(i);
  }

  function handleEnded() {
    goTo((safeIndex + 1) % clips.length);
  }

  function handleClipError() {
    const nextStreak = failure.streak + 1;
    if (nextStreak >= clips.length) {
      setFailureState({ ...failure, streak: nextStreak, failed: true });
      return;
    }
    setFailureState({ ...failure, streak: nextStreak });
    setReady(false);
    setIndex((safeIndex + 1) % clips.length);
  }

  if (!enabled) return null;

  const mobileMedia = `(max-width: ${MOBILE_MAX_WIDTH}px)`;

  return (
    <>
      <video
        key={safeIndex}
        ref={videoRef}
        muted
        playsInline
        preload="metadata"
        aria-hidden="true"
        loop={clips.length === 1}
        onPlaying={() => {
          setFailureState((prev) => ({ ...prev, streak: 0 }));
          setReady(true);
        }}
        onEnded={handleEnded}
        className={`absolute inset-0 -z-10 h-full w-full object-cover transition-opacity duration-700 ${
          ready ? "opacity-100" : "opacity-0"
        }`}
      >
        <source src={`/hero/${current}-m.webm`} type="video/webm" media={mobileMedia} />
        <source src={`/hero/${current}-m.mp4`} type="video/mp4" media={mobileMedia} />
        <source src={`/hero/${current}.webm`} type="video/webm" />
        <source src={`/hero/${current}.mp4`} type="video/mp4" onError={handleClipError} />
      </video>

      <div
        ref={anchorRef}
        onClick={(e) => {
          if (e.target === e.currentTarget) setClipListOpen((o) => !o);
        }}
        className="group absolute top-24 right-4 md:right-8 z-20 flex items-center rounded-full border border-white/25 bg-black/40 px-1 text-white backdrop-blur-md cursor-pointer"
      >
        <div
          id="hero-clip-list"
          className={`grid transition-[grid-template-columns,opacity,visibility] duration-300 ease-out motion-reduce:transition-none grid-cols-[0fr] opacity-0 invisible group-hover:grid-cols-[1fr] group-hover:opacity-100 group-hover:visible group-focus-within:grid-cols-[1fr] group-focus-within:opacity-100 group-focus-within:visible ${
            clipListOpen ? "grid-cols-[1fr] opacity-100 visible" : ""
          }`}
        >
          <div className="min-w-0 overflow-hidden">
            <div role="group" aria-label="Pilih klip video" className="flex items-center gap-1">
              {clips.map((_, i) => (
                <Button
                  key={i}
                  variant="secondary"
                  size="sm"
                  className="!text-white h-11 w-6 shrink-0 p-0 rounded-none border-0 bg-transparent shadow-none hover:bg-transparent"
                  aria-label={`Video ${i + 1} dari ${clips.length}`}
                  aria-current={i === safeIndex ? "true" : undefined}
                  onClick={() => selectClip(i)}
                >
                  <span
                    className={`block h-0.5 w-full bg-current transition-opacity ${
                      i === safeIndex ? "opacity-100" : "opacity-40"
                    }`}
                  />
                </Button>
              ))}
            </div>
          </div>
        </div>

        <Button
          variant="secondary"
          size="sm"
          className="!text-white h-11 w-11 p-0 rounded-none border-0 bg-transparent shadow-none hover:bg-transparent"
          aria-label="Pilih klip video"
          aria-expanded={clipListOpen}
          aria-controls="hero-clip-list"
          onClick={() => setClipListOpen((o) => !o)}
        >
          <ListVideo size={18} />
        </Button>

        <Button
          variant="secondary"
          size="sm"
          className="!text-white h-11 w-11 p-0 rounded-none border-0 bg-transparent shadow-none hover:bg-transparent"
          aria-label={userPaused ? "Putar video" : "Jeda video"}
          onClick={() => setUserPaused((p) => !p)}
        >
          {userPaused ? <Play size={18} /> : <Pause size={18} />}
        </Button>
      </div>
    </>
  );
}