export function PokemonTypes({
  ids,
  labels,
}: {
  ids: number[];
  labels: string[];
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1 gap-y-0.5 align-middle">
      {ids.map((id, index) => (
        <span key={id} className="inline-flex items-center gap-1">
          {index > 0 && <span aria-hidden> · </span>}
          {/* Only the first 36 × 32 pixels of each local strip contain the symbol. */}
          <span
            aria-hidden
            data-type-icon={id}
            className="size-[1.25em] shrink-0 rounded-full bg-no-repeat"
            style={{
              backgroundImage: `url(/pokemon/types/${id}.png)`,
              backgroundSize: "450% 100%",
              backgroundPosition: "3.57% center",
            }}
          />
          {labels[id - 1]}
        </span>
      ))}
    </span>
  );
}
