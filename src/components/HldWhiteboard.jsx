import { ArrowRight, Code2, Link2, RotateCcw, Trash2, UploadCloud } from 'lucide-react';
import { useRef, useState } from 'react';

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

const DEFAULT_NODES = [
  { id: 'n1', type: 'client', label: 'Web / Mobile', x: 36, y: 120 },
  { id: 'n2', type: 'lb', label: 'Load Balancer', x: 185, y: 120 },
  { id: 'n3', type: 'service', label: 'API Service', x: 345, y: 120 },
  { id: 'n4', type: 'cache', label: 'Redis Cache', x: 515, y: 46 },
  { id: 'n5', type: 'sql', label: 'Primary DB', x: 515, y: 192 },
];

const DEFAULT_EDGES = [
  { id: 'e1', from: 'n1', to: 'n2', label: 'HTTPS' },
  { id: 'e2', from: 'n2', to: 'n3', label: 'REST' },
  { id: 'e3', from: 'n3', to: 'n4', label: 'get/set' },
  { id: 'e4', from: 'n3', to: 'n5', label: 'read/write' },
];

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

function serializeArchitectureNotes(nodes, edges) {
  const nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n.label]));
  const flows = edges
    .filter((e) => nodeMap[e.from] && nodeMap[e.to])
    .map((e) => `- ${nodeMap[e.from]} -> ${nodeMap[e.to]}${e.label ? ` (${e.label})` : ''}`);

  const mermaid = buildMermaid(nodes, edges);
  return [
    `## Architecture Diagram (${nodes.length} components, ${edges.length} flows)`,
    `Components: ${nodes.map((n) => n.label).join(', ')}`,
    flows.length ? `\nData Flows:\n${flows.join('\n')}` : '',
    `\n\`\`\`mermaid\n${mermaid}\n\`\`\``,
  ]
    .filter(Boolean)
    .join('\n');
}

export function HldWhiteboard({ onSyncToNotes, syncedCount }) {
  const [nodes, setNodes] = useState(DEFAULT_NODES);
  const [edges, setEdges] = useState(DEFAULT_EDGES);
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

  const getSvgCoords = (evt) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const scaleX = 720 / rect.width;
    const scaleY = 290 / rect.height;
    return {
      x: (evt.clientX - rect.left) * scaleX,
      y: (evt.clientY - rect.top) * scaleY,
    };
  };

  const addComponent = (item) => {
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

  const handleReset = () => {
    setNodes(DEFAULT_NODES);
    setEdges(DEFAULT_EDGES);
    setSelectedId(null);
    setConnectFrom(null);
  };

  const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const mermaidCode = buildMermaid(nodes, edges);

  return (
    <div id="hld-whiteboard" className="whiteboard-card">
      <div className="whiteboard-head">
        <div>
          <span className="spec-label">Interactive HLD Architecture Canvas</span>
          <span style={{ fontSize: 11.5, color: 'var(--ink-tertiary)', display: 'block', marginTop: 2 }}>
            Drag components, connect flows with arrows, and sync directly into your graded design notes.
          </span>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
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

            {/* Subtle paper grid */}
            <pattern id="wb-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="0.9" fill="#dfdcd3" />
            </pattern>
            <rect width="720" height="290" fill="url(#wb-grid)" />

            {/* Edges */}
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
                    setEdges((prev) => prev.filter((item) => item.id !== e.id));
                  }}
                >
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#4b5563" strokeWidth="1.8" markerEnd="url(#wb-arrow)" />
                  <title>Click arrow to delete</title>
                  {e.label && (
                    <g>
                      <rect x={mx - 30} y={my - 10} width="60" height="17" rx="4" fill="#faf9f6" stroke="#d6d3cb" strokeWidth="1" />
                      <text x={mx} y={my + 2} textAnchor="middle" fontSize="9.5" fill="#44403c" fontFamily="JetBrains Mono, monospace">
                        {e.label.slice(0, 10)}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Nodes */}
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
            {syncedCount ? ` · Notes updated` : ' · Click an arrow to remove it'}
          </span>
        )}
        <button type="button" className="btn btn-ghost btn-sm" onClick={handleReset}>
          <RotateCcw size={12} />
          Reset Template
        </button>
      </div>
    </div>
  );
}
