import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";

export function AboutPage() {
  const t = useTranslations("pokemonDemo.about");
  return (
    <section id="about" className="mx-auto max-w-lg space-y-3">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <p className="text-lg font-medium">{t("intro")}</p>
      <a
        href="https://portfolio.mtmd.fr/"
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-12 rounded-xl bg-muted px-4 items-center justify-between gap-2 font-medium hover:underline focus-visible:ring-2 focus-visible:ring-ring"
      >
        {t("portfolio")}
        <ArrowUpRight size={18} aria-hidden />
      </a>
      <div className="divide-y rounded-2xl border bg-card px-5 text-card-foreground">
        <section className="space-y-1 py-3">
          <h2 className="font-semibold">{t("legal")}</h2>
          <p className="text-sm text-muted-foreground">{t("notice")}</p>
          <p className="text-sm">
            <bdi dir="ltr">
              Pokémon © Nintendo, Creatures, GAME FREAK, The Pokémon Company.
            </bdi>
          </p>
        </section>
        <section className="space-y-1 py-3">
          <h2 className="font-semibold">{t("privacy")}</h2>
          <p className="text-sm text-muted-foreground">{t("data")}</p>
        </section>
      </div>
    </section>
  );
}
