import type { ApiError } from '../types';
import {
  MOCK_AUTH,
  MOCK_USER,
  MOCK_DASHBOARD,
  MOCK_SECTORS,
  getMockTropelsPage,
  getMockTropel,
  getMockSignalFeed,
  getMockSignal,
  getMockStory,
} from './mockData';

const BASE_URL = import.meta.env.VITE_API_BASE_URL as string;
export const IS_MOCK = import.meta.env.VITE_MOCK === 'true';

// ─── Error class ──────────────────────────────────────────────────────────────
export class ApiException extends Error {
  public readonly statusCode: number;
  public readonly apiError: ApiError | null;

  constructor(statusCode: number, apiError: ApiError | null, message?: string) {
    super(message ?? apiError?.message ?? `HTTP ${statusCode}`);
    this.statusCode = statusCode;
    this.apiError = apiError;
    this.name = 'ApiException';
    Object.setPrototypeOf(this, ApiException.prototype);
  }
}

async function parseError(res: Response): Promise<ApiException> {
  try {
    const data = (await res.json()) as ApiError;
    return new ApiException(res.status, data);
  } catch {
    return new ApiException(res.status, null, res.statusText);
  }
}

// ─── Mock router ──────────────────────────────────────────────────────────────
function mockDelay<T>(data: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(data), 200 + Math.random() * 300));
}

function handleMock<T>(path: string, options: RequestInit): Promise<T> | null {
  // Auth
  if (path === '/auth/login') return mockDelay(MOCK_AUTH as unknown as T);
  if (path === '/auth/me') return mockDelay(MOCK_USER as unknown as T);

  // Dashboard
  if (path === '/dashboard/summary') return mockDelay(MOCK_DASHBOARD as unknown as T);

  // Tropels list
  if (path.startsWith('/tropels?')) {
    const url = new URL(`http://x${path}`);
    const page = Number(url.searchParams.get('page') ?? 0);
    const size = Number(url.searchParams.get('size') ?? 20);
    return mockDelay(getMockTropelsPage(page, size) as unknown as T);
  }

  // Tropel detail
  const tropelMatch = path.match(/^\/tropels\/([^?/]+)$/);
  if (tropelMatch) return mockDelay(getMockTropel(tropelMatch[1]) as unknown as T);

  // Signals feed
  if (path.startsWith('/signals/feed')) {
    const url = new URL(`http://x${path}`);
    const cursor = url.searchParams.get('cursor');
    const limit = Number(url.searchParams.get('limit') ?? 15);
    return mockDelay(getMockSignalFeed(cursor, limit) as unknown as T);
  }

  // Signal status PATCH
  const signalPatchMatch = path.match(/^\/signals\/([^?/]+)\/status$/);
  if (signalPatchMatch && options.method === 'PATCH') {
    const body = JSON.parse(options.body as string) as { status: string };
    const sig = getMockSignal(signalPatchMatch[1]);
    return mockDelay({ ...sig, status: body.status, updatedAt: new Date().toISOString() } as unknown as T);
  }

  // Signal detail
  const signalMatch = path.match(/^\/signals\/([^?/]+)$/);
  if (signalMatch) return mockDelay(getMockSignal(signalMatch[1]) as unknown as T);

  // Sectors list
  if (path === '/sectors') return mockDelay(MOCK_SECTORS as unknown as T);

  // Sector story
  const storyMatch = path.match(/^\/sectors\/([^?/]+)\/story$/);
  if (storyMatch) return mockDelay(getMockStory(storyMatch[1]) as unknown as T);

  return null; // unhandled
}

// ─── Real fetch ───────────────────────────────────────────────────────────────
export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  signal?: AbortSignal,
): Promise<T> {
  // Mock mode intercept
  if (IS_MOCK) {
    const result = handleMock<T>(path, options);
    if (result !== null) return result;
  }

  const token = localStorage.getItem('tropelcare_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
    signal,
  });

  if (!res.ok) {
    throw await parseError(res);
  }

  if (res.status === 204) {
    return undefined as unknown as T;
  }

  return (await res.json()) as T;
}
