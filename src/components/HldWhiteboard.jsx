import { AlertTriangle, ArrowRight, CheckCircle2, Code2, Link2, RotateCcw, Trash2, Undo2, UploadCloud } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';

const PALETTE = [
  { type: 'client', label: 'Client', fill: '#f3f4f6', stroke: '#4b5563' },
  { type: 'cdn', label: 'CDN', fill: '#ecfeff', stroke: '#0e7490' },
  { type: 'lb', label: 'Load Balancer', fill: '#eff6ff', stroke: '#1d4ed8' },
  { type: 'gateway', label: 'API Gateway', fill: '#eef2ff', stroke: '#4338ca' },
  { type: 'service', label: 'Service', fill: '#f0fdfa', stroke: '#0f766e' },
  { type: 'worker', label: 'Async Worker', fill: '#f7fee7', stroke: '#4d7c0f' },
  { type: 'cache', label: 'Redis Cache', fill: '#fef2f2', stroke: '#b91c1c' },
  { type: 'queue', label: 'Kafka / Queue', fill: '#fffbeb', stroke: '#b45309' },
  { type: 'sql', label: 'SQL DB', fill: '#faf5ff', stroke: '#7e22ce' },
  { type: 'nosql', label: 'NoSQL / Shard', fill: '#fdf4ff', stroke: '#a21caf' },
  { type: 'blob', label: 'Object Store', fill: '#f5f5f4', stroke: '#57534e' },
  { type: 'search', label: 'Search Index', fill: '#fff7ed', stroke: '#c2410c' },
];

const TEMPLATES = {
  starter: {
    label: 'Starter API',
    nodes: [
      { id: 'n1', type: 'client', label: 'Web / Mobile', x: 36, y: 120 },
      { id: 'n2', type: 'lb', label: 'Load Balancer', x: 185, y: 120 },
      { id: 'n3', type: 'service', label: 'API Service', x: 345, y: 120 },
      { id: 'n4', type: 'cache', label: 'Redis Cache', x: 515, y: 46 },
      { id: 'n5', type: 'sql', label: 'Primary DB', x: 515, y: 192 },
    ],
    edges: [
      { id: 'e1', from: 'n1', to: 'n2', label: 'HTTPS' },
      { id: 'e2', from: 'n2', to: 'n3', label: 'REST' },
      { id: 'e3', from: 'n3', to: 'n4', label: 'get/set' },
      { id: 'e4', from: 'n3', to: 'n5', label: 'read/write' },
    ],
  },
  notifications: {
    label: 'Notification Platform',
    nodes: [
      { id: 'n1', type: 'client', label: 'Producer Apps', x: 16, y: 122 },
      { id: 'n2', type: 'gateway', label: 'API Gateway', x: 170, y: 122 },
      { id: 'n3', type: 'queue', label: 'Priority Kafka', x: 326, y: 122 },
      { id: 'n4', type: 'worker', label: 'Push/SMS Worker', x: 472, y: 46 },
      { id: 'n5', type: 'cache', label: 'Dedup Redis', x: 472, y: 196 },
      { id: 'n6', type: 'nosql', label: 'Delivery Logs', x: 594, y: 122 },
    ],
    edges: [
      { id: 'e1', from: 'n1', to: 'n2', label: 'gRPC' },
      { id: 'e2', from: 'n2', to: 'n3', label: 'pub' },
      { id: 'e3', from: 'n3', to: 'n4', label: 'sub' },
      { id: 'e4', from: 'n4', to: 'n5', label: 'dedup' },
      { id: 'e5', from: 'n4', to: 'n6', label: 'audit' },
    ],
  },
  shortener: {
    label: 'URL Shortener',
    nodes: [
      { id: 'n1', type: 'client', label: 'Browser', x: 16, y: 122 },
      { id: 'n2', type: 'cdn', label: 'Edge CDN', x: 160, y: 122 },
      { id: 'n3', type: 'lb', label: 'Load Balancer', x: 304, y: 122 },
      { id: 'n4', type: 'service', label: 'Redirect Svc', x: 448, y: 122 },
      { id: 'n5', type: 'cache', label: 'Redis Hot Keys', x: 584, y: 46 },
      { id: 'n6', type: 'nosql', label: 'Sharded KV', x: 584, y: 196 },
    ],
    edges: [
      { id: 'e1', from: 'n1', to: 'n2', label: 'GET' },
      { id: 'e2', from: 'n2', to: 'n3', label: 'miss' },
      { id: 'e3', from: 'n3', to: 'n4', label: 'HTTP' },
      { id: 'e4', from: 'n4', to: 'n5', label: 'cache' },
      { id: 'e5', from: 'n4', to: 'n6', label: 'store' },
    ],
  },
};

const NODE_W = 116;
const NODE_H = 44;

function buildMermaid(nodes, edges) {
  const safeId = (id) => String(id).replace(/[^a-zA-Z0-9_]/g, '_');
  const safeLbl = (lbl) => String(lbl || '').replace(/["[\]]/g, '');
  const lines = ['flowchart LR'];
  nodes.forEach((n) => {
    lines.push(`  ${safeId(n.id)}["${safeLbl(n.label)}"]`);
  });
  edges.forEach((e) => {
    const lbl = e.label ? `|"${safeLbl(e.label)}"|` : '';
    lines.push(`  ${safeId(e.from)} -->${lbl} ${safeId(e.to)}`);
  });
  return lines.join('\n');
}

function analyzeArchitecture(nodes, edges) {
  const warnings = [];
  const good = [];
  const types = new Set(nodes.map((n) => n.type));

  if (types.has('lb') || types.has('gateway')) good.push('Ingress load balancing / gateway present');
  else if (types.has('service')) warnings.push('Add a Load Balancer or API Gateway before services to avoid a single ingress SPOF.');

  if (types.has('cache')) good.push('Read caching layer (Redis) included');
  else if (types.has('sql') || types.has('nosql')) warnings.push('Consider adding a Cache (Redis) in front of the database for hot reads.');

  if (types.has('queue') || types.has('worker')) good.push('Async queue/worker isolation included');
  else if (nodes.length >= 4) warnings.push('Add a Queue / Kafka + Worker for non-blocking retries & spike buffering.');

  if (types.has('sql') && !types.has('nosql') && !nodes.some((n) => /replica|shard|standby/i.test(n.label))) {
    warnings.push('Single SQL DB looks like a bottleneck — note read replicas or sharding.');
  }

  const connected = new Set();
  edges.forEach((e) => {
    connected.add(e.from);
    connected.add(e.to);
  });
  const orphans = nodes.filter((n) => !connected.has(n.id));
  if (orphans.length > 0) {
    warnings.push(`${orphans.length} disconnected component(s): ${orphans.map((o) => o.label).slice(0, 2).join(', ')}.`);
  }

  return { warnings, good };
}

function serializeArchitectureNotes(nodes, edges) {
  const nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n.label]));
  const flows = edges
    .filter((e) => nodeMap[e.from] && nodeMap[e.to])
    .map((e) => `- ${nodeMap[e.from]} -> ${nodeMap[e.to]}${e.label ? ` (${e.label})` : ''}`);

  const { warnings } = analyzeArchitecture(nodes, edges);
  const mermaid = buildMermaid(nodes, edges);
  return [
    `## Architecture Diagram (${nodes.length} components, ${edges.length} flows)`,
    `Components: ${nodes.map((n) => n.label).join(', ')}`,
    flows.length ? `\nData Flows:\n${flows.join('\n')}` : '',
    warnings.length ? `\nSelf-Check Notes:\n${warnings.map((w) => `- ${w}`).join('\n')}` : '',
    `\n\`\`\`mermaid\n${mermaid}\n\`\`\``,
  ]
    .filter(Boolean)
    .join('\n');
}

export function HldWhiteboard({ onSyncToNotes, syncedCount }) {
  const [nodes, setNodes] = useState(TEMPLATES.starter.nodes);
  const [edges, setEdges] = useState(TEMPLATES.starter.edges);
  const [history, setHistory] = useState([]);
  const [connectMode, setConnectMode] = useState(false);
  const [connectFrom, setConnectFrom] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [edgeLabelInput, setEdgeLabelInput] = useState('async');
  const [showMermaid, setShowMermaid] = useState(false);
  const [syncedNotice, setSyncedNotice] = useState(false);

  const svgRef = useRef(null);
  const dragRef = useRef(null);

  const paletteMap = Object.fromEntries(PALETTE.map((p) => [p.type, p]));
  const selectedNode = nodes.find((n) => n.id === selectedId) || null;
  const critique = useMemo(() => analyzeArchitecture(nodes, edges), [nodes, edges]);

  const pushHistory = () => {
    setHistory((prev) => [...prev.slice(-19), { nodes, edges }]);
  };

  const handleUndo = () => {
    if (!history.length) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setNodes(prev.nodes);
    setEdges(prev.edges);
    setSelectedId(null);
    setConnectFrom(null);
  };

  const applyTemplate = (key) => {
    const tpl = TEMPLATES[key];
    if (!tpl) return;
    pushHistory();
    setNodes(tpl.nodes.map((n) => ({ ...n })));
    setEdges(tpl.edges.map((e) => ({ ...e })));
    setSelectedId(null);
    setConnectFrom(null);
  };

  const getSvgCoords = (evt) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: (evt.clientX - rect.left) * (720 / rect.width),
      y: (evt.clientY - rect.top) * (290 / rect.height),
    };
  };

  const addComponent = (item) => {
    pushHistory();
    const id = `n${Date.now()}${Math.floor(Math.random() * 100)}`;
    const offset = (nodes.length % 6) * 26;
    setNodes((prev) => [
      ...prev,
      { id, type: item.type, label: item.label, x: Math.min(580, 90 + offset), y: Math.min(220, 40 + offset) },
    ]);
    setSelectedId(id);
  };

  const handleNodePointerDown = (evt, node) => {
    evt.stopPropagation();
    if (connectMode) {
      if (!connectFrom) {
        setConnectFrom(node.id);
        setSelectedId(node.id);
      } else if (connectFrom !== node.id) {
        const exists = edges.some((e) => e.from === connectFrom && e.to === node.id);
        if (!exists) {
          pushHistory();
          setEdges((prev) => [
            ...prev,
            { id: `e${Date.now()}`, from: connectFrom, to: node.id, label: edgeLabelInput.trim() },
          ]);
        }
        setConnectFrom(null);
      } else {
        setConnectFrom(null);
      }
      return;
    }
    pushHistory();
    const pos = getSvgCoords(evt);
    dragRef.current = { id: node.id, dx: pos.x - node.x, dy: pos.y - node.y };
    setSelectedId(node.id);
  };

  const handleSvgPointerMove = (evt) => {
    if (!dragRef.current) return;
    const pos = getSvgCoords(evt);
    const { id, dx, dy } = dragRef.current;
    const nx = Math.max(8, Math.min(720 - NODE_W - 8, pos.x - dx));
    const ny = Math.max(8, Math.min(290 - NODE_H - 8, pos.y - dy));
    setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, x: nx, y: ny } : n)));
  };

  const handleSvgPointerUp = () => {
    dragRef.current = null;
  };

  const deleteSelectedNode = () => {
    if (!selectedId) return;
    pushHistory();
    setNodes((prev) => prev.filter((n) => n.id !== selectedId));
    setEdges((prev) => prev.filter((e) => e.from !== selectedId && e.to !== selectedId));
    setSelectedId(null);
    if (connectFrom === selectedId) setConnectFrom(null);
  };

  const handleSync = () => {
    onSyncToNotes?.(serializeArchitectureNotes(nodes, edges));
    setSyncedNotice(true);
    setTimeout(() => setSyncedNotice(false), 2200);
  };

  const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const mermaidCode = buildMermaid(nodes, edges);

  return (
    <div id="hld-whiteboard" className="whiteboard-card">
      <div className="whiteboard-head">
        <div>
          <span className="spec-label">Interactive HLD Architecture Canvas</span>
          <span style={{ fontSize: 11.5, color: 'var(--ink-tertiary)', display: 'block', marginTop: 2 }}>
            Drag components, connect flows, load preset templates, and sync into your graded design notes.
          </span>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handleUndo}
            disabled={history.length === 0}
            title="Undo last diagram change"
          >
            <Undo2 size={13} />
            Undo
          </button>
          <button
            type="button"
            className={`btn btn-sm ${connectMode ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              setConnectMode((v) => !v);
              setConnectFrom(null);
            }}
          >
            <Link2 size={13} />
            {connectMode ? 'Connecting…' : 'Connect'}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowMermaid((v) => !v)}
          >
            <Code2 size={13} />
            {showMermaid ? 'Canvas' : 'Mermaid'}
          </button>
          <button
            id="sync-whiteboard-btn"
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleSync}
          >
            <UploadCloud size={13} />
            {syncedNotice ? 'Synced!' : 'Sync to Notes'}
          </button>
        </div>
      </div>

      {/* Preset Templates Strip */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <span className="spec-label" style={{ marginRight: 2 }}>Templates:</span>
        {Object.entries(TEMPLATES).map(([key, tpl]) => (
          <button
            key={key}
            type="button"
            className="wb-chip"
            style={{ background: 'var(--bg-subtle)' }}
            onClick={() => applyTemplate(key)}
          >
            {tpl.label}
          </button>
        ))}
      </div>

      {/* Palette Strip */}
      <div className="whiteboard-palette">
        {PALETTE.map((item) => (
          <button
            key={item.type}
            type="button"
            className="wb-chip"
            onClick={() => addComponent(item)}
            title={`Add ${item.label}`}
          >
            + {item.label}
          </button>
        ))}
      </div>

      {connectMode && (
        <div className="wb-connect-bar">
          <span>
            {connectFrom
              ? `Now click the destination component from "${nodeById[connectFrom]?.label || ''}".`
              : 'Click a source component, then a target component to draw an arrow.'}
          </span>
          <input
            type="text"
            className="form-input"
            style={{ width: 130, padding: '3px 8px', fontSize: 12 }}
            value={edgeLabelInput}
            onChange={(e) => setEdgeLabelInput(e.target.value)}
            placeholder="Label (gRPC)"
            aria-label="Arrow label"
          />
        </div>
      )}

      {showMermaid ? (
        <pre className="prompt-pre" style={{ margin: 0, maxHeight: 260, overflow: 'auto', fontSize: 12 }}>
          {mermaidCode}
        </pre>
      ) : (
        <div className="wb-canvas-wrap">
          <svg
            ref={svgRef}
            viewBox="0 0 720 290"
            className="wb-svg"
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            onPointerLeave={handleSvgPointerUp}
            onClick={() => {
              if (!connectMode) setSelectedId(null);
            }}
          >
            <defs>
              <marker id="wb-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="#4b5563" />
              </marker>
            </defs>

            <pattern id="wb-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="0.9" fill="#dfdcd3" />
            </pattern>
            <rect width="720" height="290" fill="url(#wb-grid)" />

            {edges.map((e) => {
              const a = nodeById[e.from];
              const b = nodeById[e.to];
              if (!a || !b) return null;
              const x1 = a.x + NODE_W / 2;
              const y1 = a.y + NODE_H / 2;
              const x2 = b.x + NODE_W / 2;
              const y2 = b.y + NODE_H / 2;
              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2;
              return (
                <g
                  key={e.id}
                  style={{ cursor: 'pointer' }}
                  onClick={(evt) => {
                    evt.stopPropagation();
                    pushHistory();
                    setEdges((prev) => prev.filter((item) => item.id !== e.id));
                  }}
                >
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#4b5563" strokeWidth="1.8" markerEnd="url(#wb-arrow)" />
                  <title>Click arrow to delete</title>
                  {e.label && (() => {
                    const text = e.label.slice(0, 11);
                    const pillW = Math.max(32, text.length * 6.2 + 10);
                    return (
                      <g>
                        <rect x={mx - pillW / 2} y={my - 9} width={pillW} height="16" rx="4" fill="#faf9f6" stroke="#d6d3cb" strokeWidth="1" />
                        <text x={mx} y={my + 2.5} textAnchor="middle" fontSize="9" fill="#44403c" fontFamily="JetBrains Mono, monospace">
                          {text}
                        </text>
                      </g>
                    );
                  })()}
                </g>
              );
            })}

            {nodes.map((n) => {
              const meta = paletteMap[n.type] || PALETTE[4];
              const isSelected = selectedId === n.id;
              const isSource = connectFrom === n.id;
              return (
                <g
                  key={n.id}
                  transform={`translate(${n.x}, ${n.y})`}
                  style={{ cursor: connectMode ? 'crosshair' : 'grab' }}
                  onPointerDown={(evt) => handleNodePointerDown(evt, n)}
                >
                  <rect
                    width={NODE_W}
                    height={NODE_H}
                    rx="7"
                    fill={meta.fill}
                    stroke={isSource ? '#0f766e' : isSelected ? '#161614' : meta.stroke}
                    strokeWidth={isSource || isSelected ? 2.4 : 1.4}
                  />
                  <text
                    x={NODE_W / 2}
                    y={NODE_H / 2 + 4}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="600"
                    fill="#161614"
                    fontFamily="Inter, system-ui, sans-serif"
                    style={{ userSelect: 'none', pointerEvents: 'none' }}
                  >
                    {n.label.slice(0, 16)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {/* Instant Architecture SPOF & Bottleneck Self-Check */}
      <div id="wb-architecture-critique" className="wb-critique-box">
        {critique.warnings.length > 0 ? (
          critique.warnings.slice(0, 2).map((w, i) => (
            <div key={i} className="wb-critique-row warn">
              <AlertTriangle size={12} />
              <span>{w}</span>
            </div>
          ))
        ) : (
          <div className="wb-critique-row ok">
            <CheckCircle2 size={12} />
            <span>Solid baseline topology — ingress, caching, async buffering, and connectivity look healthy.</span>
          </div>
        )}
      </div>

      {/* Bottom Selected Node Editor + Stats */}
      <div className="wb-footer">
        {selectedNode ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11.5, color: 'var(--ink-tertiary)' }}>Label:</span>
            <input
              type="text"
              className="form-input"
              style={{ width: 170, padding: '4px 8px', fontSize: 12 }}
              value={selectedNode.label}
              onChange={(e) => {
                const val = e.target.value;
                setNodes((prev) => prev.map((n) => (n.id === selectedNode.id ? { ...n, label: val } : n)));
              }}
              aria-label="Edit component label"
            />
            <button type="button" className="btn btn-ghost btn-sm" onClick={deleteSelectedNode} style={{ color: 'var(--verdict-no)' }}>
              <Trash2 size={13} />
              Delete
            </button>
          </div>
        ) : (
          <span style={{ fontSize: 11.5, color: 'var(--ink-tertiary)' }}>
            {nodes.length} nodes <ArrowRight size={10} style={{ verticalAlign: 'middle' }} /> {edges.length} flows
            {syncedCount ? ' · Notes updated' : ' · Click an arrow to remove it'}
          </span>
        )}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => applyTemplate('starter')}>
          <RotateCcw size={12} />
          Reset
        </button>
      </div>
    </div>
  );
}
