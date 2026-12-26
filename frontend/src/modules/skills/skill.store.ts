import { create } from "zustand";
import skillApi, { getSkillApiErrorMessage } from "./skill.api";

import type {
  SkillService,
  CreateSkillPayload,
  CreateSkillDraftPayload,
  UpdateSkillPayload,
  SkillSearchParams,
  SkillPagination,
} from "./skill.types";

// ==========================================
// STORE INTERFACE
// ==========================================

interface SkillStore {
  skills: SkillService[];
  mySkills: SkillService[];
  selectedSkill: SkillService | null;
  pagination: SkillPagination | null;

  // Legacy loading and error fields are retained for existing components.
  loading: boolean;
  publicLoading: boolean;
  mySkillsLoading: boolean;
  detailLoading: boolean;
  submitting: boolean;
  error: string | null;
  publicError: string | null;
  mySkillsError: string | null;
  detailError: string | null;
  successMessage: string | null;

  // List totals may need refreshing after a mutation.
  publicStale: boolean;

  fetchSkills: (params?: SkillSearchParams) => Promise<void>;
  fetchMySkills: () => Promise<void>;
  fetchSkill: (id: string) => Promise<void>;

  createSkill: (payload: CreateSkillPayload) => Promise<SkillService>;
  createSkillDraft: (payload: CreateSkillDraftPayload) => Promise<SkillService>;
  submitSkill: (id: string) => Promise<SkillService>;
  pauseSkill: (id: string) => Promise<SkillService>;
  resumeSkill: (id: string) => Promise<SkillService>;
  updateSkill: (
    id: string,
    payload: UpdateSkillPayload,
  ) => Promise<SkillService>;
  deleteSkill: (id: string) => Promise<void>;

  clearMessages: () => void;
  resetStore: () => void;
}

function getErrorMessage(error: unknown): string {
  return getSkillApiErrorMessage(
    error,
    "Something went wrong. Please try again.",
  );
}

const initialState = {
  skills: [] as SkillService[],
  mySkills: [] as SkillService[],
  selectedSkill: null as SkillService | null,
  pagination: null as SkillPagination | null,
  loading: false,
  publicLoading: false,
  mySkillsLoading: false,
  detailLoading: false,
  submitting: false,
  error: null as string | null,
  publicError: null as string | null,
  mySkillsError: null as string | null,
  detailError: null as string | null,
  successMessage: null as string | null,
  publicStale: false,
};

type Scope = "public" | "mySkills" | "detail";

const loadingKeys = {
  public: "publicLoading",
  mySkills: "mySkillsLoading",
  detail: "detailLoading",
} as const;

const errorKeys = {
  public: "publicError",
  mySkills: "mySkillsError",
  detail: "detailError",
} as const;

interface MutationRecord {
  revision: number;
  skill: SkillService | null;
}

function mergeSkill(
  previous: SkillService,
  updated: SkillService,
): SkillService {
  return {
    ...previous,
    ...updated,
    user: updated.user ?? previous.user,
    portfolioItems: updated.portfolioItems ?? previous.portfolioItems,
    _count: updated._count ?? previous._count,
  };
}

function upsertSkill(
  items: SkillService[],
  updated: SkillService,
): SkillService[] {
  const exists = items.some((item) => item.id === updated.id);

  return exists
    ? items.map((item) =>
        item.id === updated.id ? mergeSkill(item, updated) : item,
      )
    : [updated, ...items];
}

// ==========================================
// ZUSTAND STORE
// ==========================================

export const useSkillStore = create<SkillStore>((set) => {
  let generation = 0;
  let mutationRevision = 0;
  let pendingMutations = 0;

  const requestIds: Record<Scope, number> = {
    public: 0,
    mySkills: 0,
    detail: 0,
  };
  const activeReads = new Map<Scope, { request: number; revision: number }>();
  const changes = new Map<string, MutationRecord>();
  const mutationQueues = new Map<string, Promise<void>>();

  function setLoading(scope: Scope, value: boolean) {
    set((state) => {
      const flags = {
        publicLoading: state.publicLoading,
        mySkillsLoading: state.mySkillsLoading,
        detailLoading: state.detailLoading,
        [loadingKeys[scope]]: value,
      };

      return { ...flags, loading: Object.values(flags).some(Boolean) };
    });
  }

  function beginRead(scope: Scope) {
    const request = ++requestIds[scope];
    const revision = mutationRevision;
    activeReads.set(scope, { request, revision });
    setLoading(scope, true);
    set({ [errorKeys[scope]]: null, error: null });
    return { request, revision, session: generation };
  }

  function isCurrent(scope: Scope, request: number, session: number) {
    return generation === session && requestIds[scope] === request;
  }

  // Only keep mutation records needed by an unfinished read.
  function pruneChanges() {
    if (!activeReads.size) {
      changes.clear();
      return;
    }

    const oldest = Math.min(
      ...Array.from(activeReads.values(), (item) => item.revision),
    );
    for (const [id, change] of changes) {
      if (change.revision <= oldest) changes.delete(id);
    }
  }

  function endRead(scope: Scope, request: number, session: number) {
    if (!isCurrent(scope, request, session)) return;
    activeReads.delete(scope);
    setLoading(scope, false);
    pruneChanges();
  }

  function failRead(scope: Scope, error: unknown) {
    const message = getErrorMessage(error);
    set({ [errorKeys[scope]]: message, error: message });
  }

  function reconcilePublic(
    items: SkillService[],
    revision: number,
  ): SkillService[] {
    const result: SkillService[] = [];

    for (const item of items) {
      const change = changes.get(item.id);
      const latest = change && change.revision > revision ? change.skill : item;

      // Never expose paused, pending, rejected, deleted or draft records.
      if (latest?.status === "APPROVED") {
        result.push(mergeSkill(item, latest));
      }
    }

    return result;
  }

  function reconcileMine(
    items: SkillService[],
    revision: number,
  ): SkillService[] {
    let result = [...items];

    for (const [id, change] of changes) {
      if (change.revision <= revision) continue;
      result = change.skill
        ? upsertSkill(result, change.skill)
        : result.filter((item) => item.id !== id);
    }

    return result;
  }

  function reconcileDetail(
    item: SkillService,
    revision: number,
  ): SkillService | null {
    const change = changes.get(item.id);
    const latest = change && change.revision > revision ? change.skill : item;
    return latest?.status === "APPROVED" ? mergeSkill(item, latest) : null;
  }

  function applyChange(id: string, skill: SkillService | null) {
    changes.set(id, { revision: ++mutationRevision, skill });

    set((state) => ({
      mySkills: skill
        ? upsertSkill(state.mySkills, skill)
        : state.mySkills.filter((item) => item.id !== id),

      // Do not insert resumed services into a possibly unrelated filtered page.
      skills:
        skill?.status === "APPROVED"
          ? state.skills.map((item) =>
              item.id === id ? mergeSkill(item, skill) : item,
            )
          : state.skills.filter((item) => item.id !== id),

      selectedSkill:
        state.selectedSkill?.id === id
          ? skill?.status === "APPROVED"
            ? mergeSkill(state.selectedSkill, skill)
            : null
          : state.selectedSkill,

      publicStale: true,
    }));

    pruneChanges();
  }

  // Serialize writes to an already-existing service.
  function enqueueMutation<T>(
    id: string,
    operation: () => Promise<T>,
  ): Promise<T> {
    const previous = mutationQueues.get(id) ?? Promise.resolve();
    const result = previous.then(operation);
    const tail = result.then(
      () => undefined,
      () => undefined,
    );
    mutationQueues.set(id, tail);
    void tail.then(() => {
      if (mutationQueues.get(id) === tail) mutationQueues.delete(id);
    });
    return result;
  }

  async function runMutation<T>(
    operation: () => Promise<T>,
    onSuccess: (result: T) => void,
    message: string,
    id?: string,
  ): Promise<T> {
    const session = generation;
    pendingMutations++;
    set({ submitting: true, error: null, successMessage: null });

    const execute = async () => {
      if (generation !== session) throw new Error("Session changed.");
      const result = await operation();

      if (generation === session) {
        // Apply before releasing the per-service queue.
        onSuccess(result);
        set({ successMessage: message });
      }

      return result;
    };

    try {
      return await (id ? enqueueMutation(id, execute) : execute());
    } catch (error) {
      if (generation === session) {
        set({ error: getErrorMessage(error), successMessage: null });
      }
      throw error;
    } finally {
      if (generation === session) {
        pendingMutations--;
        set({ submitting: pendingMutations > 0 });
      }
    }
  }

  function saveResult(skill: SkillService) {
    applyChange(skill.id, skill);
  }

  return {
    ...initialState,

    // ======================================
    // PUBLIC SKILLS
    // ======================================

    fetchSkills: async (params = {}) => {
      const { request, revision, session } = beginRead("public");

      try {
        const result = await skillApi.getSkills(params);
        if (!isCurrent("public", request, session)) return;

        set({
          skills: reconcilePublic(result.items, revision),
          pagination: result.pagination,
          publicStale: mutationRevision !== revision,
        });
      } catch (error) {
        if (isCurrent("public", request, session)) failRead("public", error);
        throw error;
      } finally {
        endRead("public", request, session);
      }
    },

    // ======================================
    // OWN SERVICES
    // ======================================

    fetchMySkills: async () => {
      const { request, revision, session } = beginRead("mySkills");

      try {
        const result = await skillApi.getMySkills();
        if (isCurrent("mySkills", request, session)) {
          set({ mySkills: reconcileMine(result, revision) });
        }
      } catch (error) {
        if (isCurrent("mySkills", request, session))
          failRead("mySkills", error);
        throw error;
      } finally {
        endRead("mySkills", request, session);
      }
    },

    // ======================================
    // PUBLIC DETAIL
    // ======================================

    fetchSkill: async (id) => {
      const { request, revision, session } = beginRead("detail");
      set({ selectedSkill: null });

      try {
        const result = await skillApi.getSkill(id);
        if (isCurrent("detail", request, session)) {
          const selectedSkill = reconcileDetail(result, revision);
          set({ selectedSkill });
          if (!selectedSkill) {
            const message = "This service is no longer available.";
            set({ detailError: message, error: message });
          }
        }
      } catch (error) {
        if (isCurrent("detail", request, session)) failRead("detail", error);
        throw error;
      } finally {
        endRead("detail", request, session);
      }
    },

    // ======================================
    // MUTATIONS
    // ======================================

    createSkill: (payload) =>
      runMutation(
        () => skillApi.createSkill(payload),
        saveResult,
        "Skill service submitted for admin review.",
      ),

    createSkillDraft: (payload) =>
      runMutation(
        () => skillApi.createSkillDraft(payload),
        saveResult,
        "Skill service saved as draft.",
      ),

    submitSkill: (id) =>
      runMutation(
        () => skillApi.submitSkill(id),
        saveResult,
        "Service submitted for admin review.",
        id,
      ),

    pauseSkill: (id) =>
      runMutation(
        () => skillApi.pauseSkill(id),
        saveResult,
        "Service paused successfully.",
        id,
      ),

    resumeSkill: (id) =>
      runMutation(
        () => skillApi.resumeSkill(id),
        saveResult,
        "Service resumed successfully.",
        id,
      ),

    updateSkill: (id, payload) =>
      runMutation(
        () => skillApi.updateSkill(id, payload),
        saveResult,
        "Skill service updated successfully.",
        id,
      ),

    deleteSkill: (id) =>
      runMutation(
        () => skillApi.deleteSkill(id),
        () => applyChange(id, null),
        "Skill service deleted successfully.",
        id,
      ),

    // ======================================
    // UTILITIES
    // ======================================

    clearMessages: () =>
      set({
        error: null,
        successMessage: null,
        publicError: null,
        mySkillsError: null,
        detailError: null,
      }),

    resetStore: () => {
      generation++;
      mutationRevision = 0;
      pendingMutations = 0;
      activeReads.clear();
      changes.clear();

      set({ ...initialState });
    },
  };
});
