import { notFound } from "next/navigation";
import { specialEntries } from "@/features/pokemon/appearances";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getPokemon } from "@/features/pokemon/data";
import Prototype from "./prototype";

export const instant = false;
export const metadata = { robots: { index: false, follow: false } };
export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  if (process.env.NODE_ENV !== "development" || process.env.VERCEL) notFound();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "pokemonDemo" });
  const mega = specialEntries([getPokemon("6", locale)!], 1, (k) => t(k)).find(
    (entry) => entry.id === 30034,
  )!;
  return (
    <Prototype
      secret={mega}
      entries={[4, 5, 130, 6, 150, 151].map((id) =>
        getPokemon(String(id), locale)!,
      )}
    />
  );
}
