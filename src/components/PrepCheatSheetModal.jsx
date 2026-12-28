import { BookMarked, X } from 'lucide-react';
import { useState } from 'react';

const SHEETS = {
  dsa: {
    label: 'DSA',
    sections: [
      {
        title: 'Constraints → Target Complexity',
        rows: [
          ['n ≤ 12', 'O(n!) backtracking / permutations'],
          ['n ≤ 20', 'O(2^n) bitmask DP / subsets'],
          ['n ≤ 500', 'O(n^3) Floyd-Warshall / interval DP'],
          ['n ≤ 5 × 10^3', 'O(n^2) DP / nested pairs'],
          ['n ≤ 10^5 – 10^6', 'O(n log n) sort/heap or O(n) window/hash'],
          ['n ≥ 10^8', 'O(log n) binary search / O(1) math'],
        ],
      },
      {
        title: 'Pattern Triggers',
        rows: [
          ['Subarray / substring', 'Sliding Window or Prefix Sum + HashMap'],
          ['Next greater / smaller', 'Monotonic Stack'],
          ['Top-K / K-way merge', 'Min/Max Heap (Priority Queue)'],
          ['Connected components', 'Union-Find (DSU) or BFS/DFS'],
          ['Shortest unweighted', 'BFS (multi-source for grids)'],
          ['Monotonic feasibility', 'Binary Search on Answer'],
        ],
      },
    ],
  },
  system_design: {
    label: 'HLD',
    sections: [
      {
        title: 'Back-of-the-Envelope Math',
        rows: [
          ['1M DAU (10 req/day)', '~115 avg RPS · ~350–500 peak RPS'],
          ['1 day in seconds', '~86,400 s (use 10^5 for quick math)'],
          ['1M × 1 KB/day', '~1 GB/day · ~365 GB/year'],
          ['Redis read latency', '~0.5–1 ms (memory)'],
          ['Postgres indexed read', '~2–10 ms (SSD)'],
          ['Cross-region RTT', '~50–150 ms'],
        ],
      },
      {
        title: 'Must-Mention Reliability Signals',
        rows: [
          ['Idempotency', 'Client idempotency keys + unique DB constraint'],
          ['Hot keys / thundering herd', 'Jittered TTL + singleflight / request coalescing'],
          ['Async isolation', 'Kafka/SQS + DLQ + exponential backoff'],
          ['DB scaling', 'Read replicas, partitioning/sharding, connection pool'],
          ['Graceful degradation', 'Circuit breakers, rate limiting (token bucket), fallback'],
        ],
      },
    ],
  },
  lld: {
    label: 'LLD / MC',
    sections: [
      {
        title: 'SOLID & Clean Design Checklist',
        rows: [
          ['Single Responsibility', 'Separate entities, services, policies, repositories'],
          ['Open / Closed', 'Plug-in strategies for pricing, routing, discounts'],
          ['Liskov / Interface', 'Small cohesive interfaces; avoid unused methods'],
          ['Dependency Inversion', 'Inject clocks, stores, and gateways for testability'],
        ],
      },
      {
        title: 'High-Frequency Patterns',
        rows: [
          ['Strategy', 'Fee calculation, eviction policies, discount rules'],
          ['Factory', 'Channel adapters (SMS/Push/Email), payment gateways'],
          ['Observer', 'Notifications, pub/sub listeners, order events'],
          ['State', 'Order lifecycle, ride booking, ticket workflow'],
        ],
      },
    ],
  },
  behavioral: {
    label: 'Behavioral',
    sections: [
      {
        title: 'STAR Timing Breakdown (4–5 min story)',
        rows: [
          ['Situation (15%)', '2 concise sentences: system, team, stakes'],
          ['Task (10%)', 'What you personally were accountable for'],
          ['Action (55%)', 'Use "I", trade-offs rejected, concrete engineering steps'],
          ['Result (20%)', 'Quantified outcome (%, ms, $, outages) + 1 lesson'],
        ],
      },
      {
        title: 'Strong Signals Hiring Managers Listen For',
        rows: [
          ['Influence w/o authority', 'Aligned with data, prototype, or RFC — not escalation'],
          ['Ownership', 'Fixed root cause + added alert/test/guardrail'],
          ['Ambiguity', 'De-risked via smallest reversible milestone'],
          ['Avoid', 'Vague "we", blaming teammates, zero metrics'],
        ],
      },
    ],
  },
};

function mapRoundToTab(roundType = 'dsa') {
  if (roundType === 'system_design') return 'system_design';
  if (roundType === 'lld' || roundType === 'machine_coding') return 'lld';
  if (roundType === 'behavioral') return 'behavioral';
  return 'dsa';
}

export function PrepCheatSheetModal({ open, onClose, roundType }) {
  const [tab, setTab] = useState(() => mapRoundToTab(roundType));

  if (!open) return null;
  const active = SHEETS[tab] || SHEETS.dsa;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="cheat-sheet-title">
      <div className="modal-card" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <h2 id="cheat-sheet-title" style={{ fontSize: 19, display: 'flex', alignItems: 'center', gap: 8 }}>
              <BookMarked size={18} color="var(--accent)" />
              Interview Cheat Sheet
            </h2>
            <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 3 }}>
              Quick zero-fluff reference for complexity math, patterns, HLD numbers, and STAR timing.
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close cheat sheet">
            <X size={18} />
          </button>
        </div>

        <div className="tab-group" style={{ alignSelf: 'flex-start' }}>
          {Object.entries(SHEETS).map(([key, meta]) => (
            <button
              key={key}
              type="button"
              className={`tab-btn ${tab === key ? 'active' : ''}`}
              onClick={() => setTab(key)}
            >
              {meta.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxHeight: '60vh', overflow: 'auto' }}>
          {active.sections.map((sec) => (
            <div key={sec.title} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span className="spec-label">{sec.title}</span>
              <div className="cheat-table">
                {sec.rows.map(([left, right]) => (
                  <div key={left} className="cheat-row">
                    <code className="cheat-key">{left}</code>
                    <span className="cheat-val">{right}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
