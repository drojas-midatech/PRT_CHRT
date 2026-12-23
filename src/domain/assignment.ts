export type Line = { id: number; number: number; active: boolean; load: number; lastAssigned: number };

export function chooseLine(lines: Line[], is4x4: boolean): Line | null {
  const compatible = lines
    .filter((line) => line.active && (is4x4 ? line.number === 4 : line.number >= 1 && line.number <= 3))
    .sort((a, b) => a.load - b.load || a.lastAssigned - b.lastAssigned || a.number - b.number);
  return compatible[0] ?? null;
}
