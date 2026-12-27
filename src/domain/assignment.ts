export type Line = { id: number; number: number; active: boolean; load: number; lastAssigned: number };

export function chooseLine(lines: Line[], is4x4: boolean): Line | null {
  // Los 4x4 solo pueden ir a la línea 4. Los demás vehículos pueden usar
  // cualquiera de las cuatro líneas y se distribuyen por menor carga.
  const allowedNumbers = is4x4 ? [4] : [1, 2, 3, 4];
  const compatible = lines.filter((line) => line.active && allowedNumbers.includes(line.number));
  const candidates = compatible.length ? compatible : lines.filter((line) => allowedNumbers.includes(line.number));
  candidates.sort((a, b) => a.load - b.load || a.lastAssigned - b.lastAssigned || a.number - b.number);
  return candidates[0] ?? null;
}
