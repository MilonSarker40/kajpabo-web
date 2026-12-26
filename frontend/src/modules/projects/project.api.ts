import apiClient from "@/lib/axios";
import API_ENDPOINTS from "@/lib/api-endpoints";

import type {
  Project,
  Proposal,
  CreateProjectPayload,
  UpdateProjectPayload,
  ProjectSearchParams,
  ProjectListResponse,
  CreateProposalPayload,
  ProposalDecisionPayload,
} from "./project.types";

export const projectApi = {
  // PUBLIC: open projects
  async getProjects(
    params: ProjectSearchParams = {},
  ): Promise<ProjectListResponse> {
    const response = await apiClient.get(API_ENDPOINTS.PROJECTS.LIST, {
      params,
    });

    return response.data.data;
  },

  // PUBLIC: project details
  async getProject(id: string): Promise<Project> {
    const response = await apiClient.get(API_ENDPOINTS.PROJECTS.DETAILS(id));

    return response.data.data;
  },

  // CLIENT: own projects
  async getMyProjects(): Promise<Project[]> {
    const response = await apiClient.get(API_ENDPOINTS.PROJECTS.MINE);

    return response.data.data;
  },

  // CLIENT: create project
  async createProject(payload: CreateProjectPayload): Promise<Project> {
    const response = await apiClient.post(
      API_ENDPOINTS.PROJECTS.CREATE,
      payload,
    );

    return response.data.data;
  },

  // CLIENT: update draft/rejected project
  async updateProject(
    id: string,
    payload: UpdateProjectPayload,
  ): Promise<Project> {
    const response = await apiClient.patch(
      API_ENDPOINTS.PROJECTS.UPDATE(id),
      payload,
    );

    return response.data.data;
  },

  // CLIENT: submit for admin review
  async submitProject(id: string): Promise<Project> {
    const response = await apiClient.post(API_ENDPOINTS.PROJECTS.SUBMIT(id));

    return response.data.data;
  },

  // EMPLOYEE: create proposal
  async createProposal(
    projectId: string,
    payload: CreateProposalPayload,
  ): Promise<Proposal> {
    const response = await apiClient.post(
      API_ENDPOINTS.PROJECTS.CREATE_PROPOSAL(projectId),
      payload,
    );

    return response.data.data;
  },

  // EMPLOYEE: own proposals
  async getMyProposals(): Promise<Proposal[]> {
    const response = await apiClient.get(API_ENDPOINTS.PROJECTS.MY_PROPOSALS);

    return response.data.data;
  },

  // CLIENT: proposals for own project
  async getProjectProposals(projectId: string): Promise<Proposal[]> {
    const response = await apiClient.get(
      API_ENDPOINTS.PROJECTS.PROPOSALS(projectId),
    );

    return response.data.data;
  },

  // CLIENT: accept/reject proposal
  async decideProposal(
    projectId: string,
    proposalId: string,
    payload: ProposalDecisionPayload,
  ): Promise<Proposal> {
    const response = await apiClient.patch(
      API_ENDPOINTS.PROJECTS.DECIDE_PROPOSAL(projectId, proposalId),
      payload,
    );

    return response.data.data;
  },
};

export default projectApi;
