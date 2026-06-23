import { apiRequest } from './client';
import type { Signal, SignalFeedResponse, SignalFilters, SignalStatus } from '../types';

export function getSignalsFeed(
  filters: SignalFilters,
  cursor: string | null,
  limit = 15,
  signal?: AbortSignal,
): Promise<SignalFeedResponse> {
  const params = new URLSearchParams();
  params.set('limit', String(Math.min(limit, 30)));
  if (cursor) params.set('cursor', cursor);
  if (filters.signalType) params.set('signalType', filters.signalType);
  if (filters.severity) params.set('severity', filters.severity);
  if (filters.status) params.set('status', filters.status);
  if (filters.q) params.set('q', filters.q);
  return apiRequest<SignalFeedResponse>(`/signals/feed?${params.toString()}`, {}, signal);
}

export function getSignal(id: string, signal?: AbortSignal): Promise<Signal> {
  return apiRequest<Signal>(`/signals/${id}`, {}, signal);
}

export function updateSignalStatus(id: string, status: SignalStatus): Promise<Signal> {
  return apiRequest<Signal>(`/signals/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}
