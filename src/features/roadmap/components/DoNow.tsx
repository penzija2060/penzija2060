import { Link, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import SectionHead from "@/components/layout/SectionHead";
import Button from "@/components/ui/Button";
import Heading from "@/components/ui/Heading";
import { ENER_SOURCE_ID } from "@/features/home/data/home";
import { sourceById } from "@/features/sources/data/sources";
import ExternalButton from "@/features/supporters/components/ExternalButton";
import JoinForm from "@/features/supporters/components/JoinForm";
import type { JoinFormData } from "@/features/supporters/types";
import { useLanguage } from "@/i18n/provider";
import { localizedHref } from "@/i18n/route";

// "What you can do now": join with a number (the form, here), ask your MP, share one step of the
// recipe, comment on the ENER draft (the draft law whose public consultation is open: the comment
// goes to ENER, on its own site).
export default function DoNow({ join }: { join: JoinFormData }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const ener = sourceById(ENER_SOURCE_ID);

  return (
    <View>
      <SectionHead title={t("path.doNowTitle")} />
      <View style={styles.layout}>
        <View style={styles.join}>
          <Heading level="h3">{t("path.doNowJoin")}</Heading>
          <JoinForm {...join} source="/patot" headingLevel={3} />
        </View>
        <View style={styles.links}>
          <Link href={localizedHref("/pratenici", language) as Href} asChild>
            <Button variant="secondary" size="sm" icon="arrowRight" label={t("path.doNowMp")} />
          </Link>
          <Link href={localizedHref("/recept", language) as Href} asChild>
            <Button variant="secondary" size="sm" icon="arrowRight" label={t("path.doNowShare")} />
          </Link>
          {ener ? <ExternalButton href={ener.url} label={t("path.doNowComment")} /> : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  // Side by side from `lg`; the basis stays `auto` while they stack, because a zero basis in a
  // column collapses them.
  layout: {
    flexDirection: { xs: "column", lg: "row" },
    alignItems: { xs: "stretch", lg: "flex-start" },
    gap: theme.space.s4,
  },
  join: {
    ...theme.surfaces.card,
    flexGrow: 1.4,
    flexShrink: 1,
    flexBasis: { xs: "auto", lg: 0 },
    minWidth: 0,
    padding: theme.layout.panelPad,
    gap: theme.space.s4,
  },
  links: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: { xs: "auto", lg: 0 },
    minWidth: 0,
    gap: theme.space.s3,
  },
}));
