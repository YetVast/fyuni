"use client";

import { Dialog } from "@base-ui/react/dialog";
import { AlertTriangle } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";
import { Button } from "@/components/ui/button";

interface FyugoExitGuardContextValue {
  setActive: (active: boolean) => void;
}

const FyugoExitGuardContext = React.createContext<FyugoExitGuardContextValue>({
  setActive: () => {},
});

/**
 * Registers whether the currently mounted Fyugo has active gameplay that should prompt
 * before navigating away via platform links or browser back.
 */
export function useFyugoExitGuard(isActive: boolean): void {
  const { setActive } = React.useContext(FyugoExitGuardContext);

  React.useEffect(() => {
    setActive(isActive);
    return () => {
      setActive(false);
    };
  }, [isActive, setActive]);
}

type PendingNavigation = { type: "href"; href: string } | { type: "back" };

function resolveInternalPathname(href: string): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const parsed = new URL(href, window.location.origin);
    if (parsed.origin !== window.location.origin) {
      return null;
    }
    return parsed.pathname;
  } catch {
    return null;
  }
}

export interface FyugoExitGuardProviderProps {
  children: React.ReactNode;
}

/**
 * Platform-level navigation guard wrapping layout chrome and page content.
 * Intercepts internal exit navigations and browser back when an active Fyugo is registered.
 */
export function FyugoExitGuardProvider({ children }: FyugoExitGuardProviderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [guardActive, setGuardActive] = React.useState(false);
  const [pendingNav, setPendingNav] = React.useState<PendingNavigation | null>(null);
  const bypassRef = React.useRef(false);
  const sentinelPushedRef = React.useRef(false);

  const [prevPathname, setPrevPathname] = React.useState(pathname);

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    if (pendingNav !== null) {
      setPendingNav(null);
    }
  }

  const setActive = React.useCallback((active: boolean) => {
    setGuardActive(active);
    if (!active) {
      setPendingNav(null);
    }
  }, []);

  const contextValue = React.useMemo(() => ({ setActive }), [setActive]);

  // Reset bypass and sentinel flags whenever pathname changes cleanly
  React.useEffect(() => {
    bypassRef.current = false;
    sentinelPushedRef.current = false;
  }, [pathname]);

  // Manage a single non-trapping history sentinel for browser Back interception while active
  React.useEffect(() => {
    if (!guardActive || typeof window === "undefined") {
      return;
    }

    if (!sentinelPushedRef.current) {
      try {
        window.history.pushState({ fyuniExitGuard: true }, "", window.location.href);
        sentinelPushedRef.current = true;
      } catch {
        // Ignore restricted history APIs
      }
    }

    const handlePopState = () => {
      if (bypassRef.current) {
        return;
      }
      if (!guardActive) {
        return;
      }
      try {
        window.history.pushState({ fyuniExitGuard: true }, "", window.location.href);
        sentinelPushedRef.current = true;
      } catch {
        // Ignore restricted history APIs
      }
      setPendingNav({ type: "back" });
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [guardActive]);

  const handleClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!guardActive || bypassRef.current) {
      return;
    }
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const target = event.target instanceof Element ? event.target : null;
    const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
    if (!anchor) {
      return;
    }

    if (anchor.target === "_blank" || anchor.hasAttribute("download")) {
      return;
    }

    const rawHref = anchor.getAttribute("href");
    if (!rawHref || rawHref.startsWith("#")) {
      return;
    }

    const targetPath = resolveInternalPathname(rawHref);
    if (targetPath === null) {
      // External link leaving the Fyugo
      event.preventDefault();
      setPendingNav({ type: "href", href: rawHref });
      return;
    }

    if (targetPath === pathname) {
      // Staying on the same Fyugo route — do not prompt
      return;
    }

    event.preventDefault();
    setPendingNav({ type: "href", href: rawHref });
  };

  const handleStay = () => {
    setPendingNav(null);
  };

  const handleExitFyugo = () => {
    const target = pendingNav;
    if (!target) {
      return;
    }
    bypassRef.current = true;
    setPendingNav(null);
    setGuardActive(false);

    if (target.type === "back") {
      if (typeof window !== "undefined") {
        window.history.go(sentinelPushedRef.current ? -2 : -1);
      } else {
        router.back();
      }
      return;
    }

    router.push(target.href);
  };

  return (
    <FyugoExitGuardContext.Provider value={contextValue}>
      <div onClickCapture={handleClickCapture} className="flex min-h-screen flex-col">
        {children}
      </div>

      <Dialog.Root
        open={pendingNav !== null}
        onOpenChange={(open) => {
          if (!open) {
            handleStay();
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-[1px]" />
          <Dialog.Popup
            role="alertdialog"
            className="fixed top-1/2 left-1/2 z-[70] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius)] border border-brand-border bg-card p-5 text-card-foreground shadow-xl"
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius)] border border-warning/40 bg-warning/15 text-warning">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <Dialog.Title className="text-base font-semibold text-foreground">
                  Leave this Fyugo?
                </Dialog.Title>
                <Dialog.Description className="text-xs leading-relaxed text-muted-foreground">
                  Your current progress may be lost if you leave.
                </Dialog.Description>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={handleStay}>
                Stay
              </Button>
              <Button type="button" variant="primary" size="sm" onClick={handleExitFyugo}>
                Exit Fyugo
              </Button>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </FyugoExitGuardContext.Provider>
  );
}
