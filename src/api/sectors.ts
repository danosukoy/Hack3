import { apiRequest } from './client';
import type { SectorStoryResponse, SectorsResponse } from '../types';

export function getSectors(signal?: AbortSignal): Promise<SectorsResponse> {
  return apiRequest<SectorsResponse>('/sectors', {}, signal);
}

export function getSectorStory(id: string, signal?: AbortSignal): Promise<SectorStoryResponse> {
  return apiRequest<SectorStoryResponse>(`/sectors/${id}/story`, {}, signal);
}
