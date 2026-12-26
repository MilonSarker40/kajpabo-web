import { create } from "zustand";
import axios from "axios";

import projectApi from "./project.api";

import type {
  Project,
  Proposal,
  CreateProjectPayload,
  UpdateProjectPayload,
  ProjectSearchParams,
  ProjectPagination,
  CreateProposalPayload,
  ProposalDecisionPayload,
} from "./project.types";

interface ProjectStore {
  projects: Project[];
  myProjects: Project[];
  selectedProject: Project | null;
  pagination: ProjectPagination | null;

  myProposals: Proposal[];
  projectProposals: Proposal[];

  loading: boolean;
  submitting: boolean;
  error: string | null;
  successMessage: string | null;

  fetchProjects: (params?: ProjectSearchParams) => Promise<void>;
  fetchProject: (id: string) => Promise<void>;
  fetchMyProjects: () => Promise<void>;
  createProject: (payload: CreateProjectPayload) => Promise<Project>;
  updateProject: (
    id: string,
    payload: UpdateProjectPayload,
  ) => Promise<Project>;
  submitProject: (id: string) => Promise<Project>;

  createProposal: (
    projectId: string,
    payload: CreateProposalPayload,
  ) => Promise<Proposal>;
  fetchMyProposals: () => Promise<void>;
  fetchProjectProposals: (projectId: string) => Promise<void>;
  decideProposal: (
    projectId: string,
    proposalId: string,
    payload: ProposalDecisionPayload,
  ) => Promise<Proposal>;

  clearMessages: () => void;
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message || error.message || "Something went wrong"
    );
  }

  return error instanceof Error ? error.message : "Something went wrong";
}

export const useProjectStore = create<ProjectStore>((set) => ({
  projects: [],
  myProjects: [],
  selectedProject: null,
  pagination: null,

  myProposals: [],
  projectProposals: [],

  loading: false,
  submitting: false,
  error: null,
  successMessage: null,

  // ======================================
  // PUBLIC PROJECTS
  // ======================================

  fetchProjects: async (params = {}) => {
    set({ loading: true, error: null });

    try {
      const result = await projectApi.getProjects(params);

      set({
        projects: result.items,
        pagination: result.pagination,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ======================================
  // PROJECT DETAILS
  // ======================================

  fetchProject: async (id) => {
    set({
      loading: true,
      error: null,
      selectedProject: null,
    });

    try {
      const project = await projectApi.getProject(id);

      set({
        selectedProject: project,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ======================================
  // CLIENT PROJECTS
  // ======================================

  fetchMyProjects: async () => {
    set({ loading: true, error: null });

    try {
      const myProjects = await projectApi.getMyProjects();

      set({
        myProjects,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ======================================
  // CREATE PROJECT
  // ======================================

  createProject: async (payload) => {
    set({
      submitting: true,
      error: null,
      successMessage: null,
    });

    try {
      const project = await projectApi.createProject(payload);

      set((state) => ({
        myProjects: [project, ...state.myProjects],
        submitting: false,
        successMessage: "Project created successfully.",
      }));

      return project;
    } catch (error) {
      set({
        submitting: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ======================================
  // UPDATE PROJECT
  // ======================================

  updateProject: async (id, payload) => {
    set({
      submitting: true,
      error: null,
      successMessage: null,
    });

    try {
      const updated = await projectApi.updateProject(id, payload);

      set((state) => ({
        myProjects: state.myProjects.map((item) =>
          item.id === id ? updated : item,
        ),
        selectedProject:
          state.selectedProject?.id === id ? updated : state.selectedProject,
        submitting: false,
        successMessage: "Project updated successfully.",
      }));

      return updated;
    } catch (error) {
      set({
        submitting: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ======================================
  // SUBMIT PROJECT
  // ======================================

  submitProject: async (id) => {
    set({
      submitting: true,
      error: null,
      successMessage: null,
    });

    try {
      const updated = await projectApi.submitProject(id);

      set((state) => ({
        myProjects: state.myProjects.map((item) =>
          item.id === id ? updated : item,
        ),
        submitting: false,
        successMessage: "Project submitted for admin review.",
      }));

      return updated;
    } catch (error) {
      set({
        submitting: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ======================================
  // CREATE PROPOSAL
  // ======================================

  createProposal: async (projectId, payload) => {
    set({
      submitting: true,
      error: null,
      successMessage: null,
    });

    try {
      const proposal = await projectApi.createProposal(projectId, payload);

      set((state) => ({
        myProposals: [proposal, ...state.myProposals],
        submitting: false,
        successMessage: "Proposal submitted successfully.",
      }));

      return proposal;
    } catch (error) {
      set({
        submitting: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ======================================
  // EMPLOYEE PROPOSALS
  // ======================================

  fetchMyProposals: async () => {
    set({ loading: true, error: null });

    try {
      const myProposals = await projectApi.getMyProposals();

      set({
        myProposals,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ======================================
  // CLIENT PROJECT PROPOSALS
  // ======================================

  fetchProjectProposals: async (projectId) => {
    set({
      loading: true,
      error: null,
    });

    try {
      const projectProposals = await projectApi.getProjectProposals(projectId);

      set({
        projectProposals,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // ======================================
  // ACCEPT / REJECT PROPOSAL
  // ======================================

  decideProposal: async (projectId, proposalId, payload) => {
    set({
      submitting: true,
      error: null,
      successMessage: null,
    });

    try {
      const updated = await projectApi.decideProposal(
        projectId,
        proposalId,
        payload,
      );

      set((state) => ({
        projectProposals: state.projectProposals.map((item) =>
          item.id === proposalId
            ? { ...item, ...updated }
            : payload.status === "ACCEPTED" && item.status === "PENDING"
              ? { ...item, status: "REJECTED" }
              : item,
        ),
        submitting: false,
        successMessage: `Proposal ${payload.status.toLowerCase()} successfully.`,
      }));

      return updated;
    } catch (error) {
      set({
        submitting: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  clearMessages: () => {
    set({
      error: null,
      successMessage: null,
    });
  },
}));
