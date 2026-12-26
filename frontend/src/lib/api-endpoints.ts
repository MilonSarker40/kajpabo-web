const API_ENDPOINTS = {
  // ==========================================
  // PUBLIC
  // ==========================================

  PUBLIC: {
    STATS: "/public/stats",
  },

  // ==========================================
  // AUTHENTICATION
  // ==========================================

  AUTH: {
    REGISTER: "/auth/register",
    LOGIN: "/auth/login",
    SESSION: "/auth/session",
    ME: "/auth/me",
    REQUEST_OTP: "/auth/otp/request",
    VERIFY_OTP: "/auth/otp/verify",
    REFRESH: "/auth/refresh",
    LOGOUT: "/auth/logout",
  },

  // ==========================================
  // COMPANY
  // ==========================================

  COMPANY: {
    LIST: "/company",
    DETAILS: (id: string) => `/company/${id}`,
    CREATE: "/company",
    UPDATE: (id: string) => `/company/${id}`,
    DELETE: (id: string) => `/company/${id}`,
    UPLOAD_LOGO: (id: string) => `/company/${id}/logo`,
    DELETE_LOGO: (id: string) => `/company/${id}/logo`,
  },

  // ==========================================
  // EMPLOYEE PROFILE
  // ==========================================

  PROFILE: {
    ME: "/profiles/me",
    PROGRESS: "/profiles/me/progress",
    AVATAR: "/profiles/me/avatar",
    PUBLIC: (userId: string) => `/profiles/${userId}`,
  },

  // ==========================================
  // JOBS
  // ==========================================

  JOBS: {
    // PUBLIC JOBS
    LIST: "/jobs",
    DETAILS: (id: string) => `/jobs/${id}`,
    // CLIENT JOBS
    MINE: "/jobs/mine/list",
    CREATE: "/jobs",
    UPDATE: (id: string) => `/jobs/${id}`,
    // MULTI-STEP JOB POSTING
    CREATE_DRAFT: "/jobs/drafts",
    GET_DRAFT: (id: string) => `/jobs/drafts/${id}`,
    SAVE_DRAFT_STEP: (id: string) => `/jobs/drafts/${id}/step`,
    // JOB STATUS ACTIONS
    SUBMIT: (id: string) => `/jobs/${id}/submit`,
    CLOSE: (id: string) => `/jobs/${id}/close`,
  },

  // ==========================================
  // JOB CATEGORIES
  // ==========================================

  JOB_CATEGORIES: {
    LIST: "/job-categories",
    ACTIVE: "/job-categories/active",
    CREATE: "/job-categories",
    UPDATE: (id: string) => `/job-categories/${id}`,
    DELETE: (id: string) => `/job-categories/${id}`,
  },

  // ==========================================
  // PROJECTS
  // ==========================================

  PROJECTS: {
    // PUBLIC PROJECTS
    LIST: "/projects",
    DETAILS: (id: string) => `/projects/${id}`,
    // CLIENT PROJECTS
    MINE: "/projects/mine/list",
    CREATE: "/projects",
    UPDATE: (id: string) => `/projects/${id}`,
    SUBMIT: (id: string) => `/projects/${id}/submit`,
    // PROJECT PROPOSALS
    PROPOSALS: (projectId: string) => `/projects/${projectId}/proposals`,
    CREATE_PROPOSAL: (projectId: string) => `/projects/${projectId}/proposals`,
    MY_PROPOSALS: "/projects/mine/proposals",
    DECIDE_PROPOSAL: (projectId: string, proposalId: string) =>
      `/projects/${projectId}/proposals/${proposalId}`,
  },

  // ==========================================
  // JOB APPLICATIONS
  // ==========================================

  APPLICATIONS: {
    CREATE: "/applications",
    MINE: "/applications/mine/list",
    // CLIENT: JOB APPLICANTS
    JOB_APPLICANTS: (jobId: string) => `/applications/job/${jobId}`,
    // CLIENT: UPDATE APPLICATION STATUS
    UPDATE_STATUS: (id: string) => `/applications/${id}/status`,
    // EMPLOYEE: WITHDRAW APPLICATION
    WITHDRAW: (id: string) => `/applications/${id}/withdraw`,
    // APPLICATION DRAFT
    DRAFT: (jobId: string) => `/applications/draft/${jobId}`,
    // APPLICATION-ONLY RESUME UPLOAD
    RESUME_UPLOAD: "/applications/resume-upload",
  },

  // ==========================================
  // EMPLOYEE RATING & REVIEWS
  // ==========================================

  EMPLOYEE_REVIEWS: {
    // CLIENT: CREATE REVIEW
    CREATE: "/employee-reviews",
    // REVIEW OWNER: UPDATE REVIEW
    UPDATE: (id: string) => `/employee-reviews/${id}`,
    // CLIENT: MY REVIEWS
    MINE: "/employee-reviews/mine",
    // JOB OWNER: APPLICATION REVIEW
    APPLICATION: (applicationId: string) =>
      `/employee-reviews/application/${applicationId}`,
    // PUBLIC: EMPLOYEE REVIEWS
    EMPLOYEE: (employeeId: string) =>
      `/employee-reviews/employee/${employeeId}`,
    // PUBLIC: RATING SUMMARY
    SUMMARY: (employeeId: string) =>
      `/employee-reviews/employee/${employeeId}/summary`,
  },

  // ==========================================
  // RESUMES
  // ==========================================

  RESUMES: {
    LIST: "/resumes",
    CREATE: "/resumes",
    DEFAULT: (id: string) => `/resumes/${id}/default`,
    DELETE: (id: string) => `/resumes/${id}`,
  },

  // ==========================================
  // CV BUILDER
  // ==========================================

  CVS: {
    LIST: "/cvs",
    CREATE: "/cvs",
    DETAILS: (id: string) => `/cvs/${id}`,
    UPDATE: (id: string) => `/cvs/${id}`,
    DELETE: (id: string) => `/cvs/${id}`,
  },

  // ==========================================
  // SKILL SERVICE MARKETPLACE
  // ==========================================

  SKILLS: {
    // PUBLIC: APPROVED SKILL SERVICES
    LIST: "/skills",
    DETAILS: (idOrSlug: string) => `/skills/${idOrSlug}`,
    // EMPLOYEE: MY SKILL SERVICES
    MINE: "/skills/mine",
    // EMPLOYEE: CREATE SERVICE
    CREATE: "/skills",
    // EMPLOYEE: CREATE DRAFT
    CREATE_DRAFT: "/skills/draft",
    // EMPLOYEE: UPLOAD THUMBNAIL
    UPLOAD_THUMBNAIL: "/skills/upload-thumbnail",
    // EMPLOYEE: UPDATE SERVICE
    UPDATE: (id: string) => `/skills/${id}`,
    // EMPLOYEE: SUBMIT FOR ADMIN REVIEW
    SUBMIT: (id: string) => `/skills/${id}/submit`,
    // EMPLOYEE: PAUSE SERVICE
    PAUSE: (id: string) => `/skills/${id}/pause`,
    // EMPLOYEE: RESUME SERVICE
    RESUME: (id: string) => `/skills/${id}/resume`,
    // EMPLOYEE: DELETE SERVICE
    DELETE: (id: string) => `/skills/${id}`,
  },

  // ==========================================
  // HIRE REQUESTS
  // ==========================================

  HIRE_REQUESTS: {
    // CLIENT: SEND HIRE REQUEST
    CREATE: "/hire-requests",
    // CLIENT / EMPLOYEE: MY REQUESTS
    MINE: "/hire-requests/mine",
    // EMPLOYEE: ACCEPT OR REJECT REQUEST
    RESPOND: (id: string) => `/hire-requests/${id}/respond`,
    // CLIENT: CANCEL PENDING REQUEST
    CANCEL: (id: string) => `/hire-requests/${id}/cancel`,
  },

  // ==========================================
  // NOTIFICATIONS
  // ==========================================

  NOTIFICATIONS: {
    LIST: "/notifications",
    READ_ALL: "/notifications/read-all",
    READ: (id: string) => `/notifications/${id}/read`,
  },

  // ==========================================
  // CONVERSATIONS & MESSAGING
  // ==========================================

  CONVERSATIONS: {
    // GET MY CONVERSATIONS
    LIST: "/conversations",
    // GET CONVERSATION MESSAGES
    MESSAGES: (id: string) => `/conversations/${id}/messages`,
    // SEND MESSAGE
    SEND_MESSAGE: (id: string) => `/conversations/${id}/messages`,
    // MARK CONVERSATION AS READ
    MARK_READ: (id: string) => `/conversations/${id}/read`,
  },

  // ==========================================
  // ADMIN
  // ==========================================

  ADMIN: {
    // DASHBOARD
    DASHBOARD: "/admin/dashboard",
    // USER MANAGEMENT
    USERS: "/admin/users",
    UPDATE_USER_STATUS: (id: string) => `/admin/users/${id}/status`,
    // JOB MANAGEMENT
    PENDING_JOBS: "/admin/jobs/pending",
    REVIEW_JOB: (id: string) => `/admin/jobs/${id}/review`,
    // PROJECT MANAGEMENT
    PENDING_PROJECTS: "/admin/projects/pending",
    REVIEW_PROJECT: (id: string) => `/admin/projects/${id}/review`,
    // REPORT MANAGEMENT
    REPORTS: "/admin/reports",
    REVIEW_REPORT: (id: string) => `/admin/reports/${id}/review`,
    // AUDIT LOGS
    AUDIT_LOGS: "/admin/audit-logs",
  },
} as const;

// ==========================================
// DEFAULT EXPORT
// ==========================================

export default API_ENDPOINTS;
