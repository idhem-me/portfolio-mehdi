import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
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
  return (
    <Prototype
      entries={[4, 5, 130, 6, 150, 151].map((id) =>
        getPokemon(String(id), locale)!,
      )}
    />
  );
}
