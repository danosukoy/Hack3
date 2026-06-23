import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getTropels } from '../api/tropels';
import { getSectors } from '../api/sectors';
import { ApiException } from '../api/client';
import type { Tropel, TropelFilters, Species, VitalState, SortOption, Sector } from '../types';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const SPECIES: Species[] = ['BLOBITO', 'CHISPA', 'GRUNON', 'DORMILON', 'GLITCHY'];
const VITAL_STATES: VitalState[] = ['ESTABLE', 'HAMBRIENTO', 'AGITADO', 'MUTANDO', 'CRITICO'];
const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'updatedAt,desc', label: 'Más recientes' },
  { value: 'name,asc', label: 'Nombre A-Z' },
  { value: 'chaosIndex,desc', label: 'Mayor caos' },
];
const PAGE_SIZES = [10, 20, 50] as const;

function vitalBadgeClass(state: VitalState) {
  return {
    ESTABLE: 'badge badge-estable',
    HAMBRIENTO: 'badge badge-hambriento',
    AGITADO: 'badge badge-agitado',
    MUTANDO: 'badge badge-mutando',
    CRITICO: 'badge badge-critico-state',
  }[state];
}

function filtersFromParams(params: URLSearchParams): TropelFilters {
  return {
    page: Math.max(0, Number(params.get('page') ?? 0)),
    size: ([10, 20, 50].includes(Number(params.get('size'))) ? Number(params.get('size')) : 20) as 10 | 20 | 50,
    species: (params.get('species') as Species) || undefined,
    vitalState: (params.get('vitalState') as VitalState) || undefined,
    sectorId: params.get('sectorId') || undefined,
    q: params.get('q') || undefined,
    sort: (params.get('sort') as SortOption) || 'updatedAt,desc',
  };
}

function filtersToParams(f: TropelFilters): URLSearchParams {
  const p = new URLSearchParams();
  p.set('page', String(f.page));
  p.set('size', String(f.size));
  p.set('sort', f.sort);
  if (f.species) p.set('species', f.species);
  if (f.vitalState) p.set('vitalState', f.vitalState);
  if (f.sectorId) p.set('sectorId', f.sectorId);
  if (f.q) p.set('q', f.q);
  return p;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function TropelsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = filtersFromParams(searchParams);

  const [tropels, setTropels] = useState<Tropel[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sectors, setSectors] = useState<Sector[]>([]);

  // For debounced search
  const [searchInput, setSearchInput] = useState(filters.q ?? '');
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load sectors once
  useEffect(() => {
    getSectors().then((r) => setSectors(r.items)).catch(() => {});
  }, []);

  // Fetch tropels - cancel obsolete requests
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    getTropels(filters, controller.signal)
      .then((page) => {
        setTropels(page.content);
        setTotalPages(page.totalPages);
        setTotalElements(page.totalElements);
      })
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        if (err instanceof ApiException) setError(err.message);
        else setError('No se pudieron cargar los Tropeles.');
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString()]);

  const updateFilter = useCallback(
    (key: string, value: string) => {
      const next = filtersFromParams(searchParams);
      const mutable = next as unknown as Record<string, unknown>;
      if (key !== 'page') mutable[key] = value || undefined;
      mutable['page'] = key === 'page' ? Number(value) : 0;
      setSearchParams(filtersToParams(mutable as unknown as TropelFilters), { replace: true });
    },
    [searchParams, setSearchParams],
  );

  function handleSearch(val: string) {
    setSearchInput(val);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      updateFilter('q', val);
    }, 350);
  }

  const start = filters.page * filters.size + 1;
  const end = Math.min((filters.page + 1) * filters.size, totalElements);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">🦎 Atlas de Tropeles</h1>
        <p className="page-subtitle">{totalElements > 0 ? `${totalElements} criaturas registradas` : 'Cargando...'}</p>
      </div>

      {/* Filters */}
      <div className="filters-bar" role="search" aria-label="Filtros de Tropeles">
        {/* Search */}
        <div className="search-input-wrap">
          <span className="search-icon" aria-hidden="true">🔍</span>
          <input
            id="tropels-search"
            className="form-input search-input"
            type="search"
            placeholder="Buscar Tropel..."
            value={searchInput}
            onChange={(e) => handleSearch(e.target.value)}
            aria-label="Buscar Tropel por nombre"
          />
        </div>

        {/* Species */}
        <select
          id="filter-species"
          className="form-select"
          style={{ width: 'auto', minWidth: 140 }}
          value={filters.species ?? ''}
          onChange={(e) => updateFilter('species', e.target.value)}
          aria-label="Filtrar por especie"
        >
          <option value="">Todas las especies</option>
          {SPECIES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>

        {/* Vital state */}
        <select
          id="filter-vital-state"
          className="form-select"
          style={{ width: 'auto', minWidth: 160 }}
          value={filters.vitalState ?? ''}
          onChange={(e) => updateFilter('vitalState', e.target.value)}
          aria-label="Filtrar por estado vital"
        >
          <option value="">Todos los estados</option>
          {VITAL_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>

        {/* Sector */}
        {sectors.length > 0 && (
          <select
            id="filter-sector"
            className="form-select"
            style={{ width: 'auto', minWidth: 160 }}
            value={filters.sectorId ?? ''}
            onChange={(e) => updateFilter('sectorId', e.target.value)}
            aria-label="Filtrar por sector"
          >
            <option value="">Todos los sectores</option>
            {sectors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}

        {/* Sort */}
        <select
          id="filter-sort"
          className="form-select"
          style={{ width: 'auto', minWidth: 160 }}
          value={filters.sort}
          onChange={(e) => updateFilter('sort', e.target.value)}
          aria-label="Ordenar por"
        >
          {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>

        {/* Page size */}
        <select
          id="filter-page-size"
          className="form-select"
          style={{ width: 'auto', minWidth: 90 }}
          value={filters.size}
          onChange={(e) => updateFilter('size', e.target.value)}
          aria-label="Resultados por página"
        >
          {PAGE_SIZES.map((n) => <option key={n} value={n}>{n} / pág</option>)}
        </select>
      </div>

      {/* Error */}
      {error && (
        <div className="alert alert-error" role="alert" id="tropels-error" style={{ marginBottom: 16 }}>
          <span aria-hidden="true">⚠️</span> {error}
        </div>
      )}

      {/* Table */}
      <div className="table-wrap" role="region" aria-label="Lista de Tropeles" aria-busy={loading}>
        <table className="data-table" aria-label="Tropeles">
          <thead>
            <tr>
              <th scope="col">Nombre</th>
              <th scope="col">Especie</th>
              <th scope="col">Estado vital</th>
              <th scope="col">Sector</th>
              <th scope="col">Guardián</th>
              <th scope="col">
                <button
                  className="data-table th sortable"
                  style={{ background: 'none', border: 'none', color: 'inherit', font: 'inherit', cursor: 'pointer', padding: 0 }}
                  onClick={() => updateFilter('sort', 'chaosIndex,desc')}
                  aria-label="Ordenar por índice de caos"
                >
                  Caos ↓
                </button>
              </th>
              <th scope="col">Energía</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: filters.size < 10 ? filters.size : 8 }).map((_, i) => (
                <tr key={i} aria-hidden="true">
                  {Array.from({ length: 7 }).map((_, j) => (
                    <td key={j}><div className="skeleton" style={{ height: 14, width: j === 0 ? 100 : 64 }} /></td>
                  ))}
                </tr>
              ))
            ) : tropels.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <div className="state-screen" style={{ padding: '48px 0' }}>
                    <div className="state-icon" aria-hidden="true">🔭</div>
                    <div className="state-title">Sin resultados</div>
                    <div className="state-msg">Prueba ajustando los filtros o la búsqueda.</div>
                  </div>
                </td>
              </tr>
            ) : (
              tropels.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => navigate(`/tropels/${t.id}`)}
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && navigate(`/tropels/${t.id}`)}
                  aria-label={`Ver detalle de ${t.name}`}
                  id={`row-tropel-${t.id}`}
                >
                  <td>
                    <div className="tropel-name">{t.name}</div>
                    <div className="tropel-species">Mutación {t.mutationStage}</div>
                  </td>
                  <td><span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{t.species}</span></td>
                  <td><span className={vitalBadgeClass(t.vitalState)}>{t.vitalState}</span></td>
                  <td><span style={{ fontSize: 13 }}>{t.sector?.name ?? '—'}</span></td>
                  <td><span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{t.guardianName}</span></td>
                  <td>
                    <span style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, color: t.chaosIndex > 70 ? 'var(--danger)' : t.chaosIndex > 40 ? 'var(--warning)' : 'var(--success)' }}>
                      {t.chaosIndex}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="energy-bar">
                        <div className="energy-fill" style={{ width: `${t.energyLevel}%` }} />
                      </div>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)', width: 30 }}>{t.energyLevel}</span>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <nav className="pagination" aria-label="Paginación de Tropeles">
          <div className="pagination-info" aria-live="polite">
            Mostrando {start}–{end} de {totalElements}
          </div>
          <div className="pagination-btns">
            <button
              id="btn-prev-page"
              className="page-btn"
              disabled={filters.page === 0}
              onClick={() => updateFilter('page', String(filters.page - 1))}
              aria-label="Página anterior"
            >
              ‹
            </button>
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
              const pg = totalPages <= 7
                ? i
                : filters.page < 4
                ? i
                : filters.page > totalPages - 5
                ? totalPages - 7 + i
                : filters.page - 3 + i;
              return (
                <button
                  key={pg}
                  className={`page-btn${pg === filters.page ? ' active' : ''}`}
                  onClick={() => updateFilter('page', String(pg))}
                  aria-label={`Página ${pg + 1}`}
                  aria-current={pg === filters.page ? 'page' : undefined}
                  id={`btn-page-${pg}`}
                >
                  {pg + 1}
                </button>
              );
            })}
            <button
              id="btn-next-page"
              className="page-btn"
              disabled={filters.page >= totalPages - 1}
              onClick={() => updateFilter('page', String(filters.page + 1))}
              aria-label="Página siguiente"
            >
              ›
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
