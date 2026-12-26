import { CheckCircle2, KeyRound, Sparkles, X, AlertCircle } from 'lucide-react';
import { useState } from 'react';
import { api, formatFriendlyAiError } from '../utils/api';

const PROVIDERS = [
  { id: 'auto', label: 'Auto (Use env key if set, else rubric fallback)' },
  { id: 'gemini', label: 'Google Gemini', placeholder: 'AIza...', defaultModel: 'gemini-3.5-flash-lite' },
  { id: 'openai', label: 'OpenAI', placeholder: 'sk-...', defaultModel: 'gpt-4o-mini' },
  { id: 'anthropic', label: 'Anthropic Claude', placeholder: 'sk-ant-...', defaultModel: 'claude-3-5-sonnet-latest' },
  { id: 'demo', label: 'Built-in Rubric Engine (No API Key)' },
];

export function SettingsModal({ open, onClose, llmConfig, onSave, serverHealth }) {
  const [draft, setDraft] = useState(llmConfig);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  if (!open) return null;

  const activeMeta = PROVIDERS.find((p) => p.id === draft.provider) || PROVIDERS[0];
  const needsKey = ['gemini', 'openai', 'anthropic'].includes(draft.provider);
  const envHasSelected = Boolean(serverHealth?.envProviders?.[draft.provider]);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await api.testLlm(draft);
      setTestResult({ ok: true, msg: `Connected to ${res.provider} (${res.model}) via ${res.source}.` });
    } catch (err) {
      console.warn('[test-llm] failed:', err?.message);
      setTestResult({
        ok: false,
        msg: formatFriendlyAiError(err, 'Could not connect to the AI provider. Please double-check your API key and model.'),
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="ai-settings-title">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <h2 id="ai-settings-title" style={{ fontSize: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
              <KeyRound size={18} color="var(--accent)" />
              Live AI Judging Settings
            </h2>
            <p style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 4 }}>
              Connect your LLM API key for dynamic probing follow-ups, custom code bug review, and calibrated scoring.
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close settings">
            <X size={18} />
          </button>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="llm-provider-select">Evaluation Provider</label>
          <select
            id="llm-provider-select"
            className="form-select"
            value={draft.provider}
            onChange={(e) => {
              const nextProvider = e.target.value;
              const nextMeta = PROVIDERS.find((p) => p.id === nextProvider);
              setTestResult(null);
              setDraft((d) => ({
                ...d,
                provider: nextProvider,
                model: nextMeta?.defaultModel || '',
              }));
            }}
          >
            {PROVIDERS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
                {serverHealth?.envProviders?.[p.id] ? ' — [Server Key Detected]' : ''}
              </option>
            ))}
          </select>
        </div>

        {needsKey && (
          <>
            <div className="form-field">
              <label className="form-label" htmlFor="llm-api-key">
                API Key {envHasSelected ? '(Optional — overrides server env key)' : ''}
              </label>
              <input
                id="llm-api-key"
                type="password"
                className="form-input"
                placeholder={envHasSelected ? 'Using server environment variable' : activeMeta.placeholder}
                value={draft.apiKey}
                onChange={(e) => setDraft((d) => ({ ...d, apiKey: e.target.value }))}
                autoComplete="off"
              />
              <span style={{ fontSize: 11.5, color: 'var(--ink-tertiary)' }}>
                Private to this browser tab only (<code>sessionStorage</code>) — wiped when you close the tab. Nobody else opening the link can see or use your key; each visitor enters their own key or uses Rubric Fallback.
              </span>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="llm-model-input">Model ID</label>
              <input
                id="llm-model-input"
                type="text"
                className="form-input"
                placeholder={activeMeta.defaultModel}
                value={draft.model}
                onChange={(e) => setDraft((d) => ({ ...d, model: e.target.value }))}
              />
            </div>
          </>
        )}

        <div className="ai-toggle-row">
          <div>
            <div style={{ fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={14} color="var(--accent)" />
              Pull Real Reported Rounds &amp; Questions via AI
            </div>
            <div style={{ fontSize: 12, color: 'var(--ink-tertiary)' }}>
              Uses AI (+ live Google Search grounding on Gemini) to synthesize recent LeetCode Discuss, GeeksforGeeks &amp; Coding Ninjas / Code360 reports.
            </div>
          </div>
          <button
            type="button"
            className={`switch ${draft.generateFreshQuestions ? 'on' : ''}`}
            onClick={() => setDraft((d) => ({ ...d, generateFreshQuestions: !d.generateFreshQuestions }))}
            aria-pressed={draft.generateFreshQuestions}
            aria-label="Toggle live AI question generation"
          >
            <span className="switch-thumb" />
          </button>
        </div>

        {testResult && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              fontSize: 12.5,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: testResult.ok ? 'var(--verdict-hire-bg)' : 'var(--verdict-no-bg)',
              color: testResult.ok ? 'var(--verdict-hire)' : 'var(--verdict-no)',
              border: `1px solid ${testResult.ok ? 'var(--verdict-hire-border)' : 'var(--verdict-no-border)'}`,
            }}
          >
            {testResult.ok ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
            <span>{testResult.msg}</span>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingTop: 6, borderTop: '1px solid var(--border-subtle)', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleTest}
              disabled={testing || draft.provider === 'demo'}
            >
              {testing ? 'Testing...' : 'Test Connection'}
            </button>
            {draft.apiKey && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ color: 'var(--verdict-no)' }}
                onClick={() => {
                  const cleared = { ...draft, apiKey: '' };
                  setDraft(cleared);
                  setTestResult(null);
                  onSave(cleared);
                }}
              >
                Clear Key
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSave}>
              Save Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
