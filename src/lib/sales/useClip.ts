"use client";

import { useEffect, useRef, useState } from "react";

/** Every recording on the page, so that starting one pauses the others. */
const players = new Set<HTMLAudioElement>();

/** Register a recording: when it starts, every other one pauses. Returns the undo. */
export function playAlone(audio: HTMLAudioElement) {
  const onPlay = () => players.forEach((a) => a !== audio && a.pause());
  players.add(audio);
  audio.addEventListener("play", onPlay);
  return () => {
    players.delete(audio);
    audio.removeEventListener("play", onPlay);
  };
}

/**
 * A recording that a button plays and pauses. Render `<audio ref={ref} src={…} preload="none" />`: nothing loads or
 * plays until toggle() runs from a click, and `playing` says when to animate.
 */
export function useClip() {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const a = ref.current;
    if (!a) return;
    const on = () => setPlaying(true);
    const off = () => setPlaying(false);
    a.addEventListener("play", on);
    a.addEventListener("pause", off);
    a.addEventListener("ended", off);
    const alone = playAlone(a);
    return () => {
      a.pause();
      a.removeEventListener("play", on);
      a.removeEventListener("pause", off);
      a.removeEventListener("ended", off);
      alone();
    };
  }, []);

  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => setPlaying(false));
    else a.pause();
  };

  return { ref, playing, toggle };
}
