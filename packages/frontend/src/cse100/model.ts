export function searchState(deck: number[], target: number, moves: number[]) {
  let low = 0,
    high = deck.length - 1;
  for (const i of moves) {
    if (deck[i] === target) break;
    if (deck[i] < target) low = i + 1;
    else high = i - 1;
  }
  return { low, high, mid: Math.floor((low + high) / 2) };
}

export function buildTree(order: number[]) {
  const nodes: { key: number; parent: number | null; level: number }[] = [];
  for (const key of order) {
    let parent: number | null = null;
    let level = 1;
    let node = nodes[0];
    while (node) {
      parent = node.key;
      level++;
      const child = nodes.find((n) => n.parent === parent && n.key < node.key === key < node.key);
      if (!child) break;
      node = child;
    }
    nodes.push({ key, parent, level });
  }
  return { nodes, depth: Math.max(0, ...nodes.map((n) => n.level)) };
}
