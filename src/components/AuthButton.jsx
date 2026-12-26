import { BarChart3, CheckCircle2, ChevronDown, ExternalLink, LogOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getStandaloneUrl, isEmbeddedPreview } from '../firebase';

function GoogleGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96Z"
      />
    </svg>
  );
}

function getInitials(user) {
  const source = user?.displayName || user?.email || 'U';
  return source
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function AuthButton({
  user,
  authReady,
  signingIn,
  authError,
  fallbackUrl,
  onSignIn,
  onSignOut,
  onOpenProgress,
  onClearError,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (!authReady) {
    return (
      <span className="auth-btn auth-loading" aria-hidden="true">
        <span className="spinner auth-spinner" />
      </span>
    );
  }

  if (!user) {
    const embedded = isEmbeddedPreview();
    const standalone = fallbackUrl || (embedded ? getStandaloneUrl() : '');

    return (
      <div className="auth-wrap" ref={containerRef}>
        <button
          id="google-signin-btn"
          type="button"
          className="auth-btn"
          onClick={onSignIn}
          disabled={signingIn}
        >
          {signingIn ? <span className="spinner auth-spinner" /> : <GoogleGlyph />}
          <span>{signingIn ? 'Signing in...' : 'Sign in'}</span>
        </button>

        {(authError || standalone) && (authError || embedded) && (
          <div className="auth-popover" role="status">
            {authError && <p className="auth-popover-msg">{authError}</p>}
            {standalone && (
              <a
                href={standalone}
                target="_blank"
                rel="noopener noreferrer"
                className="auth-fallback-link"
              >
                Open in Browser to Sign In
                <ExternalLink size={12} />
              </a>
            )}
            {authError && (
              <button type="button" className="auth-dismiss-btn" onClick={onClearError}>
                Dismiss
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  const firstName = (user.displayName || user.email || 'Account').split(/\s|@/)[0];

  return (
    <div className="auth-wrap" ref={containerRef}>
      <button
        id="account-menu-btn"
        type="button"
        className="account-chip"
        onClick={() => setMenuOpen((o) => !o)}
        aria-expanded={menuOpen}
      >
        {user.photoURL && !imgFailed ? (
          <img
            src={user.photoURL}
            alt=""
            className="account-avatar"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <span className="account-avatar account-avatar-fallback">{getInitials(user)}</span>
        )}
        <span className="account-name">{firstName}</span>
        <ChevronDown size={13} color="var(--ink-tertiary)" />
      </button>

      {menuOpen && (
        <div className="account-menu" role="menu">
          <div className="account-menu-head">
            <strong>{user.displayName || 'Signed in'}</strong>
            <span>{user.email}</span>
            <span className="sync-pill">
              <CheckCircle2 size={11} />
              Synced across devices
            </span>
          </div>
          <button
            type="button"
            className="account-menu-item"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              onOpenProgress();
            }}
          >
            <BarChart3 size={14} />
            Your Progress
          </button>
          <button
            type="button"
            className="account-menu-item danger"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              onSignOut();
            }}
          >
            <LogOut size={14} />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
