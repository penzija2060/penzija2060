import type { Href } from "expo-router";
import { useTranslation } from "react-i18next";

import Band from "@/components/layout/Band";
import { useLanguage } from "@/i18n/provider";
import { localizedHref } from "@/i18n/route";

// The one dark block on the page: one person started this and needs a few more. The button leads to
// the founder's section on the about page.
export default function FounderBand() {
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <Band
      title={t("home.founder.title")}
      text={t("home.founder.text")}
      action={{
        label: t("home.founder.cta"),
        href: localizedHref("/za-nas#osnovachka", language) as Href,
      }}
    />
  );
}
