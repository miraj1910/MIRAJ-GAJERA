"use client";

import { useEffect } from "react";

export function PointerEffects() {
  useEffect(() => {
    const root = document.documentElement;
    const finePointer = window.matchMedia("(pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (!finePointer.matches || reducedMotion.matches) return;

    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.3;
    let ringX = targetX;
    let ringY = targetY;
    let frame = 0;
    let active = false;

    function renderRing() {
      frame = 0;
      ringX += (targetX - ringX) * 0.18;
      ringY += (targetY - ringY) * 0.18;
      root.style.setProperty("--ring-x", `${ringX.toFixed(1)}px`);
      root.style.setProperty("--ring-y", `${ringY.toFixed(1)}px`);

      if (Math.abs(targetX - ringX) > 0.3 || Math.abs(targetY - ringY) > 0.3) {
        frame = window.requestAnimationFrame(renderRing);
      }
    }

    function scheduleRing() {
      if (!frame) frame = window.requestAnimationFrame(renderRing);
    }

    function handlePointerMove(event: PointerEvent) {
      if (event.pointerType === "touch") return;

      targetX = event.clientX;
      targetY = event.clientY;

      root.style.setProperty("--pointer-x", `${targetX.toFixed(1)}px`);
      root.style.setProperty("--pointer-y", `${targetY.toFixed(1)}px`);

      if (!active) {
        active = true;
        ringX = targetX;
        ringY = targetY;
        root.classList.add("has-pointer");
      }

      const target = event.target instanceof Element ? event.target : null;
      const isInteractive = Boolean(
        target?.closest("a, button, input, textarea, select, label, [data-pointer='hover']")
      );
      root.classList.toggle("pointer-on-link", isInteractive);

      const spotlightCard = target?.closest<HTMLElement>("[data-spotlight]");
      if (spotlightCard) {
        const rect = spotlightCard.getBoundingClientRect();
        spotlightCard.style.setProperty("--spot-x", `${(event.clientX - rect.left).toFixed(1)}px`);
        spotlightCard.style.setProperty("--spot-y", `${(event.clientY - rect.top).toFixed(1)}px`);
      }

      scheduleRing();
    }

    function handlePointerDown() {
      root.classList.add("pointer-down");
    }

    function handlePointerUp() {
      root.classList.remove("pointer-down");
    }

    function handleMouseLeave(event: MouseEvent) {
      if (event.relatedTarget) return;
      active = false;
      root.classList.remove("has-pointer", "pointer-on-link", "pointer-down");
    }

    function handleBlur() {
      active = false;
      root.classList.remove("has-pointer", "pointer-on-link", "pointer-down");
    }

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    window.addEventListener("blur", handleBlur);
    document.documentElement.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("blur", handleBlur);
      document.documentElement.removeEventListener("mouseleave", handleMouseLeave);
      root.classList.remove("has-pointer", "pointer-on-link", "pointer-down");
    };
  }, []);

  return (
    <>
      <div className="pointer-stage" aria-hidden="true">
        <div className="pointer-glow" />
        <div className="pointer-grid" />
      </div>
      <div className="pointer-ring" aria-hidden="true" />
    </>
  );
}
