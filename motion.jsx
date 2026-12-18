import React, { useLayoutEffect, useRef } from "react";
import {
  motion,
  useDragControls,
  useIsPresent,
  useReducedMotion,
} from "motion/react";
import { flushSync } from "react-dom";
import Brand from "./brand";

export const settle = {
  type: "spring",
  stiffness: 410,
  damping: 35,
  mass: 0.87,
};
export function changeTheme(event, dark, setDark) {
  const root = document.documentElement;
  const theme = dark ? "light" : "dark";
  localStorage.setItem("hoppr-theme", theme);
  const change = () => {
    root.dataset.theme = theme;
    setDark(!dark);
  };
  if (
    !document.startViewTransition ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return change();
  const rect = event.currentTarget.getBoundingClientRect();
  const x = rect.left + rect.width / 2,
    y = rect.top + rect.height / 2;
  root.style.setProperty("--theme-center", x + "px " + y + "px");
  document.startViewTransition(() => flushSync(change));
}
export function Loading({ error }) {
  return (
    <div className="loading" role="status">
      <div className="logo">
        <Brand />
      </div>
      {error || <div className="track" />}
    </div>
  );
}
export function Panel({ name, close, children }) {
  const mobile = matchMedia("(max-width:710px)").matches;
  const controls = useDragControls();
  const reduced = useReducedMotion();
  const visible = useIsPresent();
  const ref = useRef(null);
  useLayoutEffect(() => {
    const trigger = document.activeElement;
    const panel = ref.current;
    panel.focus({ preventScroll: true });
    return () => trigger?.focus({ preventScroll: true });
  }, []);
  useLayoutEffect(() => {
    ref.current.scrollTop = 0;
    if (!ref.current.contains(document.activeElement))
      ref.current.focus({ preventScroll: true });
  }, [name]);
  function trap(e) {
    if (e.key !== "Tab") return;
    const items = ref.current.querySelectorAll(
      "button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled)",
    );
    const first = items[0],
      last = items[items.length - 1];
    if (
      e.shiftKey &&
      (document.activeElement === first ||
        document.activeElement === ref.current)
    ) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  }
  return (
    <motion.div
      className="shade"
      inert={!visible}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.18 }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <motion.div
        className="dialog"
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={name}
        tabIndex={-1}
        onKeyDown={trap}
        initial={
          reduced
            ? false
            : { y: mobile ? "100%" : 22, scale: mobile ? 1 : 0.97 }
        }
        animate={{ y: 0, scale: 1 }}
        transition={settle}
        exit={
          reduced
            ? {}
            : {
                y: mobile ? "70%" : 12,
                scale: mobile ? 1 : 0.98,
                transition: { duration: 0.18, ease: "easeIn" },
              }
        }
        drag={mobile ? "y" : false}
        dragListener={false}
        dragControls={controls}
        dragMomentum={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.8 }}
        onDragEnd={(_, info) => {
          if (
            info.offset.y > 105 ||
            (info.velocity.y > 600 && info.offset.y > 24)
          )
            close();
        }}
      >
        <div
          className="grip"
          onPointerDown={(e) => controls.start(e)}
          aria-hidden="true"
        />
        <div key={name} className="panelContent">
          {children}
        </div>
      </motion.div>
    </motion.div>
  );
}
