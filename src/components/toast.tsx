"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { IconCheck, IconX } from "./icons";
import { cn } from "@/lib/utils";

type Toast = { id: number; body: string; kind: "ok" | "info" | "error" };

const ToastCtx = createContext<{ push: (body: string, kind?: Toast["kind"]) => void }>({
  push: () => {},
});

export function useToast() {
  return useContext(ToastCtx);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);

  const push = useCallback((body: string, kind: Toast["kind"] = "ok") => {
    const id = ++seq.current;
    setToasts((t) => [...t, { id, body, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }, []);

  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 items-end"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "rise flex items-center gap-2.5 rounded-[10px] border px-4 py-2.5 text-sm font-semibold shadow-[var(--shadow-card)]",
              t.kind === "error"
                ? "bg-bad text-white border-bad"
                : "bg-surface text-ink border-border"
            )}
          >
            {t.kind !== "error" && (
              <span className="text-ok">
                <IconCheck width={16} height={16} />
              </span>
            )}
            {t.kind === "error" && (
              <span className="text-white/90">
                <IconX width={16} height={16} />
              </span>
            )}
            {t.body}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
