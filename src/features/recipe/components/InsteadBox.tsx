import { createElement } from "react";
import { useTranslation } from "react-i18next";
import { Image, Platform, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Chip from "@/components/ui/Chip";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";
import { statusTone } from "@/features/roadmap/utils/tone";
import { useLanguage } from "@/i18n/provider";

import type { Step } from "../data/types";
import SourceList from "./SourceList";

// "Наместо тоа": the rule, the two countries that run it, where the government's drafts stand
// against it (a chip with a word in it: oxblood none, copper in draft or partly, teal here), and
// the sources. On the teal surface, because this is the blueprint. A country gets a small SVG flag
// (`public/flags`, never an emoji: Windows draws those as letters), set at a fixed size so nothing
// moves when it loads; the name beside it carries the meaning, so the flag is hidden from
// assistive technology.
export default function InsteadBox({ step }: { step: Step }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { rule, countries, draftStatus, draftNote, sourceIds } = step.instead;

  return (
    <View style={styles.box}>
      <Heading level="h3" style={styles.title}>
        {t("recipe.insteadTitle")}
      </Heading>
      <Text style={styles.text}>{rule[language]}</Text>
      <View role="list" style={styles.countries}>
        {countries.map((country) => (
          <View role="listitem" key={country.name.en} style={styles.country}>
            <View aria-hidden style={styles.flag}>
              {Platform.OS === "web" ? (
                // A plain img: server-rendered with its address, so the flag is in the first paint
                // (React Native's Image sets its source only after hydration).
                createElement("img", {
                  src: `/flags/${country.code}.svg`,
                  alt: "",
                  "aria-hidden": true,
                  width: FLAG_WIDTH,
                  height: FLAG_HEIGHT,
                  style: FLAG_IMAGE_STYLE,
                })
              ) : (
                <Image
                  accessibilityElementsHidden
                  source={{ uri: `/flags/${country.code}.svg` }}
                  resizeMode="stretch"
                  style={FLAG_SIZE}
                />
              )}
            </View>
            <Text style={styles.countryText}>
              <Text variant="strong" style={styles.countryName}>
                {country.name[language]}
              </Text>
              {`: ${country.what[language]}`}
            </Text>
          </View>
        ))}
      </View>
      <View style={styles.draft}>
        <Text variant="caption" style={styles.draftLabel}>
          {t("recipe.draftLabel")}
        </Text>
        <Chip
          tone={statusTone("demand", draftStatus)}
          label={t(`recipe.draftStatus.${draftStatus}`)}
        />
        <Text style={styles.text}>{draftNote[language]}</Text>
      </View>
      <SourceList ids={sourceIds} />
    </View>
  );
}

// Inside the 1 px border of `styles.flag` (20 × 14 with the border).
const FLAG_WIDTH = 18;
const FLAG_HEIGHT = 12;
const FLAG_SIZE = { width: FLAG_WIDTH, height: FLAG_HEIGHT } as const;
const FLAG_IMAGE_STYLE = { display: "block", ...FLAG_SIZE } as const;

const styles = StyleSheet.create((theme) => ({
  box: {
    padding: theme.layout.panelPad,
    gap: theme.space.s4,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.tones.good.surface,
  },
  title: {
    color: theme.tones.good.ink,
  },
  text: {
    color: theme.colors.ink,
  },
  countries: {
    gap: theme.space.s3,
  },
  country: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.space.s3,
  },
  // 20 by 14 (the line's 25 leaves 5 above and below), rounded, with a hairline so a white flag
  // shows against the teal surface.
  flag: {
    width: 20,
    height: 14,
    marginTop: 5,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: theme.colors.line,
    overflow: "hidden",
  },
  countryName: {
    fontWeight: "800",
    color: theme.tones.good.ink,
  },
  countryText: {
    flexShrink: 1,
    minWidth: 0,
    color: theme.colors.ink,
  },
  draft: {
    gap: theme.space.s2,
  },
  draftLabel: {
    color: theme.tones.good.ink,
  },
}));
