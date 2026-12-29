/**
 * Clean Section-1 Problem Diagram so learners immediately see:
 *   "What is the question? What is the input? What is the output?"
 */

import { ContainerWaterStage } from './ContainerWaterStage';
import { LinkedListYStage } from './LinkedListYStage';
import { buildYList } from '../utils/dsaTraceEngines';

export function ExplainProblemFigure({ lesson }) {
  if (!lesson) return null;

  // 1. Container With Most Water -> SVG bar chart showing optimal water container
  if (lesson.id === 'dsa-container-water') {
    return (
      <div className="epf-card">
        <div className="epf-io-grid">
          <div>
            <span className="spec-label" style={{ margin: 0 }}>Input</span>
            <code className="epf-code">height = [1, 8, 6, 2, 5, 4, 8, 3, 7]</code>
          </div>
          <div>
            <span className="spec-label" style={{ margin: 0 }}>Output</span>
            <code className="epf-code is-out">49 (index 1 &amp; index 8)</code>
          </div>
          <div>
            <span className="spec-label" style={{ margin: 0 }}>Formula</span>
            <code className="epf-code">Area = (j − i) × min(h[i], h[j])</code>
          </div>
        </div>
        <ContainerWaterStage
          compact
          waterState={{
            heights: [1, 8, 6, 2, 5, 4, 8, 3, 7],
            left: 1,
            right: 8,
            width: 7,
            minH: 7,
            area: 49,
            maxWater: 49,
            improved: true,
          }}
        />
        <p className="epf-caption">
          Select index <strong>1</strong> (height <strong>8</strong>) and index <strong>8</strong> (height <strong>7</strong>) →
          width = <code>8 − 1 = 7</code>, water height = <code>min(8, 7) = 7</code> → <strong>Area = 7 × 7 = 49</strong>.
        </p>
      </div>
    );
  }

  // 2. Intersection of Two Linked Lists -> Clean Y-shaped diagram
  if (lesson.id === 'dsa-intersection-ll') {
    const { aNodes, bNodes, cNodes } = buildYList([4, 1], [5, 6, 1], [8, 4, 5]);
    return (
      <div className="epf-card">
        <div className="epf-io-grid">
          <div>
            <span className="spec-label" style={{ margin: 0 }}>Input A</span>
            <code className="epf-code">4 → 1 → 8 → 4 → 5</code>
          </div>
          <div>
            <span className="spec-label" style={{ margin: 0 }}>Input B</span>
            <code className="epf-code">5 → 6 → 1 → 8 → 4 → 5</code>
          </div>
          <div>
            <span className="spec-label" style={{ margin: 0 }}>Output</span>
            <code className="epf-code is-out">Node C1 (value 8)</code>
          </div>
        </div>
        <LinkedListYStage
          yState={{
            aNodes,
            bNodes,
            cNodes,
            pA: null,
            pB: null,
            foundNodeId: 'C1',
            seenIds: [],
            discardIds: [],
            activeIds: [],
          }}
        />
        <p className="epf-caption">
          Both lists merge at the <strong>exact same memory node C1(8)</strong> (not just equal value — notice separate <code>1</code> nodes don&apos;t intersect!).
        </p>
      </div>
    );
  }

  // 3. Generic clean Input -> Output example card (for Two Sum, Kadane, BS, VP, Move Zeroes & AI lessons!)
  const exIO = lesson.exampleIO;
  const firstEx =
    exIO ||
    lesson.approaches?.[lesson.approaches.length - 1]?.examples?.[0] ||
    lesson.examples?.[0];
  if (!firstEx) return null;

  return (
    <div className="epf-card">
      <div className="epf-io-grid">
        <div>
          <span className="spec-label" style={{ margin: 0 }}>Input</span>
          <code className="epf-code">{exIO?.input || firstEx.inputText}</code>
        </div>
        <div>
          <span className="spec-label" style={{ margin: 0 }}>Output</span>
          <code className="epf-code is-out">{exIO?.output || firstEx.outputText}</code>
        </div>
        {lesson.formula && (
          <div>
            <span className="spec-label" style={{ margin: 0 }}>Key Rule</span>
            <code className="epf-code">{lesson.formula}</code>
          </div>
        )}
      </div>
      {Array.isArray(firstEx.array) && firstEx.array.length > 0 && (
        <div className="epf-mini-array">
          {firstEx.array.slice(0, 10).map((val, i) => (
            <div key={i} className="epf-mini-cell">
              <strong>{String(val)}</strong>
              <span>{i}</span>
            </div>
          ))}
        </div>
      )}
      {exIO?.explanation && <p className="epf-caption">{exIO.explanation}</p>}
    </div>
  );
}
