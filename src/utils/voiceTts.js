/**
 * Lightweight browser Text-to-Speech (TTS) helper using Web Speech API.
 * Powers two-way mock interviews by reading prompts and follow-ups aloud with zero API cost.
 */

export function isTtsSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function stopSpeaking() {
  if (!isTtsSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech errors
  }
}

function stripMarkdownForSpeech(text = '') {
  return String(text || '')
    .replace(/```[\s\S]*?```/g, ' (code snippet omitted) ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/^[-*>]\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function speakText(text, { rate = 1.02, onStart, onEnd, onError } = {}) {
  if (!isTtsSupported()) {
    onError?.('Voice playback is not supported in this browser.');
    return false;
  }

  const clean = stripMarkdownForSpeech(text);
  if (!clean) return false;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean.slice(0, 1200));
    utterance.rate = rate;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices?.() || [];
    const preferred =
      voices.find((v) => /en-(IN|US|GB)/i.test(v.lang) && /natural|neural|google|samantha|aria|daniel/i.test(v.name)) ||
      voices.find((v) => /en-(US|IN|GB)/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang));
    if (preferred) utterance.voice = preferred;

    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onError?.();

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    onError?.('Could not start voice playback.');
    return false;
  }
}
