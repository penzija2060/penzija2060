import { Link, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import Button from "@/components/ui/Button";
import { useLanguage } from "@/i18n/provider";
import { localizedHref } from "@/i18n/route";

import Page from "./Page";
import SectionHead from "./SectionHead";

// The router's not-found screen, in the language of the address that was not found: the page's
// header and footer, the title as the one h1, and a way back home. A step number that does not
// exist is answered by the middleware's own HTML instead (`src/lib/notFoundHtml.ts`).
export default function NotFoundScreen() {
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <Page>
      <View>
        <SectionHead level="h1" title={t("notFound.title")} lead={t("notFound.description")} />
        <Link href={localizedHref("/", language) as Href} asChild>
          <Button label={t("notFound.home")} />
        </Link>
      </View>
    </Page>
  );
}
