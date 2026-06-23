import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getSignalsFeed } from '../api/signals';
import { ApiException } from '../api/client';
import type { Signal, SignalFilters, SignalType, Severity, SignalStatus } from '../types';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const SIGNAL_TYPES: SignalType[] = [
  'HAMBRE', 'ABANDONO', 'MUTACION', 'FUGA',
  'CONFLICTO', 'REPRODUCCION_MASIVA', 'SENAL_CORRUPTA',
];
const SEVERITIES: Severity[] = ['LEVE', 'MODERADO', 'GRAVE', 'CRITICO'];
const STATUSES: SignalStatus[] = ['RECIBIDA', 'PROCESANDO', 'ATENDIDA'];

const SIGNAL_ICONS: Record<SignalType, string> = {
  HAMBRE: '🍖', ABANDONO: '💔', MUTACION: '🧬', FUGA: '💨',
  CONFLICTO: '⚔️', REPRODUCCION_MASIVA: '🌿', SENAL_CORRUPTA: '⚡',
};

function severityBadge(s: Severity) {
  const cls = { LEVE: 'badge-leve', MODERADO: 'badge-moderado', GRAVE: 'badge-grave', CRITICO: 'badge-critico' }[s];
  return <span className={`badge ${cls}`}>{s}</span>;
}
function statusBadge(s: SignalStatus) {
  const cls = { RECIBIDA: 'badge-recibida', PROCESANDO: 'badge-procesando', ATENDIDA: 'badge-atendida' }[s];
  return <span className={`badge ${cls}`}>{s}</span>;
}
function severityBg(s: Severity) {
  return { LEVE: 'rgba(16,185,129,0.12)', MODERADO: 'rgba(245,158,11,0.12)', GRAVE: 'rgba(249,115,22,0.12)', CRITICO: 'rgba(239,68,68,0.12)' }[s];
}

function filtersFromParams(p: URLSearchParams): SignalFilters {
  return {
    signalType: (p.get('signalType') as SignalType) || undefined,
    severity: (p.get('severity') as Severity) || undefined,
    status: (p.get('status') as SignalStatus) || undefined,
    q: p.get('q') || undefined,
  };
}
function filtersToParams(f: SignalFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.signalType) p.set('signalType', f.signalType);
  if (f.severity) p.set('severity', f.severity);
  if (f.status) p.set('status', f.status);
  if (f.q) p.set('q', f.q);
  return p;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function SignalsFeedPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = filtersFromParams(searchParams);

  const [items, setItems] = useState<Signal[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [totalEstimate, setTotalEstimate] = useState(0);
  const [loadingFirst, setLoadingFirst] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [pageError, setPageError] = useState('');
  const [searchInput, setSearchInput] = useState(filters.q ?? '');

  const inFlightRef = useRef(false);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const seenIds = useRef(new Set<string>());
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset feed when filters change
  const filtersKey = searchParams.toString();

  function resetFeed() {
    setItems([]);
    setCursor(null);
    setHasMore(true);
    setPageError('');
    seenIds.current.clear();
  }

  // Load first page whenever filters change
  useEffect(() => {
    resetFeed();
    setLoadingFirst(true);
    const controller = new AbortController();
    inFlightRef.current = true;

    getSignalsFeed(filtersFromParams(searchParams), null, 15, controller.signal)
      .then((res) => {
        const unique = res.items.filter((s) => !seenIds.current.has(s.id));
        unique.forEach((s) => seenIds.current.add(s.id));
        setItems(unique);
        setCursor(res.nextCursor);
        setHasMore(res.hasMore);
        setTotalEstimate(res.totalEstimate);
      })
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        setPageError(err instanceof ApiException ? err.message : 'Error al cargar el feed.');
      })
      .finally(() => {
        setLoadingFirst(false);
        inFlightRef.current = false;
      });

    return () => { controller.abort(); inFlightRef.current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey]);

  // Load more pages
  const loadMore = useCallback(() => {
    if (inFlightRef.current || !hasMore || loadingFirst) return;
    inFlightRef.current = true;
    setLoadingMore(true);
    setPageError('');

    const currentFilters = filtersFromParams(searchParams);
    getSignalsFeed(currentFilters, cursor, 15)
      .then((res) => {
        const unique = res.items.filter((s) => !seenIds.current.has(s.id));
        unique.forEach((s) => seenIds.current.add(s.id));
        setItems((prev) => [...prev, ...unique]);
        setCursor(res.nextCursor);
        setHasMore(res.hasMore);
      })
      .catch((err) => {
        if (err instanceof ApiException) setPageError(err.message);
        else setPageError('Error al cargar más señales.');
      })
      .finally(() => {
        setLoadingMore(false);
        inFlightRef.current = false;
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor, hasMore, loadingFirst, filtersKey]);

  // Intersection observer for infinite scroll
  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) loadMore(); },
      { rootMargin: '200px' },
    );
    if (sentinelRef.current) observerRef.current.observe(sentinelRef.current);
    return () => observerRef.current?.disconnect();
  }, [loadMore]);

  function updateFilter(key: keyof SignalFilters, value: string) {
    const next = filtersFromParams(searchParams);
    (next as Record<string, unknown>)[key] = value || undefined;
    setSearchParams(filtersToParams(next), { replace: true });
  }

  function handleSearch(val: string) {
    setSearchInput(val);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => updateFilter('q', val), 350);
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">📡 Feed de Señales</h1>
        <p className="page-subtitle">
          {totalEstimate > 0 ? `~${totalEstimate} señales estimadas` : 'Cargando...'}
        </p>
      </div>

      {/* Filters */}
      <div className="filters-bar" role="search" aria-label="Filtros de Señales">
        <div className="search-input-wrap">
          <span className="search-icon" aria-hidden="true">🔍</span>
          <input
            id="signals-search"
            className="form-input search-input"
            type="search"
            placeholder="Buscar señal..."
            value={searchInput}
            onChange={(e) => handleSearch(e.target.value)}
            aria-label="Buscar señal"
          />
        </div>
        <select id="filter-signal-type" className="form-select" style={{ width: 'auto', minWidth: 180 }} value={filters.signalType ?? ''} onChange={(e) => updateFilter('signalType', e.target.value)} aria-label="Filtrar por tipo">
          <option value="">Todos los tipos</option>
          {SIGNAL_TYPES.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <select id="filter-severity" className="form-select" style={{ width: 'auto', minWidth: 140 }} value={filters.severity ?? ''} onChange={(e) => updateFilter('severity', e.target.value)} aria-label="Filtrar por severidad">
          <option value="">Toda severidad</option>
          {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select id="filter-status" className="form-select" style={{ width: 'auto', minWidth: 140 }} value={filters.status ?? ''} onChange={(e) => updateFilter('status', e.target.value)} aria-label="Filtrar por estado">
          <option value="">Todos los estados</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Feed */}
      <div className="feed-list" role="feed" aria-label="Señales" aria-busy={loadingFirst}>
        {loadingFirst ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="signal-card" aria-hidden="true" style={{ cursor: 'default' }}>
              <div className="skeleton" style={{ width: 40, height: 40, borderRadius: 8, flexShrink: 0 }} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="skeleton" style={{ height: 14, width: '60%' }} />
                <div className="skeleton" style={{ height: 12, width: '40%' }} />
              </div>
            </div>
          ))
        ) : items.length === 0 && !pageError ? (
          <div className="state-screen">
            <div className="state-icon" aria-hidden="true">📭</div>
            <div className="state-title">Sin señales</div>
            <div className="state-msg">No hay señales para los filtros seleccionados.</div>
          </div>
        ) : (
          items.map((signal) => (
            <Link
              key={signal.id}
              to={`/signals/${signal.id}`}
              state={{ from: searchParams.toString() }}
              className="signal-card"
              id={`signal-card-${signal.id}`}
              aria-label={`Señal ${signal.signalType} de ${signal.tropel?.name}, severidad ${signal.severity}`}
            >
              <div className="signal-card-icon" style={{ background: severityBg(signal.severity) }}>
                {SIGNAL_ICONS[signal.signalType] ?? '📶'}
              </div>
              <div className="signal-card-body">
                <div className="signal-card-header">
                  <span className="signal-card-type">{signal.signalType.replace('_', ' ')}</span>
                  {severityBadge(signal.severity)}
                  {statusBadge(signal.status)}
                </div>
                <div className="signal-card-tropel">
                  🦎 {signal.tropel?.name} · {signal.tropel?.species}
                </div>
                <div className="signal-card-content">{signal.rawContent}</div>
                <div className="signal-card-footer">
                  <span className="signal-card-time">
                    {new Date(signal.createdAt).toLocaleString('es-ES')}
                  </span>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>

      {/* Error on later pages */}
      {pageError && (
        <div className="alert alert-error" role="alert" id="feed-error" style={{ marginTop: 16 }}>
          <span aria-hidden="true">⚠️</span> {pageError}
          <button
            className="btn btn-sm btn-secondary"
            style={{ marginLeft: 'auto' }}
            onClick={loadMore}
            id="btn-retry-feed"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Loading more spinner */}
      {loadingMore && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }} aria-live="polite" aria-busy="true">
          <div className="spinner spinner-lg" aria-label="Cargando más señales" />
        </div>
      )}

      {/* End of feed */}
      {!hasMore && !loadingFirst && items.length > 0 && (
        <div className="feed-end-msg" role="status">
          ✅ Has visto todas las señales ({items.length})
        </div>
      )}

      {/* Sentinel for infinite scroll */}
      <div ref={sentinelRef} style={{ height: 1 }} aria-hidden="true" />
    </div>
  );
}
