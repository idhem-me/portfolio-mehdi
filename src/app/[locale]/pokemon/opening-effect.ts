type Draw = { rank: number; entry: { dexId?: number } };
export function openingEffect(pack: Draw[], current?: Draw) {
  if (pack.length === 6 && pack.every((card) => card.rank >= 4))
    return "aurora";
  const visible = current ? [current] : pack;
  if (visible.some((card) => card.entry.dexId)) return "spiral";
  if (visible.some((card) => card.rank === 5)) return "grainient";
  if (visible.some((card) => card.rank === 4)) return "heatwave";
}
export type Effect = NonNullable<ReturnType<typeof openingEffect>>;
