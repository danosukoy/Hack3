import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getTropel } from '../api/tropels';
import { ApiException } from '../api/client';
import type { Tropel, VitalState } from '../types';

function vitalBadgeClass(state: VitalState) {
  return {
    ESTABLE: 'badge badge-estable',
    HAMBRIENTO: 'badge badge-hambriento',
    AGITADO: 'badge badge-agitado',
    MUTANDO: 'badge badge-mutando',
    CRITICO: 'badge badge-critico-state',
  }[state];
}

export default function TropelDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tropel, setTropel] = useState<Tropel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getTropel(id, controller.signal)
      .then(setTropel)
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        if (err instanceof ApiException) setError(err.message);
        else setError('No se pudo cargar el Tropel.');
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [id]);

  return (
    <div className="page-container">
      <button className="back-btn" id="btn-back-tropels" onClick={() => navigate(-1)} aria-label="Volver a Tropeles">
        ← Volver a Tropeles
      </button>

      {loading && (
        <div className="card">
          <div className="skeleton" style={{ height: 28, width: 200, marginBottom: 16 }} />
          <div className="detail-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="detail-field">
                <div className="skeleton" style={{ height: 10, width: 80, marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 18, width: 120 }} />
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert" id="tropel-error">
          <span aria-hidden="true">⚠️</span> {error}
          <button className="btn btn-sm btn-secondary" style={{ marginLeft: 'auto' }} onClick={() => navigate(-1)}>Volver</button>
        </div>
      )}

      {!loading && tropel && (
        <div className="card" role="main" aria-label={`Detalle de Tropel ${tropel.name}`}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 28 }}>
            <div>
              <h1 className="page-title" id="tropel-name">{tropel.name}</h1>
              <p className="page-subtitle">{tropel.species} · Sector {tropel.sector?.name}</p>
            </div>
            <span className={vitalBadgeClass(tropel.vitalState)} style={{ fontSize: 13, padding: '5px 14px' }}>
              {tropel.vitalState}
            </span>
          </div>

          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-field-label">Especie</div>
              <div className="detail-field-value" id="tropel-species">{tropel.species}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Guardián</div>
              <div className="detail-field-value" id="tropel-guardian">{tropel.guardianName}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Nivel de Energía</div>
              <div className="detail-field-value">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="energy-bar" style={{ flex: 1 }}>
                    <div className="energy-fill" style={{ width: `${tropel.energyLevel}%` }} />
                  </div>
                  <span id="tropel-energy">{tropel.energyLevel}</span>
                </div>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Índice de Caos</div>
              <div
                className="detail-field-value"
                id="tropel-chaos"
                style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: 22, color: tropel.chaosIndex > 70 ? 'var(--danger)' : tropel.chaosIndex > 40 ? 'var(--warning)' : 'var(--success)' }}
              >
                {tropel.chaosIndex}
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Etapa de Mutación</div>
              <div className="detail-field-value" id="tropel-mutation">Etapa {tropel.mutationStage}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Sector</div>
              <div className="detail-field-value" id="tropel-sector">
                {tropel.sector?.name} <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>({tropel.sector?.sectorCode})</span>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Creado</div>
              <div className="detail-field-value" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                {new Date(tropel.createdAt).toLocaleString('es-ES')}
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Actualizado</div>
              <div className="detail-field-value" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                {new Date(tropel.updatedAt).toLocaleString('es-ES')}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
