import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSectors } from '../api/sectors';
import { ApiException } from '../api/client';
import type { Sector, Climate } from '../types';

const CLIMATE_ICON: Record<Climate, string> = {
  PIXEL_FOREST: '🌳',
  NEON_CAVE: '🔮',
  CLOUD_AQUARIUM: '🐟',
  RETRO_ARCADE: '🕹️',
};
const CLIMATE_COLOR: Record<Climate, string> = {
  PIXEL_FOREST: '#10b981',
  NEON_CAVE: '#8b5cf6',
  CLOUD_AQUARIUM: '#06b6d4',
  RETRO_ARCADE: '#f59e0b',
};

export default function SectorsPage() {
  const navigate = useNavigate();
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    getSectors(controller.signal)
      .then((r) => setSectors(r.items))
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        setError(err instanceof ApiException ? err.message : 'Error al cargar sectores.');
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">🗺️ Sectores</h1>
        <p className="page-subtitle">Explora los sectores y sus historias</p>
      </div>

      {error && (
        <div className="alert alert-error" role="alert" id="sectors-error">
          <span aria-hidden="true">⚠️</span> {error}
        </div>
      )}

      <div
        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}
        role="list"
        aria-label="Lista de sectores"
      >
        {loading
          ? Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="card" style={{ minHeight: 160 }} aria-hidden="true">
                <div className="skeleton" style={{ height: 18, width: 120, marginBottom: 16 }} />
                <div className="skeleton" style={{ height: 12, width: 80, marginBottom: 12 }} />
                <div className="skeleton" style={{ height: 6, width: '100%', marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 10, width: 100 }} />
              </div>
            ))
          : sectors.map((sector) => {
              const stability = sector.stabilityLevel;
              const loadPct = sector.capacity > 0 ? (sector.currentLoad / sector.capacity) * 100 : 0;
              const clr = CLIMATE_COLOR[sector.climate];
              return (
                <article
                  key={sector.id}
                  className="card card-hover"
                  role="listitem"
                  id={`sector-card-${sector.id}`}
                  onClick={() => navigate(`/sectors/${sector.id}/story`)}
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && navigate(`/sectors/${sector.id}/story`)}
                  aria-label={`Ver historia del sector ${sector.name}`}
                  style={{ cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <span style={{ fontSize: 24 }}>{CLIMATE_ICON[sector.climate]}</span>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 15 }}>{sector.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{sector.sectorCode}</div>
                    </div>
                    <span style={{ marginLeft: 'auto', fontSize: 11, background: `${clr}22`, color: clr, border: `1px solid ${clr}44`, borderRadius: 99, padding: '2px 8px', fontWeight: 600 }}>
                      {sector.climate.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Stability */}
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                      <span>Estabilidad</span>
                      <span id={`stability-${sector.id}`}>{stability}%</span>
                    </div>
                    <div className="severity-track" role="progressbar" aria-valuenow={stability} aria-valuemin={0} aria-valuemax={100} aria-label={`Estabilidad ${stability}%`}>
                      <div className="severity-fill" style={{ width: `${stability}%`, background: stability > 60 ? 'var(--success)' : stability > 30 ? 'var(--warning)' : 'var(--danger)' }} />
                    </div>
                  </div>

                  {/* Capacity */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-secondary)' }}>
                    <span>Carga: {sector.currentLoad}/{sector.capacity}</span>
                    <span style={{ color: loadPct > 80 ? 'var(--danger)' : 'var(--text-muted)' }}>
                      {Math.round(loadPct)}%
                    </span>
                  </div>

                  <div style={{ marginTop: 16, fontSize: 12, color: 'var(--accent-light)', fontWeight: 500 }}>
                    Ver historia →
                  </div>
                </article>
              );
            })}
      </div>
    </div>
  );
}
