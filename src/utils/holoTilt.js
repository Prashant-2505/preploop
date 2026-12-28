/**
 * Lightweight global 3D perspective tilt + holographic cursor spotlight engine.
 * Works via single delegated pointermove listener so every card in PrepLoop tilts
 * smoothly in 3D space without wrapping components or hurting input focus.
 */

const TILT_SELECTOR = [
  '.option-tile',
  '.track-row',
  '.bank-card',
  '.capability-item',
  '.eval-card',
  '.verdict-hero',
  '.resume-rubric-item',
  '.resume-subcard',
  '.stat-card',
  '.history-row',
].join(',');

export function initHoloTilt() {
  if (typeof window === 'undefined') return () => {};
  const canHover = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!canHover || reduced) return () => {};

  let activeEl = null;
  let raf = 0;

  const resetEl = (el) => {
    if (!el) return;
    el.style.removeProperty('--rx');
    el.style.removeProperty('--ry');
    el.style.removeProperty('--glare-o');
  };

  const onMove = (e) => {
    const target = e.target instanceof Element ? e.target.closest(TILT_SELECTOR) : null;
    if (activeEl && activeEl !== target) {
      resetEl(activeEl);
      activeEl = null;
    }
    if (!target) return;
    activeEl = target;

    const clientX = e.clientX;
    const clientY = e.clientY;
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      if (!activeEl) return;
      const rect = activeEl.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const px = (clientX - rect.left) / rect.width;
      const py = (clientY - rect.top) / rect.height;
      const maxDeg = activeEl.matches('.verdict-hero, .eval-card, .resume-subcard') ? 3.5 : 7.5;
      const ry = (px - 0.5) * 2 * maxDeg;
      const rx = (0.5 - py) * 2 * maxDeg;
      activeEl.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
      activeEl.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      activeEl.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      activeEl.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      activeEl.style.setProperty('--glare-o', '1');
    });
  };

  const onLeave = () => {
    if (raf) cancelAnimationFrame(raf);
    resetEl(activeEl);
    activeEl = null;
  };

  window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerleave', onLeave);
  window.addEventListener('blur', onLeave);

  return () => {
    if (raf) cancelAnimationFrame(raf);
    resetEl(activeEl);
    window.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('blur', onLeave);
  };
}
