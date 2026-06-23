import { apiRequest } from './client';
import type { AuthResponse, User } from '../types';

export function login(teamCode: string, email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ teamCode, email, password }),
  });
}

export function getMe(): Promise<User> {
  return apiRequest<User>('/auth/me');
}
