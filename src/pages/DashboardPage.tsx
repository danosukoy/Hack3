import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getDashboardSummary } from '../api/dashboard';
import type { DashboardSummary } from '../types';
import { ApiException } from '../api/client';

const SEVERITY_COLORS: Record<string, string> = {
  LEVE: 'var(--severity-leve)',
  MODERADO: 'var(--severity-moderado)',
  GRAVE: 'var(--severity-grave)',
  CRITICO: 'var(--severity-critico)',
};

function SeverityBar({ label, count, max }: { label: string; count: number; max: number }) {
  const pct = max > 0 ? (count / max) * 100 : 0;
  return (
    <div className="severity-row">
      <span className="severity-label">{label}</span>
      <div className="severity-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${label}: ${count}`}>
        <div className="severity-fill" style={{ width: `${pct}%`, background: SEVERITY_COLORS[label] }} />
      </div>
      <span className="severity-count">{count}</span>
    </div>
  );
}

function KpiSkeleton() {
  return (
    <div className="kpi-grid">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="kpi-card">
          <div className="skeleton" style={{ height: 12, width: 80, marginBottom: 14 }} />
          <div className="skeleton" style={{ height: 32, width: 60 }} />
        </div>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    getDashboardSummary()
      .then(setData)
      .catch((err) => {
        if (err instanceof ApiException) setError(err.message);
        else setError('No se pudo cargar el dashboard.');
      })
      .finally(() => setLoading(false));
  }, []);

  const maxSeverity = data
    ? Math.max(...Object.values(data.signalsBySeverity))
    : 1;

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">
          👋 Bienvenido, {user?.displayName ?? 'Operador'}
        </h1>
        <p className="page-subtitle">
          {user?.teamCode} · Vista general de operaciones en tiempo real
        </p>
      </div>

      {/* Error */}
      {error && (
        <div className="alert alert-error" role="alert" id="dashboard-error" style={{ marginBottom: 24 }}>
          <span aria-hidden="true">⚠️</span> {error}
          <button
            className="btn btn-sm btn-secondary"
            style={{ marginLeft: 'auto' }}
            onClick={() => { setError(''); setLoading(true); getDashboardSummary().then(setData).catch(() => setError('Error al reintentar.')).finally(() => setLoading(false)); }}
            id="btn-dashboard-retry"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* KPIs */}
      {loading ? (
        <KpiSkeleton />
      ) : data && (
        <>
          <div className="kpi-grid" role="region" aria-label="Indicadores clave">
            <div className="kpi-card" style={{ '--kpi-color': 'var(--accent)' } as React.CSSProperties}>
              <div className="kpi-label">Total Tropeles</div>
              <div className="kpi-value" id="kpi-total-tropels">{data.totalTropels}</div>
              <div className="kpi-sub">en tu workspace</div>
              <div className="kpi-icon" aria-hidden="true">🦎</div>
            </div>

            <div className="kpi-card" style={{ '--kpi-color': 'var(--danger)' } as React.CSSProperties}>
              <div className="kpi-label">Tropeles Críticos</div>
              <div className="kpi-value" id="kpi-critical-tropels" style={{ color: 'var(--danger)' }}>
                {data.criticalTropels}
              </div>
              <div className="kpi-sub">requieren atención</div>
              <div className="kpi-icon" aria-hidden="true">🚨</div>
            </div>

            <div className="kpi-card" style={{ '--kpi-color': 'var(--warning)' } as React.CSSProperties}>
              <div className="kpi-label">Señales Abiertas</div>
              <div className="kpi-value" id="kpi-open-signals" style={{ color: 'var(--warning)' }}>
                {data.openSignals}
              </div>
              <div className="kpi-sub">sin atender</div>
              <div className="kpi-icon" aria-hidden="true">📡</div>
            </div>

            <div className="kpi-card" style={{ '--kpi-color': 'var(--success)' } as React.CSSProperties}>
              <div className="kpi-label">Estabilidad Media</div>
              <div className="kpi-value" id="kpi-stability" style={{ color: 'var(--success)' }}>
                {data.sectorStabilityAvg}%
              </div>
              <div className="kpi-sub">promedio de sectores</div>
              <div className="kpi-icon" aria-hidden="true">🛡️</div>
            </div>
          </div>

          {/* Severity breakdown */}
          <div className="card" style={{ marginTop: 24 }} role="region" aria-label="Distribución de severidad">
            <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 20 }}>Señales por Severidad</h2>
            <div className="severity-bar">
              {(Object.entries(data.signalsBySeverity) as [string, number][]).map(([key, val]) => (
                <SeverityBar key={key} label={key} count={val} max={maxSeverity} />
              ))}
            </div>
          </div>

          <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 16, textAlign: 'right' }}>
            Actualizado: {new Date(data.generatedAt).toLocaleString('es-ES')}
          </p>
        </>
      )}

      {!loading && !data && !error && (
        <div className="state-screen">
          <div className="state-icon" aria-hidden="true">📭</div>
          <div className="state-title">Sin datos disponibles</div>
        </div>
      )}
    </div>
  );
}
