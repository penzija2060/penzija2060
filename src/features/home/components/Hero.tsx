import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Rise from "@/components/layout/Rise";
import Text from "@/components/ui/Text";
import CalculatorPanel from "@/features/calculator/components/CalculatorPanel";
import { DEFAULT_INPUTS } from "@/features/calculator/model";
import JoinForm from "@/features/supporters/components/JoinForm";
import { nextNumber } from "@/features/supporters/utils/counts";

import { JOIN_ID } from "../data/home";
import type { HomeData } from "../types";
import FundCheckLink from "./FundCheckLink";
import GhostYear from "./GhostYear";
import Headline from "./Headline";
import Kicker from "./Kicker";

type Props = {
  data: HomeData;
  // Sits under the two columns, inside the same band (the data strip).
  children?: ReactNode;
};

// The band across the top of the home page: copy on the left (kicker, headline, lead), the
// calculator with the join form on the right from `lg`, stacked below. The three copy blocks and
// the panel rise in one after another. The ghost year sits behind it and the band crops it.
export default function Hero({ data, children }: Props) {
  const { t } = useTranslation();
  const { counts, inputs, fromUrl } = data;
  const initial = inputs ?? DEFAULT_INPUTS;

  return (
    <View style={styles.band}>
      <GhostYear />
      <View style={styles.column}>
        <View style={styles.hero}>
          <View style={styles.copy}>
            <Rise>
              <Kicker />
            </Rise>
            <Rise delayMs={120}>
              <Headline />
            </Rise>
            <Rise delayMs={240}>
              <Text style={styles.lead}>{t("home.lead")}</Text>
            </Rise>
          </View>
          <View style={styles.panel}>
            <Rise delayMs={240}>
              <CalculatorPanel
                key={`${fromUrl}:${initial.age}:${initial.salary}`}
                initial={initial}
                fromUrl={fromUrl}
                compact
              >
                <View style={styles.join}>
                  <View nativeID={JOIN_ID}>
                    <JoinForm
                      nextNumber={nextNumber(counts.lastNumber)}
                      emailAvailable={data.emailAvailable}
                      emailSenderIsTest={data.emailSenderIsTest}
                      viberUrl={data.viberUrl}
                      source="/"
                    />
                  </View>
                  <FundCheckLink />
                </View>
              </CalculatorPanel>
            </Rise>
          </View>
        </View>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  // Full width, so the ghost year sits at the edge of the page; it crops what hangs out.
  band: {
    position: "relative",
    overflow: "hidden",
  },
  column: {
    position: "relative",
    zIndex: 1,
    width: "100%",
    maxWidth: theme.layout.maxWidth,
    alignSelf: "center",
    paddingHorizontal: theme.layout.gutter,
  },
  // 64 from the header on desktop, 48 on tablet, 32 on phones; copy and panel 48 apart (32 on
  // phones).
  hero: {
    flexDirection: { xs: "column", lg: "row" },
    alignItems: { xs: "stretch", lg: "center" },
    gap: { xs: theme.space.s6, md: theme.space.s7 },
    paddingTop: { xs: theme.space.s6, md: theme.space.s7, lg: theme.space.s8 },
  },
  // Equal-ish columns side by side (copy 1, panel 1.2). The basis stays `auto` while they stack:
  // a zero basis in a column collapses them.
  copy: {
    flexGrow: { xs: 0, lg: 1 },
    flexShrink: 1,
    flexBasis: { xs: "auto", lg: 0 },
    minWidth: 0,
    // 20 between the blocks (headline and lead), 16 on phones.
    gap: { xs: theme.space.s4, md: 20 },
  },
  panel: {
    flexGrow: { xs: 0, lg: 1.2 },
    flexShrink: 1,
    flexBasis: { xs: "auto", lg: 0 },
    minWidth: 0,
  },
  lead: {
    ...theme.typography.lead,
    maxWidth: 560,
    color: theme.colors.body,
  },
  join: {
    gap: theme.space.s1,
  },
}));
