export type Line = { id: number; number: number; active: boolean; load: number; lastAssigned: number };

export function chooseLine(lines: Line[], is4x4: boolean): Line | null {
  // La línea 4 se reserva para 4x4. Los demás vehículos pueden usarla
  // únicamente como respaldo cuando ninguna línea común (1-3) está disponible.
  const allowedNumbers = is4x4
    ? [4]
    : lines.some((line) => line.active && line.number >= 1 && line.number <= 3)
      ? [1, 2, 3]
      : [4];
  const compatible = lines
    .filter((line) => line.active && allowedNumbers.includes(line.number))
    .sort((a, b) => a.load - b.load || a.lastAssigned - b.lastAssigned || a.number - b.number);
  return compatible[0] ?? null;
}
