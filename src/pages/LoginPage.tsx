import { useState, type FormEvent } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { login as apiLogin } from '../api/auth';
import { useAuth } from '../contexts/AuthContext';
import { ApiException, IS_MOCK } from '../api/client';
import { MOCK_AUTH } from '../api/mockData';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname ?? '/dashboard';

  const [teamCode, setTeamCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiLogin(teamCode.trim(), email.trim(), password);
      login(res.token, res.user);
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof ApiException) {
        setError(
          err.statusCode === 401
            ? 'Credenciales incorrectas. Verifica tu Team Code, email y contraseña.'
            : err.message,
        );
      } else {
        setError('Error de conexión. Intenta de nuevo.');
      }
    } finally {
      setLoading(false);
    }
  }

  function handleDemo() {
    login(MOCK_AUTH.token, MOCK_AUTH.user);
    navigate(from, { replace: true });
  }

  return (
    <main className="login-page" role="main">
      {/* Background orbs */}
      <div className="login-bg-orb login-bg-orb-1" aria-hidden="true" />
      <div className="login-bg-orb login-bg-orb-2" aria-hidden="true" />

      <div className="login-card" role="region" aria-label="Formulario de acceso">
        {/* Logo */}
        <div className="login-logo">
          <div className="login-logo-icon" aria-hidden="true">🌀</div>
          <div>
            <div className="login-logo-text">TropelCare</div>
            <div className="login-logo-sub">Tuckersoft Operations</div>
          </div>
        </div>

        <h1 className="login-title">Control Room</h1>
        <p className="login-subtitle">Ingresa con las credenciales de tu equipo.</p>

        {IS_MOCK && (
          <div className="alert alert-info" role="note" style={{ marginBottom: 16, fontSize: 12 }}>
            <span aria-hidden="true">🧪</span> Modo Demo activo — datos simulados
          </div>
        )}

        {error && (
          <div className="alert alert-error" role="alert" id="login-error" style={{ marginBottom: '16px' }}>
            <span aria-hidden="true">⚠️</span> {error}
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="input-team-code">Team Code</label>
            <input
              id="input-team-code"
              className="form-input"
              type="text"
              placeholder="TEAM-001"
              value={teamCode}
              onChange={(e) => setTeamCode(e.target.value)}
              required
              autoComplete="organization"
              autoFocus
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="input-email">Email</label>
            <input
              id="input-email"
              className="form-input"
              type="email"
              placeholder="operator@tuckersoft.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="input-password">Contraseña</label>
            <input
              id="input-password"
              className="form-input"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              disabled={loading}
            />
          </div>

          <button
            id="btn-login"
            className="btn btn-primary btn-lg btn-full"
            type="submit"
            disabled={loading || !teamCode || !email || !password}
            style={{ marginTop: '8px' }}
          >
            {loading ? (
              <>
                <span className="spinner" aria-hidden="true" />
                Verificando...
              </>
            ) : (
              'Acceder a la Consola'
            )}
          </button>
        </form>

        {/* Demo button - visible solo cuando IS_MOCK es true */}
        {IS_MOCK && (
          <>
            <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>o</span>
              <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
            </div>

            <button
              id="btn-demo"
              className="btn btn-secondary btn-full"
              type="button"
              onClick={handleDemo}
              style={{ marginTop: 12 }}
            >
              🧪 Entrar en Modo Demo
            </button>
          </>
        )}

        <p style={{ marginTop: '16px', textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)' }}>
          Pizza Protocol · TropelCare v1.0
        </p>
      </div>
    </main>
  );
}
