import React, { useMemo } from 'react';
import { Trophy } from 'lucide-react';

const BOX_W = 210;
const BOX_H = 50;
const MATCH_W = 46;
const MATCH_H = 38;
const ROW_STEP = 72;
const NUM_W = 28;
const COL_STEP = 92;
const SIDE_GAP = 42;
const PAD_Y = 36;
const PAD_X = 16;

function buildDisplayTree(fixture) {
  const matches = fixture.matches || [];
  if (!matches.length) return null;

  const byRound = new Map();
  for (const m of matches) {
    const r = m.round || 1;
    if (!byRound.has(r)) byRound.set(r, []);
    byRound.get(r).push(m);
  }
  const rounds = Array.from(byRound.keys()).sort((a, b) => a - b);
  const maxRound = rounds[rounds.length - 1];
  const finalMatch = byRound.get(maxRound)?.[0];
  if (!finalMatch) return null;

  const makeLeaf = (corner) => ({
    kind: 'leaf',
    name: corner?.name && corner.name !== 'TBD' ? corner.name : 'TBD',
    serialNumber: corner?.serialNumber ?? null,
    corner,
  });

  const makeMatchNode = (match, r, idx) => {
    if (!match) return makeLeaf({ name: 'BYE' });
    if (match.status === 'bye') {
      const winnerCorner = match.winnerCorner === 'blue' ? match.blueCorner : match.redCorner;
      return makeLeaf(winnerCorner);
    }
    if (r === 1) {
      return {
        kind: 'match',
        match,
        depth: 1,
        top: makeLeaf(match.redCorner),
        bottom: makeLeaf(match.blueCorner),
      };
    }
    const prevList = byRound.get(r - 1) || [];
    const topChild = makeMatchNode(prevList[idx * 2], r - 1, idx * 2);
    const botChild = makeMatchNode(prevList[idx * 2 + 1], r - 1, idx * 2 + 1);
    const depth = Math.max(topChild.kind === 'leaf' ? 0 : topChild.depth, botChild.kind === 'leaf' ? 0 : botChild.depth) + 1;
    return {
      kind: 'match',
      match,
      depth,
      top: topChild,
      bottom: botChild,
    };
  };

  const root = makeMatchNode(finalMatch, maxRound, 0);

  // Assign sequential display match numbers (left-to-right, bottom-up, final last)
  let nextMatchNum = 1;
  const assignMatchNumbers = (node) => {
    if (!node || node.kind === 'leaf') return;
    assignMatchNumbers(node.top);
    assignMatchNumbers(node.bottom);
    node.displayNum = nextMatchNum;
    nextMatchNum += 1;
  };
  assignMatchNumbers(root);

  return root;
}

function getTreeMaxDepth(node) {
  if (!node || node.kind === 'leaf') return 0;
  return 1 + Math.max(getTreeMaxDepth(node.top), getTreeMaxDepth(node.bottom));
}

function collectLeaves(node, out = []) {
  if (!node) return out;
  if (node.kind === 'leaf') {
    out.push(node);
    return out;
  }
  collectLeaves(node.top, out);
  collectLeaves(node.bottom, out);
  return out;
}

function layoutSide(node, { side, leafStartIdx, totalLeaves, centerMatchX, maxSideDepth, startDepth, playerIndexCounter }) {
  const leafNodes = [];
  const matchNodes = [];
  const lines = [];

  // Map every leaf vertically with even spacing
  const leaves = collectLeaves(node, []);
  const slotHeight = (Math.max(totalLeaves, 2) * ROW_STEP) / Math.max(leaves.length, 1);

  let leafCounter = 0;
  const place = (n, depthFromOuter) => {
    if (n.kind === 'leaf') {
      const y = PAD_Y + leafCounter * slotHeight + slotHeight / 2;
      leafCounter += 1;
      const num = playerIndexCounter.value;
      playerIndexCounter.value += 1;
      const x = side === 'left'
        ? PAD_X + NUM_W
        : (centerMatchX * 2) - PAD_X - NUM_W - BOX_W;
      const placed = { ...n, side, x, y, playerNum: num };
      leafNodes.push(placed);
      return {
        x: side === 'left' ? x + BOX_W : x,
        y,
        kind: 'leaf',
      };
    }

    const topAnchor = place(n.top, depthFromOuter - 1);
    const botAnchor = place(n.bottom, depthFromOuter - 1);
    const y = (topAnchor.y + botAnchor.y) / 2;
    const matchCenterX = side === 'left'
      ? PAD_X + NUM_W + BOX_W + SIDE_GAP + depthFromOuter * COL_STEP
      : (centerMatchX * 2) - (PAD_X + NUM_W + BOX_W + SIDE_GAP + depthFromOuter * COL_STEP);

    const winnerName = n.match?.winnerCorner === 'red'
      ? n.match.redCorner?.name
      : n.match?.winnerCorner === 'blue'
        ? n.match.blueCorner?.name
        : null;

    matchNodes.push({
      id: n.match._id,
      match: n.match,
      displayNum: n.displayNum,
      x: matchCenterX - MATCH_W / 2,
      y: y - MATCH_H / 2,
      cx: matchCenterX,
      cy: y,
      winnerName,
      isFinal: false,
    });

    const boxInX = side === 'left' ? matchCenterX - MATCH_W / 2 : matchCenterX + MATCH_W / 2;
    const stemX = side === 'left' ? boxInX - 16 : boxInX + 16;

    // Orthogonal lines from top & bottom children into this match box
    lines.push(`M ${topAnchor.x} ${topAnchor.y} L ${stemX} ${topAnchor.y} L ${stemX} ${y} L ${boxInX} ${y}`);
    lines.push(`M ${botAnchor.x} ${botAnchor.y} L ${stemX} ${botAnchor.y} L ${stemX} ${y} L ${boxInX} ${y}`);

    return {
      x: side === 'left' ? matchCenterX + MATCH_W / 2 : matchCenterX - MATCH_W / 2,
      y,
      kind: 'match',
    };
  };

  const rootAnchor = place(node, maxSideDepth - startDepth);
  return { rootAnchor, leafNodes, matchNodes, lines };
}

export function TournamentBracket({ fixture, onSelectMatch }) {
  const layout = useMemo(() => {
    const root = buildDisplayTree(fixture);
    if (!root || root.kind !== 'match') return null;

    const leftDepth = getTreeMaxDepth(root.top);
    const rightDepth = getTreeMaxDepth(root.bottom);
    const maxSideDepth = Math.max(leftDepth, rightDepth, 1);

    const leftLeavesCount = collectLeaves(root.top, []).length;
    const rightLeavesCount = collectLeaves(root.bottom, []).length;
    const maxLeavesPerSide = Math.max(leftLeavesCount, rightLeavesCount, 2);

    const halfWidth = PAD_X + NUM_W + BOX_W + SIDE_GAP + (maxSideDepth - 1) * COL_STEP + MATCH_W / 2 + 46;
    const centerMatchX = halfWidth;
    const totalW = halfWidth * 2;
    const bracketHeight = maxLeavesPerSide * ROW_STEP;
    const totalH = PAD_Y * 2 + bracketHeight + 70;

    const playerIndexCounter = { value: 1 };

    const left = layoutSide(root.top, {
      side: 'left',
      leafStartIdx: 0,
      totalLeaves: maxLeavesPerSide,
      centerMatchX,
      maxSideDepth,
      startDepth: Math.max(0, maxSideDepth - leftDepth) + 1,
      playerIndexCounter,
    });

    const right = layoutSide(root.bottom, {
      side: 'right',
      leafStartIdx: 0,
      totalLeaves: maxLeavesPerSide,
      centerMatchX,
      maxSideDepth,
      startDepth: Math.max(0, maxSideDepth - rightDepth) + 1,
      playerIndexCounter,
    });

    const finalY = (left.rootAnchor.y + right.rootAnchor.y) / 2;
    const finalMatchNode = {
      id: root.match._id,
      match: root.match,
      displayNum: root.displayNum,
      x: centerMatchX - MATCH_W / 2,
      y: finalY - MATCH_H / 2,
      cx: centerMatchX,
      cy: finalY,
      winnerName: root.match?.winnerCorner === 'red'
        ? root.match.redCorner?.name
        : root.match?.winnerCorner === 'blue'
          ? root.match.blueCorner?.name
          : null,
      isFinal: true,
    };

    const resultY = Math.min(totalH - 52, finalY + MATCH_H / 2 + 54);
    const finalLines = [
      `M ${left.rootAnchor.x} ${left.rootAnchor.y} L ${centerMatchX - MATCH_W / 2} ${finalY}`,
      `M ${right.rootAnchor.x} ${right.rootAnchor.y} L ${centerMatchX + MATCH_W / 2} ${finalY}`,
      `M ${centerMatchX} ${finalY + MATCH_H / 2} L ${centerMatchX} ${resultY - 18}`,
    ];

    return {
      totalW,
      totalH,
      centerMatchX,
      resultY,
      leaves: [...left.leafNodes, ...right.leafNodes],
      matches: [...left.matchNodes, ...right.matchNodes, finalMatchNode],
      lines: [...left.lines, ...right.lines, ...finalLines],
      finalWinner: finalMatchNode.winnerName,
    };
  }, [fixture]);

  if (!layout) return null;

  return (
    <div
      className="overflow-x-auto rounded-xl border border-neutral-300 p-4 shadow-sm"
      style={{ backgroundColor: '#FFFFFF', color: '#111111' }}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-2">
        <div>
          <p className="font-display text-sm font-bold uppercase tracking-wider" style={{ color: '#000000' }}>
            {fixture.title} &bull; {fixture.weightCategory}
          </p>
          <p className="text-[11px]" style={{ color: '#555555' }}>
            SEUNG Taekwondo Academy &bull; Tap any numbered match box to score &amp; advance the winner
          </p>
        </div>
        {layout.finalWinner && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
            <Trophy className="h-3.5 w-3.5 text-amber-600" /> CHAMPION: {layout.finalWinner.toUpperCase()}
          </span>
        )}
      </div>

      <div className="mx-auto" style={{ width: layout.totalW, minWidth: layout.totalW }}>
        <svg
          width={layout.totalW}
          height={layout.totalH}
          viewBox={`0 0 ${layout.totalW} ${layout.totalH}`}
          className="block select-none"
        >
          {/* Bracket Connector Lines */}
          {layout.lines.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="#111111" strokeWidth="1.6" strokeLinejoin="miter" />
          ))}

          {/* Player Leaf Boxes */}
          {layout.leaves.map((leaf, i) => {
            const numX = leaf.side === 'left' ? leaf.x - 10 : leaf.x + BOX_W + 10;
            const numAnchor = leaf.side === 'left' ? 'end' : 'start';
            const subtitle = leaf.serialNumber
              ? `Att #${leaf.serialNumber} | SEUNG TKD`
              : leaf.name === 'TBD'
                ? 'Waiting for opponent'
                : 'SEUNG Taekwondo Academy';
            return (
              <g key={i}>
                <text
                  x={numX}
                  y={leaf.y + 4}
                  textAnchor={numAnchor}
                  fontSize="11"
                  fontWeight="600"
                  fill="#222222"
                  fontFamily="Inter, Arial, sans-serif"
                >
                  {leaf.playerNum})
                </text>
                <rect
                  x={leaf.x}
                  y={leaf.y - BOX_H / 2}
                  width={BOX_W}
                  height={BOX_H}
                  fill="#FFFFFF"
                  stroke="#111111"
                  strokeWidth="1.8"
                />
                <text
                  x={leaf.x + 10}
                  y={leaf.y - 4}
                  fontSize="12"
                  fontWeight="800"
                  fill="#000000"
                  fontFamily="Inter, Arial, sans-serif"
                >
                  {String(leaf.name || 'TBD').toUpperCase().slice(0, 24)}
                </text>
                <text
                  x={leaf.x + 10}
                  y={leaf.y + 13}
                  fontSize="9.5"
                  fill="#555555"
                  fontFamily="Inter, Arial, sans-serif"
                >
                  {subtitle}
                </text>
              </g>
            );
          })}

          {/* Numbered Match Boxes (clickable!) */}
          {layout.matches.map((m) => {
            const canScore = Boolean(m.match?.redCorner?.studentId && m.match?.blueCorner?.studentId && m.match?.status !== 'bye');
            const isDone = m.match?.status === 'completed';
            return (
              <g
                key={m.id}
                onClick={() => onSelectMatch && onSelectMatch(m.match)}
                style={{ cursor: canScore || isDone ? 'pointer' : 'default' }}
              >
                {m.winnerName && (
                  <text
                    x={m.cx}
                    y={m.y - 6}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="700"
                    fill="#111111"
                    fontFamily="Inter, Arial, sans-serif"
                  >
                    {m.isFinal
                      ? `WINNER: ${String(m.winnerName).toUpperCase().slice(0, 20)}`
                      : String(m.winnerName).toUpperCase().slice(0, 16)}
                  </text>
                )}
                <rect
                  x={m.x}
                  y={m.y}
                  width={MATCH_W}
                  height={MATCH_H}
                  fill={isDone ? '#FEF3C7' : canScore ? '#FFFFFF' : '#F3F4F6'}
                  stroke={m.isFinal ? '#C62828' : '#111111'}
                  strokeWidth={m.isFinal ? '2.2' : '1.8'}
                />
                <text
                  x={m.cx}
                  y={m.cy + 5}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="800"
                  fill="#000000"
                  fontFamily="Inter, Arial, sans-serif"
                >
                  {m.displayNum}
                </text>
              </g>
            );
          })}

          {/* Center RESULT Box */}
          <g>
            <rect
              x={layout.centerMatchX - 72}
              y={layout.resultY - 18}
              width={144}
              height={36}
              fill={layout.finalWinner ? '#FEF3C7' : '#FFFFFF'}
              stroke="#111111"
              strokeWidth="1.8"
            />
            <text
              x={layout.centerMatchX}
              y={layout.resultY + (layout.finalWinner ? -3 : 4)}
              textAnchor="middle"
              fontSize={layout.finalWinner ? '9' : '11'}
              fontWeight="800"
              fill="#000000"
              fontFamily="Inter, Arial, sans-serif"
            >
              RESULT
            </text>
            {layout.finalWinner && (
              <text
                x={layout.centerMatchX}
                y={layout.resultY + 11}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="800"
                fill="#C62828"
                fontFamily="Inter, Arial, sans-serif"
              >
                {String(layout.finalWinner).toUpperCase().slice(0, 18)}
              </text>
            )}
          </g>
        </svg>
      </div>
    </div>
  );
}
