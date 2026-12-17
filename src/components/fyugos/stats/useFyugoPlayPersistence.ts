"use client";

import * as React from "react";
import { usePlayerAuth } from "@/components/auth/PlayerAuthProvider";
import {
  FYUDEE_HISTORY_PAGE_SIZE,
  type FyudeeGoHistoryDto,
  type FyudeeGoHistorySummaryDto,
  type FyudeeGoStatsDto,
  type FyudeeHistoryApiResponse,
  type FyudeeHistoryDetailApiResponse,
  type FyudeeStatsApiErrorResponse,
  type FyudeeStatsApiResponse,
  type PlayableFyugoId,
  type PlayCompletionResponse,
  type PlaySessionStartResponse,
} from "@/types/fyudee-stats";

export type FyugoViewMode = "game" | "stats" | "history";
export type AsyncLoadStatus = "idle" | "loading" | "ready" | "error";
export type HistoryDetailViewState = "list" | "loading-detail" | "detail" | "error";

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
  const [historyItems, setHistoryItems] = React.useState<FyudeeGoHistorySummaryDto[]>([]);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [hasMoreHistory, setHasMoreHistory] = React.useState(false);
  const [isLoadingMoreHistory, setIsLoadingMoreHistory] = React.useState(false);
  const [historyError, setHistoryError] = React.useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = React.useState<string | null>(null);

  const [historyDetailViewState, setHistoryDetailViewState] =
    React.useState<HistoryDetailViewState>("list");
  const [selectedHistoryId, setSelectedHistoryId] = React.useState<string | null>(null);
  const [selectedHistoryDetail, setSelectedHistoryDetail] =
    React.useState<FyudeeGoHistoryDto | null>(null);
  const [historyDetailError, setHistoryDetailError] = React.useState<string | null>(null);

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
    setHistoryDetailViewState("list");
    setSelectedHistoryId(null);
    setSelectedHistoryDetail(null);
    setHistoryDetailError(null);
    setRecordingState({ status: "idle" });
  }

  const playSessionsRef = React.useRef<Map<string, Promise<PlaySessionStartResponse | null>>>(
    new Map(),
  );
  const submittedRoundsRef = React.useRef<Set<string>>(new Set());
  const historyNeedsRefreshRef = React.useRef(false);
  const activeFyudeeIdRef = React.useRef<string | null>(activeFyudeeId);
  const historyDetailCacheRef = React.useRef<Map<string, FyudeeGoHistoryDto>>(new Map());
  const activeDetailRequestSeqRef = React.useRef(0);
  const activeSelectedHistoryIdRef = React.useRef<string | null>(null);
  const activeDetailStatusRef = React.useRef<HistoryDetailViewState>("list");

  // Sync ref and clear per-round caches whenever the signed-in Fyudee changes or signs out.
  React.useEffect(() => {
    activeFyudeeIdRef.current = activeFyudeeId;
    playSessionsRef.current.clear();
    submittedRoundsRef.current.clear();
    historyNeedsRefreshRef.current = false;
    historyDetailCacheRef.current.clear();
    activeDetailRequestSeqRef.current += 1;
    activeSelectedHistoryIdRef.current = null;
    activeDetailStatusRef.current = "list";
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
      historyDetailCacheRef.current.clear();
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
        const seenIds = new Set(prev.map((item) => item.historyId || item.playId));
        const freshItems = payload.items.filter(
          (item) => !seenIds.has(item.historyId || item.playId),
        );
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

  const resetHistoryDetail = React.useCallback(() => {
    activeDetailRequestSeqRef.current += 1;
    activeSelectedHistoryIdRef.current = null;
    activeDetailStatusRef.current = "list";
    setHistoryDetailViewState("list");
    setSelectedHistoryId(null);
    setSelectedHistoryDetail(null);
    setHistoryDetailError(null);
  }, []);

  const fetchHistoryDetail = React.useCallback(
    async (historyId: string, options: { forceRefresh?: boolean } = {}) => {
      if (!activeFyudeeId || !historyId.trim()) {
        return;
      }

      const normalizedId = historyId.trim();

      if (
        !options.forceRefresh &&
        activeSelectedHistoryIdRef.current === normalizedId &&
        (activeDetailStatusRef.current === "loading-detail" ||
          (activeDetailStatusRef.current === "detail" &&
            selectedHistoryDetail?.historyId === normalizedId))
      ) {
        return;
      }

      if (!options.forceRefresh) {
        const cached = historyDetailCacheRef.current.get(normalizedId);
        if (cached) {
          activeDetailRequestSeqRef.current += 1;
          activeSelectedHistoryIdRef.current = normalizedId;
          activeDetailStatusRef.current = "detail";
          setSelectedHistoryId(normalizedId);
          setSelectedHistoryDetail(cached);
          setHistoryDetailError(null);
          setHistoryDetailViewState("detail");
          return;
        }
      }

      activeDetailRequestSeqRef.current += 1;
      const requestSeq = activeDetailRequestSeqRef.current;
      activeSelectedHistoryIdRef.current = normalizedId;
      activeDetailStatusRef.current = "loading-detail";
      const capturedUserId = activeFyudeeId;

      setSelectedHistoryId(normalizedId);
      setHistoryDetailViewState("loading-detail");
      setHistoryDetailError(null);
      setSelectedHistoryDetail(null);

      try {
        const response = await fetch(
          `/api/fyugos/${fyugoId}/history/${encodeURIComponent(normalizedId)}`,
          {
            method: "GET",
            cache: "no-store",
            headers: { Accept: "application/json" },
          },
        );

        if (
          activeFyudeeIdRef.current !== capturedUserId ||
          activeDetailRequestSeqRef.current !== requestSeq
        ) {
          return;
        }

        if (!response.ok) {
          let message = "Unable to load this historical game.";
          try {
            const errPayload = (await response.json()) as FyudeeStatsApiErrorResponse;
            if (errPayload.message) {
              message = errPayload.message;
            }
          } catch {
            // Keep default safe message
          }
          activeDetailStatusRef.current = "error";
          setHistoryDetailViewState("error");
          setHistoryDetailError(message);
          return;
        }

        const payload = (await response.json()) as FyudeeHistoryDetailApiResponse;
        historyDetailCacheRef.current.set(normalizedId, payload.item);
        activeDetailStatusRef.current = "detail";
        setSelectedHistoryDetail(payload.item);
        setHistoryDetailError(null);
        setHistoryDetailViewState("detail");
      } catch {
        if (
          activeFyudeeIdRef.current === capturedUserId &&
          activeDetailRequestSeqRef.current === requestSeq
        ) {
          activeDetailStatusRef.current = "error";
          setHistoryDetailViewState("error");
          setHistoryDetailError("Unable to reach the history detail service. Please retry.");
        }
      }
    },
    [activeFyudeeId, fyugoId, selectedHistoryDetail?.historyId],
  );

  const selectHistoryItem = React.useCallback(
    (historyId: string) => {
      void fetchHistoryDetail(historyId);
    },
    [fetchHistoryDetail],
  );

  const retryHistoryDetail = React.useCallback(() => {
    if (!selectedHistoryId) {
      return;
    }
    void fetchHistoryDetail(selectedHistoryId, { forceRefresh: true });
  }, [fetchHistoryDetail, selectedHistoryId]);

  const backToHistory = React.useCallback(() => {
    resetHistoryDetail();
  }, [resetHistoryDetail]);

  const openStats = React.useCallback(() => {
    resetHistoryDetail();
    setView("stats");
    if (activeFyudeeId && statsStatus !== "loading") {
      void fetchStats();
    }
  }, [activeFyudeeId, fetchStats, resetHistoryDetail, statsStatus]);

  const openGame = React.useCallback(() => {
    resetHistoryDetail();
    setView("game");
  }, [resetHistoryDetail]);

  const toggleStats = React.useCallback(() => {
    setView((prev) => {
      if (prev === "game") {
        resetHistoryDetail();
        if (activeFyudeeId && statsStatus !== "loading") {
          void fetchStats();
        }
        return "stats";
      }
      resetHistoryDetail();
      return "game";
    });
  }, [activeFyudeeId, fetchStats, resetHistoryDetail, statsStatus]);

  const openHistory = React.useCallback(() => {
    resetHistoryDetail();
    setView("history");
    if (
      activeFyudeeId &&
      historyStatus !== "loading" &&
      (historyStatus === "idle" || historyStatus === "error" || historyNeedsRefreshRef.current)
    ) {
      void loadInitialHistory();
    }
  }, [activeFyudeeId, historyStatus, loadInitialHistory, resetHistoryDetail]);

  const closeHistory = React.useCallback(() => {
    resetHistoryDetail();
    setView("stats");
  }, [resetHistoryDetail]);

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
    historyDetailViewState,
    selectedHistoryId,
    selectedHistoryDetail,
    historyDetailError,
    recordingState,
    startRoundSession,
    submitCompletedRound,
    openStats,
    openGame,
    toggleStats,
    openHistory,
    closeHistory,
    selectHistoryItem,
    backToHistory,
    retryHistoryDetail,
    retryStats: fetchStats,
    loadMoreHistory,
    retryHistory: loadInitialHistory,
  };
}
