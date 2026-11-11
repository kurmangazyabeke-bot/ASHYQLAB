"use client";

import { slideFetch } from "../../integration/client";
import React, { createContext, useCallback, useContext, useEffect, useState, useRef } from "react";
import { GenerationConfig, Presentation } from "@/types/presentation";
import { DEMO_PRESENTATIONS } from "@/lib/demo-presentations";
import { normalizePresentation } from "@/lib/presentation-engine";

export type DbSyncStatus = "synced" | "saving" | "error";

export interface AlemImageProviderPublicStatus {
  mode: "alem-image-live" | "demo";
  configured: boolean;
  baseUrlConfigured: boolean;
  modelConfigured: boolean;
  limits: {
    maxRequestsPerMinute: number;
    maxConcurrentRequests: number;
    maxImagesPerPresentation: number;
  };
}

export interface AlemPublicStatus {
  mode: "alem-live" | "demo";
  baseUrlConfigured: boolean;
  models: {
    qwen: { role: string; configured: boolean; modelId?: string | null };
    alemLlm: { role: string; configured: boolean; modelId?: string | null };
  };
  imageProvider?: AlemImageProviderPublicStatus & { modelId?: string | null };
}

export interface LiveGenerationStageUpdate {
  step: number;
  status: string;
  detail?: string;
}

const DEFAULT_AI_STATUS: AlemPublicStatus = {
  mode: "demo",
  baseUrlConfigured: false,
  models: {
    qwen: { role: "primary-generation", configured: false, modelId: null },
    alemLlm: { role: "kazakh-proofreading", configured: false, modelId: null },
  },
  imageProvider: {
    mode: "demo",
    configured: false,
    baseUrlConfigured: false,
    modelConfigured: false,
    modelId: null,
    limits: {
      maxRequestsPerMinute: 60,
      maxConcurrentRequests: 2,
      maxImagesPerPresentation: 45,
    },
  },
};

interface PresentationContextType {
  presentations: Presentation[];
  isLoading: boolean;
  dbSyncStatus: DbSyncStatus;
  lastSavedAt: string | null;
  aiStatus: AlemPublicStatus;
  pendingConfig: GenerationConfig | null;
  setPendingConfig: (config: GenerationConfig | null) => void;
  getPresentationById: (id: string) => Presentation | undefined;
  createPresentationFromConfig: (
    config: GenerationConfig,
    onStage?: (stage: LiveGenerationStageUpdate) => void
  ) => Promise<Presentation>;
  updatePresentation: (
    id: string,
    updates: Partial<Presentation>
  ) => Promise<void>;
  savePresentationNow: (presentation: Presentation) => Promise<void>;
  renamePresentation: (id: string, newTitle: string) => Promise<void>;
  deletePresentation: (id: string) => Promise<void>;
  duplicatePresentation: (id: string) => Promise<Presentation | undefined>;
  restoreDemos: () => Promise<void>;
  refreshPresentations: () => Promise<void>;
}

const STORAGE_KEY = "slideai_presentations_engine_v2";
const PENDING_CONFIG_KEY = "slideai_pending_config_v2";

const LEGACY_CORPORATE_INSTRUCTIONS = new Set([
  "Раскрыть системную методологию, поэтапный план внедрения, три стратегических направления и практические выводы без неподтверждённой статистики.",
  "Сделать фокус на архитектуре решения, системной методологии и поэтапной дорожной карте внедрения.",
  "Фокус на системной методологии, архитектуре процессов и этапах внедрения",
]);

const DEFAULT_PENDING_CONFIG: GenerationConfig = {
  topic: "",
  instructions: "",
  audience: "Широкая аудитория",
  language: "ru",
  slideCount: 8,
  styleId: "futuristic",
  fontFamily: "montserrat",
  aspectRatio: "16:9",
  imageSource: "ai",
  imageStyleMode: "futuristic",
  generateThreeCardImages: false,
  customImages: [],
  simulateError: false,
};

const PresentationContext = createContext<PresentationContextType | undefined>(
  undefined
);

export function PresentationProvider({
  children, ownerId,
}: {
  children: React.ReactNode;
  ownerId: string;
}) {
  const storageKey = STORAGE_KEY + ":" + ownerId;
  const pendingKey = PENDING_CONFIG_KEY + ":" + ownerId;
  const [presentations, setPresentations] =
    useState<Presentation[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [dbSyncStatus, setDbSyncStatus] = useState<DbSyncStatus>("synced");
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [aiStatus, setAiStatus] =
    useState<AlemPublicStatus>(DEFAULT_AI_STATUS);
  const [pendingConfig, setPendingConfigState] =
    useState<GenerationConfig | null>(DEFAULT_PENDING_CONFIG);

  const debounceTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const pendingPatchesRef = useRef<Record<string, Partial<Presentation>>>({});
  const latestTargetsRef = useRef<Record<string, Presentation>>({});

  const refreshPresentations = useCallback(async () => {
    try {
      const response = await slideFetch("/api/presentations", {cache: "no-store"});
      if (!response.ok) throw new Error("Не удалось загрузить презентации.");
      const data = await response.json();
      const normalized = data.presentations.map((item: Record<string, unknown>) => normalizePresentation(item));
      setPresentations(normalized);
      try {
        localStorage.setItem(storageKey, JSON.stringify(normalized));
      } catch {
        // The account keeps the full library if the local cache is full.
      }
      setDbSyncStatus("synced");
    } catch {
      setDbSyncStatus("error");
    } finally {
      setIsLoading(false);
    }
  }, [storageKey]);

  useEffect(() => {
    try {
      const savedConfig = localStorage.getItem(pendingKey);
      if (savedConfig) {
        const parsed = JSON.parse(savedConfig) as GenerationConfig;
        if (
          parsed.instructions &&
          LEGACY_CORPORATE_INSTRUCTIONS.has(parsed.instructions.trim())
        ) {
          parsed.instructions = "";
          if (
            parsed.audience === "Руководители компаний и продуктовые команды" ||
            parsed.audience === "Инвесторы и совет директоров"
          ) {
            parsed.audience = "Широкая аудитория";
          }
          localStorage.setItem(pendingKey, JSON.stringify(parsed));
        }
        setPendingConfigState(parsed);
      }
    } catch (e) {
      console.error(e);
    }

    // Сначала читаем локальный кэш для мгновенного отображения, затем авторитетно синхронизируем с облачной базе БД
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setPresentations(
            parsed.map((item) =>
              normalizePresentation(item as Record<string, unknown>)
            )
          );
        }
      }
    } catch (e) {
      console.error(e);
    }

    refreshPresentations();
    slideFetch("/api/ai/status", {cache: "no-store"})
      .then(async response => {
        if (response.ok) setAiStatus(await response.json() as AlemPublicStatus);
      })
      .catch(() => {});

    const flushPendingBeforeUnload = () => {
      const pendingIds = Object.keys(pendingPatchesRef.current);
      for (const pid of pendingIds) {
        if (debounceTimersRef.current[pid]) {
          clearTimeout(debounceTimersRef.current[pid]);
          delete debounceTimersRef.current[pid];
        }
        const patch = pendingPatchesRef.current[pid];
        delete pendingPatchesRef.current[pid];
        const fullTarget = latestTargetsRef.current[pid];
        try {
          if (fullTarget) {
            slideFetch("/api/presentations", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(fullTarget),
              keepalive: true,
            }).catch(() => {});
          } else if (patch) {
            slideFetch(`/api/presentations/${pid}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(patch),
              keepalive: true,
            }).catch(() => {});
          }
        } catch {
          // Ignore unload errors
        }
      }
    };

    window.addEventListener("pagehide", flushPendingBeforeUnload);
    window.addEventListener("beforeunload", flushPendingBeforeUnload);
    return () => {
      window.removeEventListener("pagehide", flushPendingBeforeUnload);
      window.removeEventListener("beforeunload", flushPendingBeforeUnload);
    };
  }, [pendingKey, refreshPresentations, storageKey]);

  const persistStateAndCache = (items: Presentation[]) => {
    setPresentations(items);
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      // облачной базе remains authoritative even if localStorage reaches 5MB browser cap
    }
  };

  const setPendingConfig = (config: GenerationConfig | null) => {
    setPendingConfigState(config);
    try {
      if (config) {
        localStorage.setItem(pendingKey, JSON.stringify(config));
      } else {
        localStorage.removeItem(pendingKey);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getPresentationById = (id: string) => {
    return (
      presentations.find((p) => p.id === id) ||
      DEMO_PRESENTATIONS.find((p) => p.id === id)
    );
  };

  /**
   * Запускает серверный конвейер ALEM Plus (/api/ai/generate):
   * Qwen 3.8 -> AlemLLM (для kk) -> Text-to-Image -> Zod-проверка -> запись в облачной базе,
   * либо автоматический режим «Демо», если API-ключи не заданы.
   * Поддерживает потоковую передачу реальных статусов выполнения (без фиктивных процентов).
   */
  const createPresentationFromConfig = async (
    config: GenerationConfig,
    onStage?: (stage: LiveGenerationStageUpdate) => void
  ): Promise<Presentation> => {
    setDbSyncStatus("saving");

    if (onStage) {
      const res = await slideFetch("/api/ai/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-stream-stages": "1",
        },
        body: JSON.stringify(config),
      });

      if (!res.ok || !res.body) {
        setDbSyncStatus("error");
        const fallbackJson = await res.json().catch(() => ({}));
        throw new Error(
          fallbackJson?.error ||
            "Ошибка запуска потоковой генерации презентации ALEM Plus"
        );
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let completedPresentation: Record<string, unknown> | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) continue;
          let event: Record<string, unknown>;
          try {
            event = JSON.parse(line) as Record<string, unknown>;
          } catch {
            continue;
          }

          if (event.type === "stage") {
            onStage({
              step: Number(event.step || 1),
              status: String(event.status || ""),
              detail:
                typeof event.detail === "string" ? event.detail : undefined,
            });
          } else if (event.type === "error") {
            setDbSyncStatus("error");
            const errMsg =
              typeof event.error === "string"
                ? event.error
                : "Ошибка генерации презентации через конвейер ALEM Plus";
            const details = Array.isArray(event.details)
              ? ` (${event.details.join("; ")})`
              : "";
            throw new Error(`${errMsg}${details}`);
          } else if (event.type === "complete" && event.presentation) {
            completedPresentation = event.presentation as Record<
              string,
              unknown
            >;
          }
        }
      }

      if (!completedPresentation) {
        setDbSyncStatus("error");
        throw new Error(
          "Поток генерации завершился без получения готовой презентации."
        );
      }

      const newPres = normalizePresentation(completedPresentation);
      setPresentations((prev) => {
        const next = [newPres, ...prev.filter((p) => p.id !== newPres.id)];
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore quota warnings
        }
        return next;
      });
      setDbSyncStatus("synced");
      setLastSavedAt(new Date().toISOString());
      return newPres;
    }

    const res = await slideFetch("/api/ai/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    });

    const payload = await res.json().catch(() => ({}));

    if (!res.ok) {
      setDbSyncStatus("error");
      const errorMsg =
        payload?.error ||
        "Ошибка генерации презентации через конвейер ALEM Plus";
      const details = Array.isArray(payload?.details)
        ? ` (${payload.details.join("; ")})`
        : "";
      throw new Error(`${errorMsg}${details}`);
    }

    const newPres = normalizePresentation(
      payload.presentation as Record<string, unknown>
    );

    setPresentations((prev) => {
      const next = [newPres, ...prev.filter((p) => p.id !== newPres.id)];
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore quota warnings
      }
      return next;
    });

    setDbSyncStatus("synced");
    setLastSavedAt(new Date().toISOString());

    return newPres;
  };

  const updatePresentation = async (
    id: string,
    updates: Partial<Presentation>
  ) => {
    const now = new Date().toISOString();
    setDbSyncStatus("saving");

    // Накапливаем все поля правок в рамках debounce-окна, чтобы быстрые правки разных полей не затирали друг друга
    pendingPatchesRef.current[id] = {
      ...(pendingPatchesRef.current[id] || {}),
      ...updates,
    };

    setPresentations((prev) => {
      const exists = prev.some((p) => p.id === id);
      const baseList = exists
        ? prev
        : [
            ...(DEMO_PRESENTATIONS.find((d) => d.id === id)
              ? [DEMO_PRESENTATIONS.find((d) => d.id === id)!]
              : []),
            ...prev,
          ];

      const nextList = baseList.map((p) => {
        if (p.id !== id) return p;
        const mergedTarget: Presentation = {
          ...p,
          ...updates,
          slideCount: updates.slides ? updates.slides.length : p.slideCount,
          updatedAt: now,
        };
        latestTargetsRef.current[id] = mergedTarget;
        return mergedTarget;
      });

      try {
        localStorage.setItem(storageKey, JSON.stringify(nextList));
      } catch {
        // Ignore localStorage quota
      }
      return nextList;
    });

    // Debounced облачной базе persistence (250ms) so fast typing doesn't spam DB writes
    if (debounceTimersRef.current[id]) {
      clearTimeout(debounceTimersRef.current[id]);
    }

    debounceTimersRef.current[id] = setTimeout(async () => {
      const accumulatedPatch = pendingPatchesRef.current[id];
      delete pendingPatchesRef.current[id];
      delete debounceTimersRef.current[id];
      const fullTarget = latestTargetsRef.current[id];

      try {
        const res = await slideFetch(`/api/presentations/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(accumulatedPatch || updates),
        });
        if (!res.ok && fullTarget) {
          // If row wasn't in DB yet, upsert via POST
          const postRes = await slideFetch("/api/presentations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(fullTarget),
          });
          setDbSyncStatus(postRes.ok ? "synced" : "error");
        } else {
          setDbSyncStatus(res.ok ? "synced" : "error");
        }
        setLastSavedAt(new Date().toISOString());
      } catch {
        setDbSyncStatus("error");
      }
    }, 250);
  };

  const savePresentationNow = async (presentation: Presentation) => {
    if (debounceTimersRef.current[presentation.id]) {
      clearTimeout(debounceTimersRef.current[presentation.id]);
      delete debounceTimersRef.current[presentation.id];
    }
    const pendingPatch = pendingPatchesRef.current[presentation.id];
    delete pendingPatchesRef.current[presentation.id];

    const latestSnapshot: Presentation = {
      ...(latestTargetsRef.current[presentation.id] || presentation),
      ...(pendingPatch || {}),
      ...presentation,
      slideCount: presentation.slides.length,
      updatedAt: new Date().toISOString(),
    };
    latestTargetsRef.current[presentation.id] = latestSnapshot;

    setPresentations((prev) => {
      const exists = prev.some((p) => p.id === latestSnapshot.id);
      const nextList = exists
        ? prev.map((p) => (p.id === latestSnapshot.id ? latestSnapshot : p))
        : [latestSnapshot, ...prev];
      try {
        localStorage.setItem(storageKey, JSON.stringify(nextList));
      } catch {
        // Ignore quota warnings
      }
      return nextList;
    });

    setDbSyncStatus("saving");
    try {
      const res = await slideFetch("/api/presentations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(latestSnapshot),
      });
      setDbSyncStatus(res.ok ? "synced" : "error");
      if (res.ok) setLastSavedAt(new Date().toISOString());
    } catch {
      setDbSyncStatus("error");
    }
  };

  const renamePresentation = async (id: string, newTitle: string) => {
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    await updatePresentation(id, { title: trimmed });
  };

  const deletePresentation = async (id: string) => {
    const nextList = presentations.filter((p) => p.id !== id);
    persistStateAndCache(nextList);

    try {
      await slideFetch(`/api/presentations/${id}`, {
        method: "DELETE",
      });
    } catch {
      // Handled
    }
  };

  const duplicatePresentation = async (
    id: string
  ): Promise<Presentation | undefined> => {
    const source = getPresentationById(id);
    if (!source) return undefined;

    const now = new Date().toISOString();
    const copy: Presentation = {
      ...source,
      id: `pres-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${source.title} (Копия)`,
      isDemo: false,
      createdAt: now,
      updatedAt: now,
      slides: source.slides.map((s, idx) => ({
        ...s,
        id: `slide-${Date.now()}-${idx + 1}`,
        order: idx + 1,
      })),
    };

    const nextList = [copy, ...presentations];
    persistStateAndCache(nextList);

    try {
      setDbSyncStatus("saving");
      const res = await slideFetch("/api/presentations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(copy),
      });
      setDbSyncStatus(res.ok ? "synced" : "error");
    } catch {
      setDbSyncStatus("error");
    }

    return copy;
  };

  const restoreDemos = async () => {
    const existingIds = new Set(presentations.map((p) => p.id));
    const demos = DEMO_PRESENTATIONS.map(demo => ({...demo, id: demo.id + "-" + ownerId}));
    const missingDemos = demos.filter(demo => !existingIds.has(demo.id));
    const merged = [...presentations, ...missingDemos];
    persistStateAndCache(merged);

    for (const demo of missingDemos) {
      try {
        await slideFetch("/api/presentations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(demo),
        });
      } catch {
        // Ignore
      }
    }
    setDbSyncStatus("synced");
  };

  return (
    <PresentationContext.Provider
      value={{
        presentations,
        isLoading,
        dbSyncStatus,
        lastSavedAt,
        aiStatus,
        pendingConfig,
        setPendingConfig,
        getPresentationById,
        createPresentationFromConfig,
        updatePresentation,
        savePresentationNow,
        renamePresentation,
        deletePresentation,
        duplicatePresentation,
        restoreDemos,
        refreshPresentations,
      }}
    >
      {children}
    </PresentationContext.Provider>
  );
}

export function usePresentations() {
  const ctx = useContext(PresentationContext);
  if (!ctx) {
    throw new Error(
      "usePresentations must be used within a PresentationProvider"
    );
  }
  return ctx;
}
