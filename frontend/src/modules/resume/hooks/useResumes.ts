"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { useAuthStore } from "@/modules/auth/auth.store";
import { resumeApi } from "../resume.api";
import { MAX_RESUME_TITLE, validateResumeFile } from "../resume.constants";
import type { Resume } from "../resume.types";

type ActionType = "default" | "delete" | null;

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message: unknown = error.response?.data?.message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function sortResumes(items: Resume[]): Resume[] {
  return [...items].sort(
    (a, b) =>
      Number(b.isDefault) - Number(a.isDefault) ||
      (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0) ||
      a.id.localeCompare(b.id),
  );
}

export function useResumes() {
  const userId = useAuthStore((state) =>
    state.isAuthenticated ? state.user?.id : undefined,
  );
  const initialized = useAuthStore((state) => state.isInitialized);
  const [ownerId, setOwnerId] = useState<string | undefined>();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionType, setActionType] = useState<ActionType>(null);
  const [error, setError] = useState<string | null>(null);
  const generation = useRef(0);
  const requestId = useRef(0);
  const operation = useRef<symbol | null>(null);

  const isCurrent = useCallback(
    (version: number) =>
      generation.current === version &&
      Boolean(userId) &&
      useAuthStore.getState().user?.id === userId &&
      useAuthStore.getState().isAuthenticated,
    [userId],
  );

  const fetchList = useCallback(
    async (silent = false): Promise<Resume[] | null> => {
      const version = generation.current;
      if (!isCurrent(version)) return null;
      const request = ++requestId.current;
      setError(null);
      setLoading(!silent);
      setRefreshing(silent);

      try {
        const items = sortResumes(await resumeApi.getMyResumes());
        if (!isCurrent(version) || requestId.current !== request) return null;
        setResumes(items);
        return items;
      } catch (error) {
        if (isCurrent(version) && requestId.current === request)
          setError(getErrorMessage(error));
        return null;
      } finally {
        if (isCurrent(version) && requestId.current === request) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [isCurrent],
  );

  useEffect(() => {
    generation.current++;
    requestId.current++;
    operation.current = null;
    setOwnerId(userId);
    setResumes([]);
    setError(null);
    setUploading(false);
    setActionLoading(null);
    setActionType(null);
    setRefreshing(false);
    setLoading(!initialized || Boolean(userId));
    if (initialized && userId) void fetchList();
    return () => {
      generation.current++;
      requestId.current++;
      operation.current = null;
    };
  }, [initialized, userId, fetchList]);

  const refreshResumes = useCallback(
    async (silent = false): Promise<Resume[]> => {
      if (operation.current) return [];
      return (await fetchList(silent)) ?? [];
    },
    [fetchList],
  );

  // Mutations are serialized; an older GET cannot overwrite a newly changed list.
  const mutate = useCallback(
    async (
      type: "upload" | "default" | "delete",
      id: string | null,
      run: () => Promise<void>,
      success: string,
    ): Promise<boolean> => {
      const version = generation.current;
      if (operation.current || !isCurrent(version)) return false;
      const token = Symbol();
      operation.current = token;
      requestId.current++;
      setLoading(false);
      setRefreshing(false);
      setError(null);
      if (type === "upload") setUploading(true);
      else {
        setActionLoading(id);
        setActionType(type);
      }

      try {
        await run();
        if (!isCurrent(version)) return false;
        toast.success(success);
        const fresh = await fetchList(true);
        if (!fresh && isCurrent(version)) {
          toast.warning(
            "Changes saved, but the list could not be refreshed. Please retry.",
          );
        }
        return isCurrent(version);
      } catch (error) {
        if (isCurrent(version)) toast.error(getErrorMessage(error));
        return false;
      } finally {
        if (operation.current === token) {
          operation.current = null;
          if (isCurrent(version)) {
            setUploading(false);
            setActionLoading(null);
            setActionType(null);
          }
        }
      }
    },
    [fetchList, isCurrent],
  );

  const uploadResume = useCallback(
    async (title: string, file: File, cvId?: string) => {
      const cleanTitle = title.trim();
      if (cleanTitle.length < 2 || cleanTitle.length > MAX_RESUME_TITLE) {
        toast.error(
          `Resume title must contain 2–${MAX_RESUME_TITLE} characters.`,
        );
        return false;
      }
      const fileError = validateResumeFile(file);
      if (fileError) {
        toast.error(fileError);
        return false;
      }
      const version = generation.current;
      return mutate(
        "upload",
        null,
        async () => {
          const uploaded = await resumeApi.uploadResume({
            title: cleanTitle,
            file,
            cvId,
          });
          if (!isCurrent(version)) return;
          setResumes((previous) =>
            sortResumes([
              ...previous
                .filter((item) => item.id !== uploaded.id)
                .map((item) =>
                  uploaded.isDefault ? { ...item, isDefault: false } : item,
                ),
              uploaded,
            ]),
          );
        },
        "Resume uploaded successfully.",
      );
    },
    [isCurrent, mutate],
  );

  const setDefaultResume = useCallback(
    async (id: string) => {
      const version = generation.current;
      return mutate(
        "default",
        id,
        async () => {
          const updated = await resumeApi.setDefaultResume(id);
          if (!isCurrent(version)) return;
          setResumes((previous) =>
            sortResumes(
              previous.map((item) =>
                item.id === updated.id
                  ? updated
                  : { ...item, isDefault: false },
              ),
            ),
          );
        },
        "Default resume updated.",
      );
    },
    [isCurrent, mutate],
  );

  const deleteResume = useCallback(
    async (id: string) => {
      const version = generation.current;
      return mutate(
        "delete",
        id,
        async () => {
          await resumeApi.deleteResume(id);
          if (isCurrent(version))
            setResumes((previous) => previous.filter((item) => item.id !== id));
        },
        "Resume deleted successfully.",
      );
    },
    [isCurrent, mutate],
  );

  const current = ownerId === userId;
  return {
    resumes: current ? resumes : [],
    loading: !initialized || !current || loading,
    refreshing: current && refreshing,
    uploading: current && uploading,
    actionLoading: current ? actionLoading : null,
    actionType: current ? actionType : null,
    error: current ? error : null,
    uploadResume,
    setDefaultResume,
    deleteResume,
    refreshResumes,
  };
}
