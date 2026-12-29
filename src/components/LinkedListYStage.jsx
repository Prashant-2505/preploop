/**
 * True 2-Lane Y-Shaped Linked List Visualizer for Intersection of Two Linked Lists.
 * Renders List A prefix (top), List B prefix (bottom), and the REAL shared tail
 * (right) converging visually — or two clean disjoint lists ending at null.
 */

export function LinkedListYStage({ yState }) {
  if (!yState) return null;
  const {
    aNodes = [],
    bNodes = [],
    cNodes = [],
    pA = null,
    pB = null,
    pAPass = '',
    pBPass = '',
    stepsA = 0,
    stepsB = 0,
    jumpEvent = '',
    foundNodeId = null,
    seenIds = [],
    discardIds = [],
    activeIds = [],
  } = yState;

  const seenSet = new Set(seenIds);
  const discardSet = new Set(discardIds);
  const activeSet = new Set(activeIds);

  const renderNode = (node) => {
    const isPA = pA === node.id;
    const isPB = pB === node.id;
    const isFound = foundNodeId === node.id;
    const isSeen = seenSet.has(node.id);
    const isDiscard = discardSet.has(node.id);
    const isActive = activeSet.has(node.id) || isPA || isPB;
    const cls = isFound
      ? 'state-match'
      : isActive
        ? 'state-active'
        : isSeen
          ? 'state-visited'
          : isDiscard
            ? 'state-discard'
            : 'state-idle';
    return (
      <div key={node.id} className="yll-node-seg">
        <div className="yll-node-wrap">
          <div className="yll-ptr-row">
            {isPA && <span className="dsa-ptr-badge ptr-default">pA ↓</span>}
            {isPB && <span className="dsa-ptr-badge ptr-mid">pB ↓</span>}
          </div>
          <div className={`yll-node ${cls}`}>
            <span className="yll-node-id">{node.label}</span>
            <strong className="yll-node-val">{node.val}</strong>
          </div>
        </div>
        <span className="yll-arrow" aria-hidden="true">→</span>
      </div>
    );
  };

  const pAIsNull = pA === null;
  const pBIsNull = pB === null;
  const hasShared = cNodes.length > 0;

  return (
    <div id="y-linkedlist-stage" className="yll-stage">
      {/* Live pointer jump callout */}
      {jumpEvent && (
        <div className={`yll-jump-banner ${foundNodeId ? 'is-match' : ''}`}>
          {jumpEvent}
        </div>
      )}

      {/* True 2-Lane Y Diagram */}
      <div className="yll-scroll">
        <div className={`yll-diagram ${hasShared ? 'has-shared' : 'is-disjoint'}`}>
          {/* Left Prefix Lanes */}
          <div className="yll-prefixes">
            <div className="yll-lane">
              <span className="yll-lane-tag lane-a">List A</span>
              <div className="yll-chain">
                {aNodes.map(renderNode)}
                {!hasShared && (
                  <div className="yll-node-wrap">
                    <div className="yll-ptr-row">
                      {pAIsNull && pAPass && <span className="dsa-ptr-badge ptr-default">pA ↓</span>}
                      {pBIsNull && pBPass && pBPass.includes('A') && <span className="dsa-ptr-badge ptr-mid">pB ↓</span>}
                    </div>
                    <div className={`yll-node yll-null ${pAIsNull && pAPass ? 'state-active' : ''}`}>
                      null
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="yll-lane">
              <span className="yll-lane-tag lane-b">List B</span>
              <div className="yll-chain">
                {bNodes.map(renderNode)}
                {!hasShared && (
                  <div className="yll-node-wrap">
                    <div className="yll-ptr-row">
                      {pBIsNull && pBPass && !pBPass.includes('A') && <span className="dsa-ptr-badge ptr-mid">pB ↓</span>}
                      {pAIsNull && pAPass && pAPass.includes('B') && <span className="dsa-ptr-badge ptr-default">pA ↓</span>}
                    </div>
                    <div className={`yll-node yll-null ${pBIsNull && pBPass ? 'state-active' : ''}`}>
                      null
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Real Converging Y-Connector & Shared Tail */}
          {hasShared && (
            <>
              <div className="yll-merge-bracket" aria-hidden="true">
                <span className="yll-merge-top" />
                <span className="yll-merge-mid" />
                <span className="yll-merge-bot" />
              </div>
              <div className="yll-shared-lane">
                <span className="yll-lane-tag lane-c">Shared</span>
                <div className="yll-chain">
                  {cNodes.map(renderNode)}
                  <div className="yll-node-wrap">
                    <div className="yll-ptr-row">
                      {pAIsNull && <span className="dsa-ptr-badge ptr-default">pA ↓</span>}
                      {pBIsNull && <span className="dsa-ptr-badge ptr-mid">pB ↓</span>}
                    </div>
                    <div className={`yll-node yll-null ${pAIsNull || pBIsNull ? 'state-active' : ''}`}>
                      null
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Live Pointer Status Strip */}
      <div className="yll-status-strip">
        <div className="yll-status-pill">
          <span className="yll-dot dot-a" />
          <strong>pA:</strong> <code>{pA || 'null'}</code>
          {pAPass && <span className="yll-status-sub">· {pAPass}</span>}
          {stepsA > 0 && <span className="yll-status-sub">· {stepsA} steps</span>}
        </div>
        <div className="yll-status-pill">
          <span className="yll-dot dot-b" />
          <strong>pB:</strong> <code>{pB || 'null'}</code>
          {pBPass && <span className="yll-status-sub">· {pBPass}</span>}
          {stepsB > 0 && <span className="yll-status-sub">· {stepsB} steps</span>}
        </div>
      </div>
    </div>
  );
}
