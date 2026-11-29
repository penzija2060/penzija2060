import { Link, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Text from "@/components/ui/Text";
import { useLanguage } from "@/i18n/provider";
import { localizedHref } from "@/i18n/route";

import { STEPS } from "../data/steps";

// The ten steps as round links, so a reader can walk the recipe. Taken steps are oxblood; step 10,
// which has not been taken, is white with a dashed teal border, as on the home page's cards. The
// page you are on has a ring around it.
export default function StepNav({ current }: { current: number }) {
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <View role="navigation" aria-label={t("recipe.navLabel")} style={styles.nav}>
      {STEPS.map((step) => (
        <Link
          key={step.n}
          href={localizedHref(`/recept/${step.n}`, language) as Href}
          aria-label={t("recipe.stepLabel", { n: step.n })}
          aria-current={step.n === current ? "page" : undefined}
        >
          <View style={styles.dot(step.done, step.n === current)}>
            <Text style={styles.number(step.done)}>{step.n}</Text>
          </View>
        </Link>
      ))}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  nav: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.space.s2,
  },
  // 44 px: a link is at least that tall (spec section 6).
  dot: (done: boolean, current: boolean) => ({
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.pill,
    backgroundColor: done ? theme.tones.bad.mark : theme.colors.card,
    borderWidth: done ? 0 : 2,
    borderStyle: "dashed",
    borderColor: theme.tones.good.mark,
    outlineStyle: "solid",
    outlineWidth: current ? 3 : 0,
    outlineColor: theme.colors.ink,
    outlineOffset: 2,
  }),
  number: (done: boolean) => ({
    ...theme.typography.caption,
    fontWeight: "800",
    color: done ? theme.colors.onPrimary : theme.tones.good.ink,
  }),
}));
