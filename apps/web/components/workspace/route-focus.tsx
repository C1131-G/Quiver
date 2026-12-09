"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export const MAIN_CONTENT_ID = "main-content";

/** The hard-load reveal (globals.css) is over by then; set on <html>. */
const REVEAL_DONE_ATTRIBUTE = "data-reveal-done";
const REVEAL_WINDOW_MS = 800;

/**
 * A soft navigation replaces the page without moving focus, so screen reader
 * and keyboard users stay wherever they were. Moving focus to the new main
 * region makes the destination announce itself and puts Tab at the top of it.
 */
export const RouteFocus = () => {
  const pathname = usePathname();
  const previousPathname = useRef("");

  const focusMainOnRouteChange = () => {
    const previous = previousPathname.current;
    previousPathname.current = pathname;

    if (!previous || previous === pathname) {
      return;
    }

    // A soft navigation never replays the load reveal.
    document.documentElement.setAttribute(REVEAL_DONE_ATTRIBUTE, "");

    const main = document.querySelector(`#${MAIN_CONTENT_ID}`);
    if (main instanceof HTMLElement) {
      main.focus();
    }
  };
  useEffect(focusMainOnRouteChange, [pathname]);

  // The reveal plays once per hard load; after it, remounted pages stay still.
  useEffect(() => {
    const timer = setTimeout(
      () => document.documentElement.setAttribute(REVEAL_DONE_ATTRIBUTE, ""),
      REVEAL_WINDOW_MS
    );
    return () => clearTimeout(timer);
  }, []);

  return null;
};
