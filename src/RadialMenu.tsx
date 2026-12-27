import { createPortal } from "react-dom";
import type { ReactNode } from "react";
import type { RadialLayout } from "./geometry";

export type RadialAction = {
  id: string;
  label: string;
  icon: ReactNode;
  run: () => void;
};

type Props = {
  actions: RadialAction[];
  layout: RadialLayout;
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  onRun: (index: number) => void;
  onClose: () => void;
};

export function RadialMenu({ actions, layout, activeIndex, onActiveIndexChange, onRun, onClose }: Props) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <>
      <div className="radial-backdrop" onPointerDown={(event) => { event.preventDefault(); onClose(); }} />
      <div className="radial-menu" role="menu" aria-label="快捷操作" data-presentation={layout.presentation}>
        {layout.items.map((item) => {
          const action = actions[item.index];
          if (!action) return null;
          const selected = activeIndex === item.index;
          return (
            <button
              key={action.id}
              type="button"
              role="menuitem"
              className={`radial-btn glass glass-sheen${selected ? " is-active" : ""}`}
              data-radial-index={item.index}
              aria-label={action.label}
              aria-current={selected ? "true" : undefined}
              style={{
                left: item.button.x,
                top: item.button.y,
                width: layout.button,
                height: layout.button,
                animationDelay: `${Math.min(item.index * 36, 160)}ms`,
              }}
              onPointerEnter={() => onActiveIndexChange(item.index)}
              onContextMenu={(event) => event.preventDefault()}
              onClick={(event) => {
                event.stopPropagation();
                onRun(item.index);
              }}
            >
              {action.icon}
            </button>
          );
        })}
        {layout.items.map((item) => {
          const action = actions[item.index];
          if (!action || !item.label) return null;
          const selected = activeIndex === item.index;
          return (
            <div
              key={`${action.id}-label`}
              className={`radial-label${selected ? " is-active" : ""}${layout.presentation === "list" ? " is-list" : ""}`}
              style={{ left: item.label.x, top: item.label.y, width: item.label.w, minHeight: item.label.h }}
              aria-hidden="true"
            >
              {action.label}
            </div>
          );
        })}
      </div>
    </>,
    document.body,
  );
}
