import { API_BASE_URL } from "@/lib/api";

export type UserRole = "CUSTOMER" | "ADMIN";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt?: string;
}

interface AuthApiResponse {
  success: boolean;
  message?: string;
  data?: {
    user: AuthUser;
  };
}

async function parseAuthResponse(response: Response): Promise<AuthApiResponse> {
  let payload: AuthApiResponse;
  try {
    payload = (await response.json()) as AuthApiResponse;
  } catch {
    throw new Error("Unexpected response from authentication server.");
  }

  if (!response.ok || !payload.success) {
    throw new Error(payload.message || "Authentication request failed.");
  }

  return payload;
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthUser> {
  const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(input),
  });

  const payload = await parseAuthResponse(response);
  if (!payload.data?.user) {
    throw new Error("Account created, but user details were missing.");
  }
  return payload.data.user;
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthUser> {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(input),
  });

  const payload = await parseAuthResponse(response);
  if (!payload.data?.user) {
    throw new Error("Login succeeded, but user details were missing.");
  }
  return payload.data.user;
}

export async function logoutUser(): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/auth/logout`, {
    method: "POST",
    credentials: "include",
  });
  await parseAuthResponse(response);
}

export async function fetchCurrentUser(
  signal?: AbortSignal
): Promise<AuthUser | null> {
  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "include",
    cache: "no-store",
    signal,
  });

  if (response.status === 401) {
    return null;
  }

  const payload = await parseAuthResponse(response);
  return payload.data?.user ?? null;
}
