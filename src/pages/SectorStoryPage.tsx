import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getSectorStory } from '../api/sectors';
import { ApiException } from '../api/client';
import type { Climate, SectorStoryResponse, StoryStage } from '../types';

// ─── Color palettes per colorToken ───────────────────────────────────────────
const COLOR_PALETTES: Record<string, { bg: string; accent: string; text: string }> = {
  emerald:  { bg: 'linear-gradient(135deg,#0d4a2a,#0a3a1f)', accent: '#10b981', text: 'white' },
  violet:   { bg: 'linear-gradient(135deg,#2e1b5e,#1a0e3d)', accent: '#8b5cf6', text: 'white' },
  amber:    { bg: 'linear-gradient(135deg,#3d2010,#1f1008)', accent: '#f59e0b', text: 'white' },
  rose:     { bg: 'linear-gradient(135deg,#3d1028,#1f0814)', accent: '#f43f5e', text: 'white' },
  sky:      { bg: 'linear-gradient(135deg,#0c243d,#06131f)', accent: '#0ea5e9', text: 'white' },
  indigo:   { bg: 'linear-gradient(135deg,#1e1b4b,#0f0d2b)', accent: '#6366f1', text: 'white' },
  teal:     { bg: 'linear-gradient(135deg,#0d3d3a,#072020)', accent: '#14b8a6', text: 'white' },
  orange:   { bg: 'linear-gradient(135deg,#3d1e00,#1f0f00)', accent: '#f97316', text: 'white' },
};

function getPalette(token: string) {
  return COLOR_PALETTES[token] ?? COLOR_PALETTES['indigo'];
}

// ─── Asset visuals (CSS-generated, no video/canvas) ──────────────────────────
const CLIMATE_PATTERNS: Record<Climate, string> = {
  PIXEL_FOREST: `
    radial-gradient(circle at 20% 80%, rgba(16,185,129,0.2) 0%, transparent 40%),
    radial-gradient(circle at 80% 20%, rgba(16,185,129,0.15) 0%, transparent 40%),
    radial-gradient(circle at 50% 50%, rgba(16,185,129,0.05) 0%, transparent 60%)
  `,
  NEON_CAVE: `
    radial-gradient(circle at 30% 70%, rgba(139,92,246,0.25) 0%, transparent 40%),
    radial-gradient(circle at 70% 30%, rgba(99,102,241,0.2) 0%, transparent 40%),
    radial-gradient(circle at 50% 50%, rgba(139,92,246,0.05) 0%, transparent 60%)
  `,
  CLOUD_AQUARIUM: `
    radial-gradient(circle at 40% 60%, rgba(6,182,212,0.2) 0%, transparent 40%),
    radial-gradient(circle at 60% 40%, rgba(14,165,233,0.15) 0%, transparent 40%),
    radial-gradient(circle at 50% 50%, rgba(6,182,212,0.05) 0%, transparent 60%)
  `,
  RETRO_ARCADE: `
    radial-gradient(circle at 25% 75%, rgba(245,158,11,0.2) 0%, transparent 40%),
    radial-gradient(circle at 75% 25%, rgba(249,115,22,0.15) 0%, transparent 40%),
    radial-gradient(circle at 50% 50%, rgba(245,158,11,0.05) 0%, transparent 60%)
  `,
};

// ─── View Transition helper ───────────────────────────────────────────────────
function startViewTransition(cb: () => void) {
  if ('startViewTransition' in document) {
    (document as Document & { startViewTransition: (cb: () => void) => void }).startViewTransition(cb);
  } else {
    cb();
  }
}

// ─── Story visual panel ───────────────────────────────────────────────────────
interface VisualPanelProps {
  stage: StoryStage;
  climate: Climate;
  totalStages: number;
  onDotClick: (idx: number) => void;
  prefersReducedMotion: boolean;
}

function VisualPanel({ stage, climate, totalStages, onDotClick, prefersReducedMotion }: VisualPanelProps) {
  const palette = getPalette(stage.colorToken);
  const progressPct = stage.progress * 100;

  return (
    <div
      className="story-sticky-panel"
      data-climate={climate}
      style={{
        background: palette.bg,
        transition: prefersReducedMotion ? 'none' : 'background 0.6s ease',
      }}
      aria-hidden="true"
    >
      {/* Progress bar */}
      <div className="story-progress-bar-wrap">
        <div
          className="story-progress-bar-fill"
          style={{ width: `${progressPct}%`, background: palette.accent, transition: prefersReducedMotion ? 'none' : 'width 0.4s ease' }}
        />
      </div>

      {/* Climate pattern overlay */}
      <div
        className="story-visual-bg"
        style={{ background: CLIMATE_PATTERNS[climate], transition: prefersReducedMotion ? 'none' : 'opacity 0.6s ease' }}
      />

      <div className="story-visual-content">
        {/* Stage icon */}
        <div style={{ fontSize: 80, lineHeight: 1, filter: 'drop-shadow(0 0 24px currentColor)', opacity: 0.9 }}>
          {getStageIcon(stage.dominantEvent)}
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', color: palette.accent, marginBottom: 8 }}>
            Etapa {stage.order + 1} / {totalStages}
          </div>
          <div style={{
            fontFamily: 'Space Grotesk, sans-serif',
            fontSize: 22,
            fontWeight: 700,
            color: 'white',
            textShadow: '0 2px 16px rgba(0,0,0,0.5)',
            lineHeight: 1.2,
            maxWidth: 280,
          }}>
            {stage.title}
          </div>
        </div>

        {/* Metrics */}
        <div className="story-metric-grid">
          <div className="story-metric">
            <div className="story-metric-val">{stage.metrics.stability}%</div>
            <div className="story-metric-lbl">Estabilidad</div>
          </div>
          <div className="story-metric">
            <div className="story-metric-val">{stage.metrics.energy}</div>
            <div className="story-metric-lbl">Energía</div>
          </div>
          <div className="story-metric">
            <div className="story-metric-val">{stage.metrics.alerts}</div>
            <div className="story-metric-lbl">Alertas</div>
          </div>
        </div>
      </div>

      {/* Stage dots navigation */}
      <div className="story-stage-indicator">
        {Array.from({ length: totalStages }, (_, i) => (
          <button
            key={i}
            className={`story-stage-dot${i === stage.order ? ' active' : ''}`}
            onClick={() => onDotClick(i)}
            aria-label={`Ir a etapa ${i + 1}`}
            style={prefersReducedMotion ? { transition: 'none' } : {}}
          />
        ))}
      </div>
    </div>
  );
}

function getStageIcon(event: string) {
  const map: Record<string, string> = {
    HAMBRE: '🍖', ABANDONO: '💔', MUTACION: '🧬', FUGA: '💨',
    CONFLICTO: '⚔️', REPRODUCCION_MASIVA: '🌿', SENAL_CORRUPTA: '⚡',
  };
  return map[event] ?? '🌀';
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function SectorStoryPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [story, setStory] = useState<SectorStoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeStage, setActiveStage] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Stage section refs for Intersection Observer
  const stageSectionRefs = useRef<(HTMLElement | null)[]>([]);
  const observerRef = useRef<IntersectionObserver | null>(null);

  // Detect reduced motion
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Load story
  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getSectorStory(id, controller.signal)
      .then((r) => {
        setStory(r);
        setActiveStage(0);
      })
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        setError(err instanceof ApiException ? err.message : 'No se pudo cargar la historia.');
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [id]);

  // Intersection Observer to detect active stage
  useEffect(() => {
    if (!story) return;
    if (observerRef.current) observerRef.current.disconnect();

    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-stage-index'));
            if (!isNaN(idx)) setActiveStage(idx);
          }
        });
      },
      { threshold: 0.5 },
    );

    stageSectionRefs.current.forEach((el) => {
      if (el) observerRef.current?.observe(el);
    });

    return () => observerRef.current?.disconnect();
  }, [story]);

  const scrollToStage = useCallback((idx: number) => {
    const el = stageSectionRefs.current[idx];
    if (!el) return;
    if (prefersReducedMotion) {
      el.scrollIntoView({ behavior: 'auto', block: 'start' });
    } else {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [prefersReducedMotion]);

  // Keyboard navigation
  useEffect(() => {
    if (!story) return;
    function handleKey(e: KeyboardEvent) {
      const len = story!.stages.length;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        scrollToStage(Math.min(activeStage + 1, len - 1));
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        scrollToStage(Math.max(activeStage - 1, 0));
      } else if (e.key === 'Home') {
        e.preventDefault();
        scrollToStage(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        scrollToStage(len - 1);
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [story, activeStage, scrollToStage]);

  if (loading) {
    return (
      <div className="state-screen" style={{ minHeight: '100dvh' }}>
        <div className="spinner spinner-lg" aria-label="Cargando historia del sector" />
        <div className="state-title">Cargando historia...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <button className="back-btn" id="btn-back-sectors" onClick={() => navigate(-1)} aria-label="Volver a sectores">← Volver</button>
        <div className="alert alert-error" role="alert" id="story-error">
          <span aria-hidden="true">⚠️</span> {error}
        </div>
      </div>
    );
  }

  if (!story) return null;

  const currentStage = story.stages[activeStage] ?? story.stages[0];

  return (
    <main
      role="main"
      aria-label={`Historia del sector ${story.sector.name}`}
      data-climate={story.sector.climate}
    >
      {/* Back button - absolute overlay */}
      <div style={{ position: 'fixed', top: 16, left: 16, zIndex: 50 }}>
        <button
          id="btn-back-story"
          className="btn btn-secondary btn-sm"
          onClick={() => startViewTransition(() => navigate(-1))}
          aria-label="Volver a sectores"
          style={{ backdropFilter: 'blur(10px)', background: 'rgba(13,17,23,0.8)', border: '1px solid rgba(255,255,255,0.1)' }}
        >
          ← {story.sector.name}
        </button>
      </div>

      <div className="story-layout">
        {/* Left: sticky visual panel */}
        <VisualPanel
          stage={currentStage}
          climate={story.sector.climate}
          totalStages={story.stages.length}
          onDotClick={scrollToStage}
          prefersReducedMotion={prefersReducedMotion}
        />

        {/* Right: scrollable stage sections */}
        <div
          className="story-scroll-panel"
          role="region"
          aria-label="Etapas de la historia"
        >
          {story.stages.map((stage, i) => (
            <section
              key={stage.id}
              ref={(el) => { stageSectionRefs.current[i] = el; }}
              data-stage-index={i}
              className={`story-stage-section${i !== activeStage && !prefersReducedMotion ? ' dimmed' : ''}`}
              id={`story-stage-${i}`}
              aria-label={`Etapa ${i + 1}: ${stage.title}`}
              tabIndex={0}
              style={prefersReducedMotion ? { opacity: 1, animation: 'none', transform: 'none' } : {}}
            >
              <div className="story-stage-order" aria-hidden="true">
                Etapa {i + 1} — {stage.dominantEvent.replace('_', ' ')}
              </div>

              <h2 className="story-stage-title">{stage.title}</h2>

              <p className="story-stage-narrative">{stage.narrative}</p>

              {/* Inline metrics for screen-reader / mobile */}
              <div
                style={{ display: 'flex', gap: 16, marginTop: 28, flexWrap: 'wrap' }}
                aria-label={`Métricas de etapa ${i + 1}`}
              >
                {[
                  { label: 'Estabilidad', val: `${stage.metrics.stability}%` },
                  { label: 'Energía', val: stage.metrics.energy },
                  { label: 'Alertas', val: stage.metrics.alerts },
                ].map(({ label, val }) => (
                  <div key={label} style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 16px' }}>
                    <div style={{ fontSize: 18, fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700 }}>{val}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</div>
                  </div>
                ))}
              </div>

              <div className="story-stage-event">
                <span aria-hidden="true">{getStageIcon(stage.dominantEvent)}</span>
                Evento dominante: {stage.dominantEvent.replace('_', ' ')}
              </div>

              {/* Navigation hint for keyboard users */}
              {i === activeStage && (
                <div style={{ marginTop: 24, fontSize: 11, color: 'var(--text-muted)' }} aria-live="polite">
                  {i < story.stages.length - 1
                    ? 'Usa ↓ o PageDown para continuar la historia'
                    : '✅ Has llegado al final de la historia'}
                </div>
              )}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
