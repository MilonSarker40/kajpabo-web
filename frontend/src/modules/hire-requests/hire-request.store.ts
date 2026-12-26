import { create } from "zustand";
import axios from "axios";

import { useAuthStore } from "@/modules/auth/auth.store";

import hireRequestApi from "./hire-request.api";
import type {
  CreateHireRequestPayload,
  HireRequest,
  HireRequestConversation,
  HireRequestDecision,
  HireRequestRole,
  HireRequestState,
} from "./hire-request.types";

// ==========================================
// STORE INTERFACE
// ==========================================

interface HireRequestStore extends HireRequestState {
  ownerId: string | null;

  // Separate read errors from mutation errors.
  loadError: string | null;

  // Identify the row being updated.
  busyId: string | null;

  fetchMine: () => Promise<void>;

  createRequest: (payload: CreateHireRequestPayload) => Promise<HireRequest>;

  respond: (id: string, decision: HireRequestDecision) => Promise<void>;

  cancel: (id: string) => Promise<void>;

  clearMessages: () => void;
  clearConversation: () => void;
  resetStore: () => void;
}

type Actor = {
  id: string;
  role: HireRequestRole;
};

const initialState = {
  ownerId: null as string | null,
  requests: [] as HireRequest[],
  conversation: null as HireRequestConversation | null,
  loading: false,
  submitting: false,
  busyId: null as string | null,
  error: null as string | null,
  loadError: null as string | null,
  successMessage: null as string | null,
};

// ==========================================
// ERROR HANDLER
// ==========================================

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }

    if (error.response?.status === 409) {
      return "The request has changed or already exists. Refresh and try again.";
    }

    return error.message || "Something went wrong.";
  }

  return error instanceof Error ? error.message : "Something went wrong.";
}

// ==========================================
// AUTHENTICATED ACCOUNT
// ==========================================

function getActor(): Actor | null {
  const { user, isAuthenticated } = useAuthStore.getState();

  if (!isAuthenticated || !user?.id) return null;

  if (user.role !== "CLIENT" && user.role !== "EMPLOYEE") {
    return null;
  }

  return { id: user.id, role: user.role };
}

function actorKey(actor: Actor) {
  return JSON.stringify([actor.id, actor.role]);
}

function belongsToActor(request: HireRequest, actor: Actor) {
  return actor.role === "CLIENT"
    ? request.senderId === actor.id
    : request.receiverId === actor.id;
}

// ==========================================
// REQUEST SYNCHRONIZATION
// ==========================================

// Undefined means the API omitted a relation.
// Null means the API explicitly cleared the relation.
function mergeRequest(
  previous: HireRequest,
  updated: HireRequest,
): HireRequest {
  return {
    ...previous,
    ...updated,
    skillService:
      updated.skillService === undefined
        ? previous.skillService
        : updated.skillService,
    sender: updated.sender === undefined ? previous.sender : updated.sender,
    receiver:
      updated.receiver === undefined ? previous.receiver : updated.receiver,
    conversation:
      updated.conversation === undefined
        ? previous.conversation
        : updated.conversation,
  };
}

function upsertRequest(
  requests: HireRequest[],
  updated: HireRequest,
): HireRequest[] {
  const previous = requests.find((item) => item.id === updated.id);

  if (!previous) return [updated, ...requests];

  return requests.map((item) =>
    item.id === updated.id ? mergeRequest(item, updated) : item,
  );
}

// ==========================================
// ZUSTAND STORE
// ==========================================

export const useHireRequestStore = create<HireRequestStore>((set, get) => {
  let sessionKey: string | null = null;
  let generation = 0;
  let readSequence = 0;

  // Changes committed after the newest list request began.
  // They are reapplied to its result to avoid stale overwrites.
  let pendingRead: {
    sequence: number;
    changes: Map<string, HireRequest>;
  } | null = null;

  function resetStore() {
    generation++;
    readSequence++;
    sessionKey = null;
    pendingRead = null;
    set({ ...initialState });
  }

  function ensureActor(requiredRole?: HireRequestRole): Actor {
    const actor = getActor();

    if (!actor) {
      resetStore();
      throw new Error("Sign in to manage hire requests.");
    }
    const key = actorKey(actor);

    if (sessionKey !== key) {
      resetStore();
      sessionKey = key;
      set({ ownerId: actor.id });
    }

    if (requiredRole && actor.role !== requiredRole) {
      throw new Error(
        requiredRole === "CLIENT"
          ? "Only clients can perform this action."
          : "Only employees can perform this action.",
      );
    }

    return actor;
  }

  function isCurrent(actor: Actor, version: number) {
    const current = getActor();

    return (
      generation === version &&
      sessionKey === actorKey(actor) &&
      current !== null &&
      actorKey(current) === sessionKey
    );
  }

  function applyRequest(request: HireRequest, actor: Actor) {
    if (!belongsToActor(request, actor)) {
      throw new Error(
        "The returned hire request does not belong to your account.",
      );
    }

    const previous = get().requests.find((item) => item.id === request.id);
    const merged = previous ? mergeRequest(previous, request) : request;

    pendingRead?.changes.set(merged.id, merged);

    set((state) => ({
      requests: upsertRequest(state.requests, merged),
    }));
  }

  // One mutation at a time prevents duplicate rapid submissions.
  async function runMutation<T>(
    role: HireRequestRole,
    busyId: string | null,
    operation: () => Promise<T>,
    applyResult: (result: T, actor: Actor) => void,
    message: string,
  ): Promise<T> {
    const actor = ensureActor(role);
    const version = generation;

    if (get().submitting) {
      throw new Error("Another hire request action is already in progress.");
    }

    set({
      submitting: true,
      busyId,
      error: null,
      successMessage: null,
      conversation: null,
    });

    try {
      const result = await operation();

      if (!isCurrent(actor, version)) {
        throw new Error("Your account session has changed.");
      }

      applyResult(result, actor);
      set({ successMessage: message });

      return result;
    } catch (error) {
      if (isCurrent(actor, version)) {
        set({
          error: getErrorMessage(error),
          successMessage: null,
        });
      }

      throw error;
    } finally {
      if (isCurrent(actor, version)) {
        set({
          submitting: false,
          busyId: null,
        });
      }
    }
  }

  return {
    ...initialState,

    // ======================================
    // GET MY REQUESTS
    // ======================================

    fetchMine: async () => {
      const actor = ensureActor();
      const version = generation;
      const sequence = ++readSequence;

      const read = {
        sequence,
        changes: new Map<string, HireRequest>(),
      };

      pendingRead = read;

      set({
        loading: true,
        loadError: null,
        error: null,
      });

      try {
        const requests = await hireRequestApi.getMine();
        if (!isCurrent(actor, version) || sequence !== readSequence) {
          return;
        }
        let next = requests.filter((item) => belongsToActor(item, actor));
        for (const changed of read.changes.values()) {
          next = upsertRequest(next, changed);
        }

        set({ requests: next });
      } catch (error) {
        if (isCurrent(actor, version) && sequence === readSequence) {
          const message = getErrorMessage(error);

          set({
            loadError: message,
            error: message,
          });
        }

        throw error;
      } finally {
        if (isCurrent(actor, version) && sequence === readSequence) {
          pendingRead = null;
          set({ loading: false });
        }
      }
    },

    // ======================================
    // CLIENT: CREATE REQUEST
    // ======================================

    createRequest: (payload) =>
      runMutation(
        "CLIENT",
        null,
        () => hireRequestApi.create(payload),
        (request, actor) => applyRequest(request, actor),
        "Hire request sent successfully.",
      ),

    // ======================================
    // EMPLOYEE: ACCEPT / REJECT REQUEST
    // ======================================

    respond: async (id, decision) => {
      await runMutation(
        "EMPLOYEE",
        id,
        () => hireRequestApi.respond(id, decision),
        (result, actor) => {
          const updated = {
            ...result.request,
            conversation:
              result.conversation ?? result.request.conversation ?? null,
          };

          applyRequest(updated, actor);

          set({
            conversation:
              updated.status === "ACCEPTED" ? updated.conversation : null,
          });
        },
        decision === "ACCEPTED"
          ? "Hire request accepted successfully."
          : "Hire request rejected successfully.",
      );
    },

    // ======================================
    // CLIENT: CANCEL REQUEST
    // ======================================

    cancel: async (id) => {
      await runMutation(
        "CLIENT",
        id,
        () => hireRequestApi.cancel(id),
        (request, actor) => applyRequest(request, actor),
        "Hire request cancelled successfully.",
      );
    },

    // ======================================
    // UTILITIES
    // ======================================

    clearMessages: () => {
      set({
        error: null,
        successMessage: null,
      });
    },

    clearConversation: () => {
      set({ conversation: null });
    },

    resetStore,
  };
});

// ==========================================
// AUTH SESSION INTEGRATION
// ==========================================

type AuthSnapshot = ReturnType<typeof useAuthStore.getState>;

function getAuthSessionKey(state: AuthSnapshot): string | null {
  if (!state.isAuthenticated || !state.user?.id) {
    return null;
  }
  const { id, role } = state.user;
  if (role !== "CLIENT" && role !== "EMPLOYEE") {
    return null;
  }
  return actorKey({ id, role });
}

// Listen once per browser module instance, not once per page render.
// The existing auth flow remains responsible for updating its own state.
// Avoid importing this store back into auth.store.ts (circular dependency).
if (typeof window !== "undefined") {
  useAuthStore.subscribe((current, previous) => {
    if (getAuthSessionKey(current) !== getAuthSessionKey(previous)) {
      // Also invalidates outstanding list and mutation requests.
      useHireRequestStore.getState().resetStore();
    }
  });
}
