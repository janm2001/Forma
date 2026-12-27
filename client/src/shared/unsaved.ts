import { useEffect } from "react";

export const confirmLeave = () => window.confirm("Leave without saving your changes?");

/** Asks before a reload or a link discards unsaved text. */
export function useUnsavedWarning(dirty: boolean, onLeave: () => void) {
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => event.preventDefault();
    function click(event: MouseEvent) {
      const anchor = (event.target as Element).closest?.<HTMLAnchorElement>("a[href]");
      if (!anchor || anchor.target === "_blank") return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
      if (confirmLeave()) return onLeave();
      event.preventDefault();
      event.stopPropagation();
    }
    window.addEventListener("beforeunload", unload);
    window.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      window.removeEventListener("click", click, true);
    };
  }, [dirty, onLeave]);
}
