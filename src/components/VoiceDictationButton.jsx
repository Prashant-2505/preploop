import { Mic, MicOff } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

/**
 * Web Speech API dictation button that transcribes voice directly into written answer fields.
 * Keeps submissions written-only while allowing candidates to think out loud naturally.
 */
export function VoiceDictationButton({ onTranscript, onInterim, label = 'Voice Dictate', disabled = false }) {
  const [supported] = useState(
    () => typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState('');
  const recRef = useRef(null);

  useEffect(() => {
    return () => {
      if (recRef.current) {
        try {
          recRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const toggleRecording = () => {
    setError('');
    if (!supported) {
      setError('Voice dictation requires Chrome, Edge, or Safari Web Speech API.');
      return;
    }

    if (recording && recRef.current) {
      recRef.current.stop();
      setRecording(false);
      onInterim?.('');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SpeechRecognition();
    rec.lang = 'en-US';
    rec.continuous = true;
    rec.interimResults = true;

    rec.onstart = () => setRecording(true);
    rec.onend = () => {
      setRecording(false);
      onInterim?.('');
    };
    rec.onerror = (event) => {
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setError(`Mic error: ${event.error}`);
      }
      setRecording(false);
      onInterim?.('');
    };
    rec.onresult = (event) => {
      let interim = '';
      let finalChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalChunk += `${transcript} `;
        else interim += transcript;
      }
      if (finalChunk.trim()) onTranscript(finalChunk.trim());
      onInterim?.(interim.trim());
    };

    recRef.current = rec;
    try {
      rec.start();
    } catch {
      setError('Could not start microphone.');
      setRecording(false);
    }
  };

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <button
        type="button"
        className={`voice-btn ${recording ? 'recording' : ''}`}
        onClick={toggleRecording}
        disabled={disabled}
        title={supported ? 'Transcribe spoken explanation directly into your written answer' : 'Browser does not support Web Speech API'}
      >
        {recording ? <MicOff size={14} /> : <Mic size={14} />}
        {recording ? 'Stop Dictation' : label}
      </button>
      {!supported && (
        <span style={{ fontSize: 11.5, color: 'var(--ink-tertiary)' }}>
          Speech API unavailable in this browser
        </span>
      )}
      {error && (
        <span style={{ fontSize: 11.5, color: 'var(--verdict-no)' }}>
          {error}
        </span>
      )}
    </div>
  );
}
