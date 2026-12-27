import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "@bot-avatar/core";
import { Segmented, SliderField, SwitchField } from "./LiquidControls";
import { RadialMenu, type RadialAction } from "./RadialMenu";
import { auditLayout, layoutRadial, pickItem, type Box } from "./geometry";
import { ArrowUp, Link2, Search, Sparkles, X } from "./icons";
import { useRadialMenu } from "./useRadialMenu";
import "./styles.css";

const SENTENCES = [
  "长按约 480 毫秒后松手，菜单会留在原地，再拖过去。",
  "拖动时按角度吸附，不必正好点中那个小圆。",
  "液态玻璃分成阴影、模糊提亮、折射边和高光。",
  "标签先让开按钮和屏幕边缘，再彼此让开。",
  "复制链接会把本页地址放进剪贴板。",
  "回到顶部只滚动页面，不会盖住正文。",
];

type LogItem = { id: string; title: string; at: number };

function readBox(el: HTMLElement | null): Box | null {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return null;
  if (rect.bottom < 0 || rect.top > window.innerHeight) return null;
  return { x: rect.left, y: rect.top, w: rect.width, h: rect.height };
}

function clock(at: number) {
  return new Date(at).toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function App() {
  const botRef = useRef<HTMLButtonElement>(null);
  const mastRef = useRef<HTMLElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLElement>(null);
  const toastRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [center, setCenter] = useState<{ x: number; y: number } | null>(null);
  const [active, setActive] = useState(0);
  const [labelMode, setLabelMode] = useState<"active" | "all">("all");
  const [radius, setRadius] = useState(148);
  const [night, setNight] = useState(false);
  const [tab, setTab] = useState<"stage" | "log">("stage");
  const [log, setLog] = useState<LogItem[]>([]);
  const [dialog, setDialog] = useState<"search" | "ai" | null>(null);
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [hint, setHint] = useState("长按约半秒，或单击右键展开。");
  const [arming, setArming] = useState(false);
  const [viewport, setViewport] = useState({ w: 390, h: 800 });
  const [obstacles, setObstacles] = useState<Box[]>([]);

  const push = (title: string) => {
    setLog((items) => [{ id: crypto.randomUUID(), title, at: Date.now() }, ...items].slice(0, 8));
  };

  const closeMenu = (restore: boolean) => {
    setCenter(null);
    if (restore) botRef.current?.focus({ preventScroll: true });
  };

  const actions: RadialAction[] = [
    {
      id: "search",
      label: "搜索项目",
      icon: <Search strokeWidth={1.7} />,
      run: () => {
        push("搜索项目");
        setQuery("");
        setDialog("search");
      },
    },
    {
      id: "ai-search",
      label: "AI 搜索本页",
      icon: <Sparkles strokeWidth={1.7} />,
      run: () => {
        push("AI 搜索本页");
        setDialog("ai");
      },
    },
    {
      id: "top",
      label: "回到顶部",
      icon: <ArrowUp strokeWidth={1.7} />,
      run: () => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        push("回到顶部");
        setToast("已回到顶部");
      },
    },
    {
      id: "copy",
      label: "复制链接",
      icon: <Link2 strokeWidth={1.7} />,
      run: () => {
        const text = window.location.href;
        const done = () => {
          push("复制链接");
          setToast("已复制页面链接");
        };
        if (navigator.clipboard?.writeText) {
          void navigator.clipboard.writeText(text).then(done).catch(() => setToast("复制没有成功"));
        } else setToast("复制没有成功");
      },
    },
  ];

  const layout = useMemo(() => {
    if (!center) return null;
    return layoutRadial({
      center,
      labels: actions.map((action, index) => (labelMode === "all" || index === active ? action.label : null)),
      radius,
      button: 56,
      viewport,
      obstacles,
    });
  }, [center, labelMode, active, radius, viewport, obstacles, actions]);

  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const centerRef = useRef(center);
  centerRef.current = center;

  useLayoutEffect(() => {
    const measure = () => {
      const next: Box[] = [];
      for (const el of [mastRef.current, dockRef.current, controlsRef.current, toastRef.current, botRef.current]) {
        const box = readBox(el);
        if (box) next.push(box);
      }
      setObstacles(next);
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const el of [mastRef.current, dockRef.current, controlsRef.current, toastRef.current, botRef.current]) {
      if (el) observer.observe(el);
    }
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [tab, toast, night, dialog]);

  useEffect(() => {
    document.documentElement.dataset.theme = night ? "night" : "day";
  }, [night]);

  useEffect(() => {
    if (!center) return;
    setHint("拖到一项后松开。方向键也能选，Esc 关闭。");
    const onScroll = () => setCenter(null);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [center]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (dialog && !el.open) el.showModal();
    if (!dialog && el.open) el.close();
    if (dialog === "search") inputRef.current?.focus();
  }, [dialog]);

  const openAt = () => {
    const rect = botRef.current?.getBoundingClientRect();
    if (!rect) return;
    setActive(0);
    setCenter({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  };

  const handlers = useRadialMenu({
    isOpen: Boolean(center),
    openAt,
    close: () => closeMenu(true),
    run: (index) => {
      closeMenu(false);
      actions[index]?.run();
    },
    activeIndex: active,
    itemCount: actions.length,
    onActiveIndexChange: setActive,
    onPrimaryClick: () => setHint("刚才是点按。请按住大约半秒，或单击右键。"),
    onArmChange: (next) => {
      setArming(next);
      if (next) setHint("继续按住，大约半秒后展开。");
    },
    triggerRef: botRef,
    hitIndex: (x, y) => {
      const current = layoutRef.current;
      const origin = centerRef.current;
      if (!current || !origin) return null;
      return pickItem(x, y, origin, current.items);
    },
  });

  const matches = SENTENCES.filter((line) => line.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <main className="stage">
      <header ref={mastRef}>
        <p className="eyebrow">Liquid glass</p>
        <h1>动态 Bot 菜单</h1>
        <p className="lead">长按右下角 Bot，拖到操作上松开。标签会自动让开，不会叠在一起。</p>
      </header>

      <div className="dock-wrap glass" ref={dockRef}>
        <Segmented
          quiet
          label="页面"
          value={tab}
          options={[
            { value: "stage", label: "舞台" },
            { value: "log", label: "记录" },
          ]}
          onChange={setTab}
        />
      </div>

      {tab === "stage" ? (
        <>
          <section className="panel glass" ref={controlsRef}>
            <p className="hint" aria-live="polite">{hint}</p>
            <div className="control-row">
              <span className="field-label">标签</span>
              <Segmented
                quiet
                label="标签"
                value={labelMode}
                options={[
                  { value: "active", label: "跟随选中" },
                  { value: "all", label: "全部展开" },
                ]}
                onChange={setLabelMode}
              />
            </div>
            <SliderField label="展开半径" min={112} max={168} step={4} value={radius} onChange={setRadius} />
            <SwitchField label="夜景" checked={night} onChange={setNight} />
          </section>
          <div className="fan-room" aria-hidden="true" />
          <section className="panel glass samples">
            <h2>示例句子</h2>
            <ul>
              {SENTENCES.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <section className="panel glass samples">
          <h2>动作记录</h2>
          {log.length === 0 ? <p className="log-empty">还没有动作。长按 Bot 试一次。</p> : null}
          {log.map((item) => (
            <div className="log-row" key={item.id}>
              <b>{item.title}</b>
              <time dateTime={new Date(item.at).toISOString()}>{clock(item.at)}</time>
            </div>
          ))}
        </section>
      )}

      <div className={`bot-host${arming ? " is-arming" : ""}${center ? " is-open" : ""}`}>
        <svg className="arm" viewBox="0 0 100 100" aria-hidden="true">
          <circle className="arm-track" cx="50" cy="50" r="42" />
          <circle className="arm-ring" cx="50" cy="50" r="42" />
        </svg>
        <button
          ref={botRef}
          type="button"
          className="bot-trigger"
          aria-label="Bot，长按并拖动选择快捷操作"
          aria-haspopup="menu"
          aria-expanded={Boolean(center)}
          {...handlers}
        >
          <img src="/avatar/nadeshiko-flat.webp" alt="" draggable={false} />
          {React.createElement("bot-avatar", {
            rig: "/avatar/nadeshiko.json",
            track: "page",
            idle: "0 -8",
            fallback: "/avatar/nadeshiko-flat.webp",
          })}
        </button>
      </div>

      <p className="sr-only" aria-live="polite">{center ? `当前${actions[active]?.label ?? ""}` : ""}</p>
      {toast ? <div ref={toastRef} className="toast glass">{toast}</div> : null}
      {center && layout ? (
        <RadialMenu
          actions={actions}
          layout={layout}
          activeIndex={active}
          onActiveIndexChange={setActive}
          onRun={(index) => {
            closeMenu(false);
            actions[index]?.run();
          }}
          onClose={() => closeMenu(true)}
        />
      ) : null}

      <dialog
        ref={dialogRef}
        className="sheet"
        onClose={() => {
          setDialog(null);
          botRef.current?.focus({ preventScroll: true });
        }}
      >
        <div className="sheet-head">
          <h2>{dialog === "ai" ? "AI 搜索本页" : "搜索项目"}</h2>
          <button type="button" className="icon-btn" aria-label="关闭" onClick={() => dialogRef.current?.close()}>
            <X strokeWidth={1.8} />
          </button>
        </div>
        <div className="sheet-body">
          {dialog === "ai" ? (
            <p className="sheet-note">这里只演示入口。真正的搜索要放在你的网站服务端，不要把密钥写进页面。</p>
          ) : (
            <>
              <input
                ref={inputRef}
                className="search"
                type="search"
                aria-label="搜索示例句子"
                placeholder="搜索示例句子"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {matches.length === 0 ? <p className="sheet-note">没有匹配的句子。</p> : null}
              <ul className="results">
                {matches.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      </dialog>
      {layout && center ? (
        <span className="sr-only" data-audit={auditLayout(layout, viewport, obstacles, layout.button).join(" ") || "ok"} />
      ) : null}
    </main>
  );
}

const root = document.getElementById("app");
if (!root) throw new Error("missing #app");
createRoot(root).render(<App />);
