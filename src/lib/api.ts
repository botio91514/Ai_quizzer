export const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || "http://localhost:3001";

export type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";

export async function apiRequest<T = any>(path: string, options: {
  method?: HttpMethod;
  body?: any;
  token?: string | null;
  headers?: Record<string, string>;
} = {}): Promise<T> {
  const { method = "GET", body, token, headers = {} } = options;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
    credentials: "include",
  });

  const data = await res.json().catch(() => ({} as any));
  if (!res.ok) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  return data as T;
}

export function saveToken(token: string) {
  localStorage.setItem("auth_token", token);
}

export function getToken(): string | null {
  return localStorage.getItem("auth_token");
}

export function clearToken() {
  localStorage.removeItem("auth_token");
}

// Quiz Attempts API
export async function submitQuizAttempt(quizData: {
  quizId: string;
  answers: { questionId: string; selectedAnswer: number | string; timeSpent: number }[];
  timeSpent: number;
}) {
  return apiRequest("/api/attempts/submit", {
    method: "POST",
    body: quizData,
    token: getToken(),
  });
}

export async function getUserQuizAttempts(userId: string, filters?: {
  quizId?: string;
  isCompleted?: boolean;
  page?: number;
  limit?: number;
}) {
  const params = new URLSearchParams();
  if (filters?.quizId) params.append("quizId", filters.quizId);
  if (filters?.isCompleted !== undefined) params.append("isCompleted", filters.isCompleted.toString());
  if (filters?.page) params.append("page", filters.page.toString());
  if (filters?.limit) params.append("limit", filters.limit.toString());

  return apiRequest(`/api/attempts/user/${userId}?${params.toString()}`, {
    token: getToken(),
  });
}

export async function getQuizAttempt(attemptId: string) {
  return apiRequest(`/api/attempts/${attemptId}`, {
    token: getToken(),
  });
}

// Leaderboard API
export async function getGlobalLeaderboard(limit = 50) {
  return apiRequest(`/api/leaderboard?limit=${limit}`);
}

export async function getWeeklyLeaderboard(limit = 20) {
  return apiRequest(`/api/leaderboard/weekly?limit=${limit}`);
}

export async function getCategoryLeaderboard(categoryId: string, limit = 20) {
  return apiRequest(`/api/leaderboard/category/${categoryId}?limit=${limit}`);
}

export async function getLeaderboardStats() {
  return apiRequest("/api/leaderboard/stats");
}

export async function getUserRank(userId: string) {
  return apiRequest(`/api/leaderboard/user/${userId}`, {
    token: getToken(),
  });
}

// Quiz API (enhanced)
export async function getQuizById(quizId: string) {
  return apiRequest(`/api/quizzes/${quizId}`);
}

export async function getQuizQuestions(quizId: string) {
  return apiRequest(`/api/quizzes/${quizId}/questions`);
}

export async function getQuizzes(filters?: {
  categoryId?: string;
  difficulty?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const params = new URLSearchParams();
  if (filters?.categoryId) params.append("categoryId", filters.categoryId);
  if (filters?.difficulty) params.append("difficulty", filters.difficulty);
  if (filters?.search) params.append("search", filters.search);
  if (filters?.page) params.append("page", filters.page.toString());
  if (filters?.limit) params.append("limit", filters.limit.toString());

  return apiRequest(`/api/quizzes?${params.toString()}`, {
    token: getToken(),
  });
}

export async function createQuiz(payload: {
  title: string;
  description?: string;
  categoryId?: string;
  difficulty?: string;
  timeLimit?: number;
  passingScore?: number;
  questions: Array<{
    questionText: string;
    questionType: string;
    points?: number;
    explanation?: string;
    answers?: Array<{ answerText: string; isCorrect: boolean; order?: number }>;
  }>;
}) {
  return apiRequest(`/api/quizzes`, {
    method: "POST",
    body: payload,
    token: getToken(),
  });
}

export async function getCategories() {
  return apiRequest("/api/quizzes/categories");
}

// User Profile API
export async function getUserProfile() {
  return apiRequest("/api/users/profile", {
    token: getToken(),
  });
}

export async function updateUserProfile(profileData: {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
}) {
  return apiRequest("/api/users/profile", {
    method: "PUT",
    body: profileData,
    token: getToken(),
  });
}

export async function getDashboardStats() {
  return apiRequest("/api/users/dashboard-stats", {
    token: getToken(),
  });
}

export async function getRecentQuizzes() {
  return apiRequest("/api/users/recent-quizzes", {
    token: getToken(),
  });
}

export async function getUserAchievements() {
  return apiRequest("/api/users/achievements", {
    token: getToken(),
  });
}

export async function getLearningInsights() {
  return apiRequest("/api/users/learning-insights", {
    token: getToken(),
  });
}

// AI helpers
export async function getHint(quizId: string, questionId: string) {
  return apiRequest("/api/ai/hint", {
    method: "POST",
    body: { quizId, questionId },
    token: getToken(),
  });
}

export async function getResultSuggestions(attemptId: string) {
  return apiRequest(`/api/ai/suggestions/${attemptId}`, {
    token: getToken(),
  });
}

export async function generateQuizWithAI(payload: {
  topic: string;
  grade?: string;
  difficulty?: string;
  numQuestions?: number;
}) {
  return apiRequest(`/api/ai/generate-quiz`, {
    method: "POST",
    body: payload,
    token: getToken(),
  });
}