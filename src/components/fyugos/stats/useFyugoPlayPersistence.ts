"use client";

import * as React from "react";
import { usePlayerAuth } from "@/components/auth/PlayerAuthProvider";
import {
  FYUDEE_HISTORY_PAGE_SIZE,
  type FyudeeGoHistoryDto,
  type FyudeeGoStatsDto,
  type FyudeeHistoryApiResponse,
  type FyudeeStatsApiErrorResponse,
  type FyudeeStatsApiResponse,
  type PlayableFyugoId,
  type PlayCompletionResponse,
  type PlaySessionStartResponse,
} from "@/types/fyudee-stats";

export type FyugoViewMode = "game" | "stats" | "history";
export type AsyncLoadStatus = "idle" | "loading" | "ready" | "error";

export type PlayRecordingState =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "saved"; duplicate: boolean }
  | { status: "error"; message: string };

export function useFyugoPlayPersistence(fyugoId: PlayableFyugoId) {
  const { authMode, fyudee, csrfToken, signIn } = usePlayerAuth();
  const activeFyudeeId = authMode === "authenticated" && fyudee ? fyudee.yvUserId : null;

  const [view, setView] = React.useState<FyugoViewMode>("game");
  const [statsStatus, setStatsStatus] = React.useState<AsyncLoadStatus>("idle");
  const [stats, setStats] = React.useState<FyudeeGoStatsDto | null>(null);
  const [statsError, setStatsError] = React.useState<string | null>(null);

  const [historyStatus, setHistoryStatus] = React.useState<AsyncLoadStatus>("idle");
  const [historyItems, setHistoryItems] = React.useState<FyudeeGoHistoryDto[]>([]);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [hasMoreHistory, setHasMoreHistory] = React.useState(false);
  const [isLoadingMoreHistory, setIsLoadingMoreHistory] = React.useState(false);
  const [historyError, setHistoryError] = React.useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = React.useState<string | null>(null);

  const [recordingState, setRecordingState] = React.useState<PlayRecordingState>({
    status: "idle",
  });

  const ownerKey = `${fyugoId}::${activeFyudeeId ?? "guest"}`;
  const [prevOwnerKey, setPrevOwnerKey] = React.useState(ownerKey);

  if (ownerKey !== prevOwnerKey) {
    setPrevOwnerKey(ownerKey);
    setStatsStatus("idle");
    setStats(null);
    setStatsError(null);
    setHistoryStatus("idle");
    setHistoryItems([]);
    setNextCursor(null);
    setHasMoreHistory(false);
    setIsLoadingMoreHistory(false);
    setHistoryError(null);
    setLoadMoreError(null);
    setRecordingState({ status: "idle" });
  }

  const playSessionsRef = React.useRef<Map<string, Promise<PlaySessionStartResponse | null>>>(
    new Map(),
  );
  const submittedRoundsRef = React.useRef<Set<string>>(new Set());
  const historyNeedsRefreshRef = React.useRef(false);
  const activeFyudeeIdRef = React.useRef<string | null>(activeFyudeeId);

  // Sync ref and clear per-round caches whenever the signed-in Fyudee changes or signs out.
  React.useEffect(() => {
    activeFyudeeIdRef.current = activeFyudeeId;
    playSessionsRef.current.clear();
    submittedRoundsRef.current.clear();
    historyNeedsRefreshRef.current = false;
  }, [activeFyudeeId, fyugoId]);

  const startRoundSession = React.useCallback(
    (roundKey: string): Promise<PlaySessionStartResponse | null> => {
      if (!activeFyudeeId) {
        return Promise.resolve(null);
      }

      const existing = playSessionsRef.current.get(roundKey);
      if (existing) {
        return existing;
      }

      const capturedUserId = activeFyudeeId;
      const promise = (async () => {
        try {
          const headers: Record<string, string> = {
            "Content-Type": "application/json",
          };
          if (csrfToken) {
            headers["x-fyuni-csrf"] = csrfToken;
          }

          const response = await fetch(`/api/fyugos/${fyugoId}/plays/start`, {
            method: "POST",
            headers,
            body: JSON.stringify({}),
          });
          if (!response.ok) {
            return null;
          }
          const payload = (await response.json()) as PlaySessionStartResponse;
          if (activeFyudeeIdRef.current !== capturedUserId) {
            return null;
          }
          return payload;
        } catch {
          return null;
        }
      })();

      playSessionsRef.current.set(roundKey, promise);
      return promise;
    },
    [activeFyudeeId, csrfToken, fyugoId],
  );

  const submitCompletedRound = React.useCallback(
    async (roundKey: string, data: unknown): Promise<void> => {
      if (!activeFyudeeId) {
        return;
      }
      if (submittedRoundsRef.current.has(roundKey)) {
        return;
      }
      submittedRoundsRef.current.add(roundKey);

      const capturedUserId = activeFyudeeId;
      setRecordingState({ status: "saving" });

      try {
        const sessionInfo = await startRoundSession(roundKey);
        if (!sessionInfo || activeFyudeeIdRef.current !== capturedUserId) {
          setRecordingState({
            status: "error",
            message: "Unable to establish a server play session for recording.",
          });
          return;
        }

        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (csrfToken) {
          headers["x-fyuni-csrf"] = csrfToken;
        }

        const response = await fetch(`/api/fyugos/${fyugoId}/plays/complete`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            playToken: sessionInfo.playToken,
            data,
          }),
        });

        if (activeFyudeeIdRef.current !== capturedUserId) {
          return;
        }

        if (!response.ok) {
          let message = "Could not save this play to your Fyudee record.";
          try {
            const errPayload = (await response.json()) as FyudeeStatsApiErrorResponse;
            if (errPayload.message) {
              message = errPayload.message;
            }
          } catch {
            // Keep default safe message
          }
          setRecordingState({ status: "error", message });
          return;
        }

        const payload = (await response.json()) as PlayCompletionResponse;
        setStats(payload.stats);
        setStatsStatus("ready");
        setStatsError(null);
        historyNeedsRefreshRef.current = true;
        setRecordingState({ status: "saved", duplicate: payload.duplicate });
      } catch {
        if (activeFyudeeIdRef.current === capturedUserId) {
          setRecordingState({
            status: "error",
            message: "Network error while saving your Fyudee play.",
          });
        }
      }
    },
    [activeFyudeeId, csrfToken, fyugoId, startRoundSession],
  );

  const fetchStats = React.useCallback(async () => {
    if (!activeFyudeeId) {
      return;
    }

    const capturedUserId = activeFyudeeId;
    setStatsStatus("loading");
    setStatsError(null);

    try {
      const response = await fetch(`/api/fyugos/${fyugoId}/stats`, {
        method: "GET",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });

      if (activeFyudeeIdRef.current !== capturedUserId) {
        return;
      }

      if (!response.ok) {
        let message = "Unable to load your statistics right now.";
        try {
          const errPayload = (await response.json()) as FyudeeStatsApiErrorResponse;
          if (errPayload.message) {
            message = errPayload.message;
          }
        } catch {
          // Ignore parse failure
        }
        setStatsStatus("error");
        setStatsError(message);
        return;
      }

      const payload = (await response.json()) as FyudeeStatsApiResponse;
      setStats(payload.stats);
      setStatsStatus("ready");
    } catch {
      if (activeFyudeeIdRef.current === capturedUserId) {
        setStatsStatus("error");
        setStatsError("Unable to reach the statistics service. Please retry.");
      }
    }
  }, [activeFyudeeId, fyugoId]);

  const loadInitialHistory = React.useCallback(async () => {
    if (!activeFyudeeId) {
      return;
    }

    const capturedUserId = activeFyudeeId;
    setHistoryStatus("loading");
    setHistoryError(null);
    setLoadMoreError(null);

    try {
      const response = await fetch(
        `/api/fyugos/${fyugoId}/history?limit=${FYUDEE_HISTORY_PAGE_SIZE}`,
        {
          method: "GET",
          cache: "no-store",
          headers: { Accept: "application/json" },
        },
      );

      if (activeFyudeeIdRef.current !== capturedUserId) {
        return;
      }

      if (!response.ok) {
        let message = "Unable to load gameplay history right now.";
        try {
          const errPayload = (await response.json()) as FyudeeStatsApiErrorResponse;
          if (errPayload.message) {
            message = errPayload.message;
          }
        } catch {
          // Ignore parse failure
        }
        setHistoryStatus("error");
        setHistoryError(message);
        return;
      }

      const payload = (await response.json()) as FyudeeHistoryApiResponse;
      setHistoryItems(payload.items);
      setNextCursor(payload.nextCursor);
      setHasMoreHistory(payload.hasMore);
      setHistoryStatus("ready");
      historyNeedsRefreshRef.current = false;
    } catch {
      if (activeFyudeeIdRef.current === capturedUserId) {
        setHistoryStatus("error");
        setHistoryError("Unable to reach the history service. Please retry.");
      }
    }
  }, [activeFyudeeId, fyugoId]);

  const loadMoreHistory = React.useCallback(async () => {
    if (!activeFyudeeId || !nextCursor || isLoadingMoreHistory) {
      return;
    }

    const capturedUserId = activeFyudeeId;
    setIsLoadingMoreHistory(true);
    setLoadMoreError(null);

    try {
      const response = await fetch(
        `/api/fyugos/${fyugoId}/history?limit=${FYUDEE_HISTORY_PAGE_SIZE}&cursor=${encodeURIComponent(nextCursor)}`,
        {
          method: "GET",
          cache: "no-store",
          headers: { Accept: "application/json" },
        },
      );

      if (activeFyudeeIdRef.current !== capturedUserId) {
        return;
      }

      if (!response.ok) {
        let message = "Failed to load more history records.";
        try {
          const errPayload = (await response.json()) as FyudeeStatsApiErrorResponse;
          if (errPayload.message) {
            message = errPayload.message;
          }
        } catch {
          // Ignore parse failure
        }
        setLoadMoreError(message);
        return;
      }

      const payload = (await response.json()) as FyudeeHistoryApiResponse;
      setHistoryItems((prev) => {
        const seenIds = new Set(prev.map((item) => item.playId));
        const freshItems = payload.items.filter((item) => !seenIds.has(item.playId));
        return [...prev, ...freshItems];
      });
      setNextCursor(payload.nextCursor);
      setHasMoreHistory(payload.hasMore);
    } catch {
      if (activeFyudeeIdRef.current === capturedUserId) {
        setLoadMoreError("Network error while loading additional history.");
      }
    } finally {
      if (activeFyudeeIdRef.current === capturedUserId) {
        setIsLoadingMoreHistory(false);
      }
    }
  }, [activeFyudeeId, fyugoId, isLoadingMoreHistory, nextCursor]);

  const openStats = React.useCallback(() => {
    setView("stats");
    if (activeFyudeeId && statsStatus !== "loading") {
      void fetchStats();
    }
  }, [activeFyudeeId, fetchStats, statsStatus]);

  const openGame = React.useCallback(() => {
    setView("game");
  }, []);

  const toggleStats = React.useCallback(() => {
    setView((prev) => {
      if (prev === "game") {
        if (activeFyudeeId && statsStatus !== "loading") {
          void fetchStats();
        }
        return "stats";
      }
      return "game";
    });
  }, [activeFyudeeId, fetchStats, statsStatus]);

  const openHistory = React.useCallback(() => {
    setView("history");
    if (
      activeFyudeeId &&
      historyStatus !== "loading" &&
      (historyStatus === "idle" || historyStatus === "error" || historyNeedsRefreshRef.current)
    ) {
      void loadInitialHistory();
    }
  }, [activeFyudeeId, historyStatus, loadInitialHistory]);

  const closeHistory = React.useCallback(() => {
    setView("stats");
  }, []);

  return {
    authMode,
    fyudee,
    signIn,
    view,
    statsStatus,
    stats,
    statsError,
    historyStatus,
    historyItems,
    hasMoreHistory,
    isLoadingMoreHistory,
    historyError,
    loadMoreError,
    recordingState,
    startRoundSession,
    submitCompletedRound,
    openStats,
    openGame,
    toggleStats,
    openHistory,
    closeHistory,
    retryStats: fetchStats,
    loadMoreHistory,
    retryHistory: loadInitialHistory,
  };
}
