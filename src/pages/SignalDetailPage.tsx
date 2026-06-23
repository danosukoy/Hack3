import { useEffect, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { getSignal, updateSignalStatus } from '../api/signals';
import { ApiException } from '../api/client';
import type { Signal, SignalStatus } from '../types';

function statusBadgeClass(s: SignalStatus) {
  return { RECIBIDA: 'badge badge-recibida', PROCESANDO: 'badge badge-procesando', ATENDIDA: 'badge badge-atendida' }[s];
}
function severityBadgeClass(s: string) {
  return { LEVE: 'badge badge-leve', MODERADO: 'badge badge-moderado', GRAVE: 'badge badge-grave', CRITICO: 'badge badge-critico' }[s] ?? 'badge';
}

export default function SignalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const fromSearch = (location.state as { from?: string })?.from ?? '';

  const [signal, setSignal] = useState<Signal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState('');
  const [updateSuccess, setUpdateSuccess] = useState('');
  const [pendingStatus, setPendingStatus] = useState<SignalStatus | null>(null);

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getSignal(id, controller.signal)
      .then(setSignal)
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        setError(err instanceof ApiException ? err.message : 'No se pudo cargar la señal.');
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [id]);

  async function handleUpdateStatus(newStatus: SignalStatus) {
    if (!id) return;
    setPendingStatus(newStatus);
    setUpdating(true);
    setUpdateError('');
    setUpdateSuccess('');
    try {
      const updated = await updateSignalStatus(id, newStatus);
      setSignal(updated);
      setUpdateSuccess(`Estado actualizado a ${newStatus}`);
      setPendingStatus(null);
      setTimeout(() => setUpdateSuccess(''), 3000);
    } catch (err: any) {
      const isApiErr = err instanceof ApiException || (err && typeof err === 'object' && 'statusCode' in err);
      setUpdateError(isApiErr ? err.message : 'Error al actualizar el estado.');
    } finally {
      setUpdating(false);
    }
  }

  function goBack() {
    // Preserve scroll position by restoring search params
    navigate(`/signals${fromSearch ? `?${fromSearch}` : ''}`, { replace: true });
  }

  const ACTIONS: { status: SignalStatus; label: string; cls: string }[] = [
    { status: 'PROCESANDO', label: '⚙️ Marcar Procesando', cls: 'btn btn-secondary' },
    { status: 'ATENDIDA', label: '✅ Marcar Atendida', cls: 'btn btn-success' },
  ];

  return (
    <div className="page-container">
      <button className="back-btn" id="btn-back-signals" onClick={goBack} aria-label="Volver al feed de señales">
        ← Volver al Feed
      </button>

      {loading && (
        <div className="card">
          <div className="skeleton" style={{ height: 24, width: 220, marginBottom: 20 }} />
          <div className="detail-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="detail-field">
                <div className="skeleton" style={{ height: 10, width: 80, marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 16, width: 120 }} />
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert" id="signal-load-error">
          <span aria-hidden="true">⚠️</span> {error}
          <button className="btn btn-sm btn-secondary" style={{ marginLeft: 'auto' }} onClick={goBack} id="btn-back-on-error">Volver</button>
        </div>
      )}

      {!loading && signal && (
        <div className="card" role="main" aria-label={`Detalle de señal ${signal.signalType}`}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 28 }}>
            <div>
              <h1 className="page-title" id="signal-type">{signal.signalType.replace('_', ' ')}</h1>
              <p className="page-subtitle">🦎 {signal.tropel?.name} · {signal.tropel?.species}</p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className={severityBadgeClass(signal.severity)} style={{ fontSize: 13, padding: '5px 14px' }} id="signal-severity">
                {signal.severity}
              </span>
              <span className={statusBadgeClass(signal.status)} style={{ fontSize: 13, padding: '5px 14px' }} id="signal-status">
                {signal.status}
              </span>
            </div>
          </div>

          {/* Raw content */}
          <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', borderRadius: 8, padding: '14px 16px', marginBottom: 24 }}>
            <div className="detail-field-label" style={{ marginBottom: 8 }}>Contenido de la Señal</div>
            <p id="signal-content" style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{signal.rawContent}</p>
          </div>

          {/* Fields */}
          <div className="detail-grid" style={{ marginBottom: 28 }}>
            <div className="detail-field">
              <div className="detail-field-label">Tropel</div>
              <div className="detail-field-value" id="signal-tropel-name">{signal.tropel?.name}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Especie</div>
              <div className="detail-field-value" id="signal-tropel-species">{signal.tropel?.species}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Creado</div>
              <div className="detail-field-value" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                {new Date(signal.createdAt).toLocaleString('es-ES')}
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Actualizado</div>
              <div className="detail-field-value" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                {new Date(signal.updatedAt).toLocaleString('es-ES')}
              </div>
            </div>
          </div>

          {/* Update status */}
          {signal.status !== 'ATENDIDA' && (
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 24 }}>
              <h2 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: 'var(--text-secondary)' }}>
                Actualizar Estado
              </h2>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {ACTIONS.filter((a) => a.status !== signal.status).map(({ status, label, cls }) => (
                  <button
                    key={status}
                    className={cls}
                    id={`btn-status-${status.toLowerCase()}`}
                    onClick={() => handleUpdateStatus(status)}
                    disabled={updating}
                    aria-label={`Cambiar estado a ${status}`}
                  >
                    {updating ? <><span className="spinner" aria-hidden="true" /> Actualizando...</> : label}
                  </button>
                ))}
              </div>

              {updateError && (
                <div className="alert alert-error" role="alert" id="update-error" style={{ marginTop: 12 }}>
                  <span aria-hidden="true">⚠️</span> {updateError}
                  <button
                    className="btn btn-sm btn-secondary"
                    style={{ marginLeft: 'auto' }}
                    onClick={() => pendingStatus && void handleUpdateStatus(pendingStatus)}
                    id="btn-retry-update"
                    disabled={updating}
                  >
                    Reintentar
                  </button>
                </div>
              )}

              {updateSuccess && (
                <div className="alert alert-success" role="status" id="update-success" style={{ marginTop: 12 }}>
                  <span aria-hidden="true">✅</span> {updateSuccess}
                </div>
              )}
            </div>
          )}

          {signal.status === 'ATENDIDA' && (
            <div className="alert alert-success" role="status" style={{ marginTop: 8 }} id="signal-atendida-msg">
              <span aria-hidden="true">✅</span> Esta señal ya fue atendida correctamente.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
