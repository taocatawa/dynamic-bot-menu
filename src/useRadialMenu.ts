import { useCallback, useEffect, useRef, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";

export type RadialTriggerHandlers = {
  onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerUp: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => void;
  onLostPointerCapture: () => void;
  onClick: (event: ReactMouseEvent<HTMLElement>) => void;
  onContextMenu: (event: ReactMouseEvent<HTMLElement>) => void;
  onDragStart: (event: React.DragEvent<HTMLElement>) => void;
};

type Options = {
  isOpen: boolean;
  openAt: () => void;
  close: () => void;
  run: (index: number) => void;
  activeIndex: number;
  itemCount: number;
  onActiveIndexChange?: (index: number) => void;
  onPrimaryClick?: () => void;
  onArmChange?: (arming: boolean) => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
  hitIndex?: (x: number, y: number) => number | null;
};

export function useRadialMenu(options: Options): RadialTriggerHandlers {
  const opts = useRef(options);
  opts.current = options;
  const pointerId = useRef<number | null>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const consumed = useRef(false);
  const dragged = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const clearTimer = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    opts.current.onArmChange?.(false);
  }, []);

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const o = opts.current;
      if (!event.isPrimary || o.isOpen || (event.pointerType === "mouse" && event.button !== 0)) return;
      pointerId.current = event.pointerId;
      origin.current = { x: event.clientX, y: event.clientY };
      consumed.current = false;
      dragged.current = false;
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        /* capture can be unavailable */
      }
      clearTimer();
      o.onArmChange?.(true);
      timer.current = window.setTimeout(() => {
        consumed.current = true;
        o.onArmChange?.(false);
        o.openAt();
      }, 480);
    },
    [clearTimer],
  );

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (pointerId.current !== event.pointerId) return;
      const o = opts.current;
      const start = origin.current;
      if (!o.isOpen && start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 14) {
        clearTimer();
        return;
      }
      if (o.isOpen && start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12) dragged.current = true;
      if (!o.isOpen) return;
      const byNode = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-radial-index]");
      const fromNode = byNode ? Number(byNode.dataset.radialIndex) : null;
      const index = fromNode != null && Number.isInteger(fromNode) ? fromNode : o.hitIndex?.(event.clientX, event.clientY);
      if (index != null && Number.isInteger(index)) o.onActiveIndexChange?.(index);
    },
    [clearTimer],
  );

  const onPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (pointerId.current !== event.pointerId) return;
      clearTimer();
      const o = opts.current;
      if (o.isOpen) {
        const byNode = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-radial-index]");
        const fromNode = byNode ? Number(byNode.dataset.radialIndex) : null;
        const index = fromNode != null && Number.isInteger(fromNode) ? fromNode : dragged.current ? o.hitIndex?.(event.clientX, event.clientY) : null;
        if (index != null && Number.isInteger(index) && (dragged.current || fromNode != null)) o.run(index);
      }
      pointerId.current = null;
      origin.current = null;
      if (consumed.current) window.setTimeout(() => {
        consumed.current = false;
      }, 0);
    },
    [clearTimer],
  );

  const onPointerCancel = useCallback(() => {
    clearTimer();
    pointerId.current = null;
    origin.current = null;
    if (opts.current.isOpen) opts.current.close();
  }, [clearTimer]);

  const onClick = useCallback((event: ReactMouseEvent<HTMLElement>) => {
    const o = opts.current;
    if (consumed.current) {
      event.preventDefault();
      event.stopPropagation();
      consumed.current = false;
      return;
    }
    if (o.isOpen) {
      o.close();
      return;
    }
    o.onPrimaryClick?.();
  }, []);

  const onContextMenu = useCallback(
    (event: ReactMouseEvent<HTMLElement>) => {
      event.preventDefault();
      event.stopPropagation();
      if (!opts.current.isOpen && !consumed.current) {
        clearTimer();
        opts.current.openAt();
      }
    },
    [clearTimer],
  );

  const onDragStart = useCallback((event: React.DragEvent<HTMLElement>) => event.preventDefault(), []);

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const o = opts.current;
      if (!o.isOpen) {
        if ((event.key === "Enter" || event.key === " ") && o.triggerRef?.current === document.activeElement) {
          event.preventDefault();
          o.openAt();
        }
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        o.close();
      } else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        const next = (o.activeIndex + 1) % Math.max(1, o.itemCount);
        o.onActiveIndexChange?.(next);
        document.querySelector<HTMLElement>(`[data-radial-index="${next}"]`)?.focus();
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        const next = (o.activeIndex + o.itemCount - 1) % Math.max(1, o.itemCount);
        o.onActiveIndexChange?.(next);
        document.querySelector<HTMLElement>(`[data-radial-index="${next}"]`)?.focus();
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        o.run(o.activeIndex);
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      clearTimer();
    };
  }, [clearTimer]);

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onLostPointerCapture: () => {
      if (pointerId.current !== null) onPointerCancel();
    },
    onClick,
    onContextMenu,
    onDragStart,
  };
}
