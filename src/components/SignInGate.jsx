import {
  BarChart3,
  BookOpen,
  Code2,
  ExternalLink,
  FileText,
  GraduationCap,
  Layers,
  Lightbulb,
  Lock,
  ShieldCheck,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Layers,
    title: 'Multi-Round Mock Loops',
    desc: 'Company-patterned loops for Intern to Staff+ across DSA, mandatory HLD, LLD, Machine Coding & Behavioral.',
  },
  {
    icon: GraduationCap,
    title: '740+ Practice Questions',
    desc: '74 sub-topics across DSA, HLD, LLD, Java, Spring Boot & Backend — with a full multi-language DSA workbench.',
  },
  {
    icon: Lightbulb,
    title: 'Visual Explain & Dry-Run Studio',
    desc: 'Problem diagrams, Y-shaped linked lists, SVG water charts, Brute Force → Optimal tracers, scripts & quizzes.',
  },
  {
    icon: FileText,
    title: 'Resume Grader & PDF Export',
    desc: 'Senior-engineer resume review tailored to your target role, one-click rewrite improvements & PDF download.',
  },
  {
    icon: Code2,
    title: 'Voice, Code & HLD Whiteboard',
    desc: 'Answer by text, voice dictation, 8-language code editor, or interactive system-design whiteboard.',
  },
  {
    icon: BarChart3,
    title: 'Cross-Device Progress Sync',
    desc: 'Every mock session, scorecard, study queue, and bookmark syncs privately to your Google account.',
  },
];

function GoogleGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.82-.07-1.64-.22-2.44H12v4.62h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.8Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.93l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.27a7.18 7.18 0 0 1 0-4.54v-3.1H1.29a12 12 0 0 0 0 10.74l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.63l4 3.1c.94-2.84 3.59-4.96 6.71-4.96Z"
      />
    </svg>
  );
}

export function SignInGate({
  targetLabel = '',
  signingIn = false,
  authError = '',
  fallbackUrl = '',
  onSignIn,
  onClearError,
}) {
  return (
    <main id="signin-gate" className="page-shell signin-gate-shell">
      <section className="signin-gate-hero">
        <div className="signin-gate-kicker">
          <Lock size={12} />
          <span>Sign in required · Free Google Account</span>
        </div>

        <h1 className="signin-gate-title">
          Unlock the full <em>PrepLoop</em> SWE studio.
        </h1>

        <p className="signin-gate-subtitle">
          {targetLabel
            ? `Sign in with Google to open ${targetLabel} and unlock every mock loop, 740+ practice questions, visual explain studio, resume review, and cross-device cloud sync.`
            : 'Sign in with Google to unlock multi-round mock interviews, 740+ practice questions, the visual Explain & Dry-Run studio, resume grading, and synced progress across all your devices.'}
        </p>

        <div className="signin-gate-actions">
          <button
            id="signin-gate-google-btn"
            type="button"
            className="signin-google-cta"
            onClick={onSignIn}
            disabled={signingIn}
          >
            <GoogleGlyph />
            <span>{signingIn ? 'Opening Google Sign-In…' : 'Continue with Google'}</span>
          </button>
        </div>

        {authError && (
          <div className="signin-gate-error" role="alert">
            <span>{authError}</span>
            {fallbackUrl && (
              <a
                href={fallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="signin-gate-fallback-link"
              >
                Open in new tab <ExternalLink size={12} />
              </a>
            )}
            {onClearError && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={onClearError}>
                Dismiss
              </button>
            )}
          </div>
        )}

        <div className="signin-gate-trust">
          <ShieldCheck size={14} color="#0f766e" />
          <span>
            Private by design: your personal AI API keys stay strictly on your own device and are never shared with anyone else.
          </span>
        </div>
      </section>

      <section className="signin-gate-features" aria-label="Included features">
        <div className="signin-features-head">
          <BookOpen size={13} color="var(--ink-tertiary)" />
          <span className="spec-label" style={{ margin: 0 }}>Everything unlocked after sign-in</span>
        </div>
        <div className="signin-features-grid">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="signin-feature-card">
              <div className="signin-feature-icon">
                <Icon size={16} color="#0f766e" />
              </div>
              <h3 className="signin-feature-title">{title}</h3>
              <p className="signin-feature-desc">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
