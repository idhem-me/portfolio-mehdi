"use client";
import { speciesLimit } from "./rotation";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { locales, localeNames, type Locale } from "@/i18n/routing";
import {
  DESIGN_SYSTEMS,
  useDesignSystem,
} from "@/components/design-system/provider";
import { isDesignSystem } from "@/components/design-system/registry";
import { Choice } from "./choice";
import { Button } from "@/components/ui/button";
import {
  ImageIcon,
  Languages,
  Palette,
  ChartNoAxesColumn,
  ChevronRight,
} from "lucide-react";

export function Settings({
  style,
  chooseStyle,
  count,
  openOdds,
}: {
  openOdds: () => void;
  style: string;
  chooseStyle: (value: string) => void;
  count: number;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const { designSystem, setDesignSystem } = useDesignSystem();
  const fields = [
    {
      icon: ImageIcon,
      label: t("pokemonDemo.illustration"),
      value: style,
      options: [
        {
          value: "auto",
          label: t("pokemonDemo.animatedArt", {
            count,
            total: speciesLimit * 2,
          }),
        },
        { value: "static", label: t("pokemonDemo.staticArt") },
      ],
      onChange: chooseStyle,
    },
    {
      icon: Languages,
      label: t("language.label"),
      value: locale,
      options: locales.map((value) => ({ value, label: localeNames[value] })),
      onChange: (next: string) => {
        if (next !== locale)
          router.replace(pathname + window.location.search + "#settings", {
            locale: next as Locale,
          });
      },
    },
    {
      icon: Palette,
      label: t("designSystem.label"),
      value: designSystem,
      options: DESIGN_SYSTEMS.map(({ id, label }) => ({ value: id, label })),
      onChange: (next: string) => {
        if (isDesignSystem(next)) setDesignSystem(next);
      },
    },
  ];
  return (
    <section id="settings" className="mx-auto max-w-md space-y-6">
      <h1 className="text-2xl font-semibold">{t("pokemonDemo.settings")}</h1>
      {fields.map(({ icon: Icon, ...field }) => (
        <div key={field.label} className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Icon aria-hidden className="size-4 text-muted-foreground" />
            {field.label}
          </div>
          <Choice {...field} />
        </div>
      ))}
      <Button
        variant="outline"
        className="min-h-12 w-full justify-start whitespace-normal text-start"
        onClick={openOdds}
      >
        <ChartNoAxesColumn />
        {t("pokemonDemo.odds.title")}
        <ChevronRight className="ms-auto rtl:rotate-180" />
      </Button>
    </section>
  );
}
