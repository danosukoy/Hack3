import { apiRequest } from './client';
import type { Tropel, TropelFilters, TropelsPage } from '../types';

export function getTropels(filters: TropelFilters, signal?: AbortSignal): Promise<TropelsPage> {
  const params = new URLSearchParams();
  params.set('page', String(filters.page));
  params.set('size', String(filters.size));
  params.set('sort', filters.sort);
  if (filters.species) params.set('species', filters.species);
  if (filters.vitalState) params.set('vitalState', filters.vitalState);
  if (filters.sectorId) params.set('sectorId', filters.sectorId);
  if (filters.q) params.set('q', filters.q.slice(0, 80));
  return apiRequest<TropelsPage>(`/tropels?${params.toString()}`, {}, signal);
}

export function getTropel(id: string, signal?: AbortSignal): Promise<Tropel> {
  return apiRequest<Tropel>(`/tropels/${id}`, {}, signal);
}
