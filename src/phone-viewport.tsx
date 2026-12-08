"use client";
import {useLayoutEffect, useRef, type ReactNode} from "react";

const screenWidth = 440;
const screenHeight = 956;

export default function PhoneViewport({children}: {children:ReactNode}) {
  const stage = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    function fit() {
      if (!el) return;
      const scale = Math.min(1, el.clientWidth / screenWidth, el.clientHeight / screenHeight);
      el.style.setProperty("--preview-scale", String(scale));
      el.dataset.fit = "true";
    }
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return <div className="deviceViewport" ref={stage}>{children}</div>;
}
