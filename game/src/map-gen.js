// Branching river maps: MAP_ROWS rows, boss alone at the top (last row).
// Every node links forward to 1-2 nodes in the next row, and every node in
// rows above the first is guaranteed at least one incoming link, so the map
// is always fully traversable from any start to the boss.
import { MAP_ROWS } from "./config.js";

const ROW_TYPE_WEIGHTS = [
  ["battle", 46], ["event", 16], ["elite", 12], ["shop", 9], ["rest", 9], ["treasure", 8],
];

function rollNodeType(rng, row) {
  if (row === 0) return "battle";
  if (row === MAP_ROWS - 2) return rng.chance(0.6) ? "rest" : "shop";
  const total = ROW_TYPE_WEIGHTS.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng.float() * total;
  for (const [type, weight] of ROW_TYPE_WEIGHTS) {
    roll -= weight;
    if (roll <= 0) return type;
  }
  return "battle";
}

export function generateActMap(rng, act) {
  const rows = [];
  let nodeSerial = 0;
  for (let row = 0; row < MAP_ROWS; row += 1) {
    const isBossRow = row === MAP_ROWS - 1;
    const count = isBossRow ? 1 : rng.int(2, 4);
    const nodesInRow = [];
    for (let col = 0; col < count; col += 1) {
      const spread = count === 1 ? 0.5 : 0.14 + (0.72 * col) / (count - 1);
      nodesInRow.push({
        id: `a${act}-r${row}-n${nodeSerial++}`,
        act,
        row,
        col,
        type: isBossRow ? "boss" : rollNodeType(rng, row),
        // x/y are fractions of the map panel; y grows upward in render.
        x: spread + (isBossRow ? 0 : (rng.float() - 0.5) * 0.05),
        y: row / (MAP_ROWS - 1),
        next: [],
      });
    }
    rows.push(nodesInRow);
  }

  // Link each node to the nearest one or two nodes in the next row.
  for (let row = 0; row < MAP_ROWS - 1; row += 1) {
    const current = rows[row];
    const above = rows[row + 1];
    for (const node of current) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    // Guarantee every node above is reachable from somewhere below.
    for (const target of above) {
      const hasIncoming = current.some((node) => node.next.includes(target.id));
      if (!hasIncoming) {
        const nearest = current.slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
  }

  const nodes = rows.flat();
  return {
    act,
    rows: MAP_ROWS,
    nodes,
    nodeById: Object.fromEntries(nodes.map((n) => [n.id, n])),
    startNodeIds: rows[0].map((n) => n.id),
    bossNodeId: rows[MAP_ROWS - 1][0].id,
  };
}

// Nodes the player may move to right now.
export function reachableNodeIds(map, currentNodeId, visitedIds) {
  if (!currentNodeId) return map.startNodeIds.slice();
  const current = map.nodeById[currentNodeId];
  if (!current) return [];
  return current.next.filter((id) => !visitedIds.includes(id));
}

// True when a path exists from any start node to the boss (test helper).
export function mapReachesBoss(map) {
  const seen = new Set();
  const queue = map.startNodeIds.slice();
  while (queue.length) {
    const id = queue.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    if (id === map.bossNodeId) return true;
    const node = map.nodeById[id];
    if (node) queue.push(...node.next);
  }
  return false;
}
