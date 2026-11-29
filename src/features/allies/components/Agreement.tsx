import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Button from "@/components/ui/Button";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";
import Enabled from "@/features/supporters/components/Enabled";
import { useLanguage } from "@/i18n/provider";

import { AGREEMENT, AGREEMENT_NOTE } from "../data/agreement";
import type { EndorsementKind } from "../types";

type Props = {
  onSign: (kind: EndorsementKind) => void;
  // False until the page's script has run: a button pressed earlier would do nothing.
  enabled: boolean;
};

// The five sentences in a panel, with the two ways to sign beside them (below them on a phone)
// and how a signature is verified.
export default function Agreement({ onSign, enabled }: Props) {
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <View style={styles.panel}>
      <View style={styles.sentences}>
        <Heading level="h2">{t("allies.agreementTitle")}</Heading>
        <View role="list" style={styles.list}>
          {AGREEMENT.map((sentence, index) => (
            <View role="listitem" key={sentence.en} style={styles.item}>
              <Text aria-hidden style={styles.number}>{`${index + 1}.`}</Text>
              <Text style={styles.sentence}>{sentence[language]}</Text>
            </View>
          ))}
        </View>
        <Text variant="caption">{AGREEMENT_NOTE[language]}</Text>
      </View>
      <View style={styles.actions}>
        <Enabled enabled={enabled}>
          <Button
            label={t("allies.signOrg")}
            disabled={!enabled}
            onPress={() => onSign("organisation")}
          />
        </Enabled>
        <Enabled enabled={enabled}>
          <Button
            variant="secondary"
            label={t("allies.signExpert")}
            disabled={!enabled}
            onPress={() => onSign("person")}
          />
        </Enabled>
        <Text variant="caption">{t("allies.verification")}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  panel: {
    ...theme.surfaces.card,
    flexDirection: { xs: "column", md: "row" },
    gap: theme.space.s6,
    padding: theme.layout.panelPad,
  },
  // 1.3 to 1, as in the mock. The basis stays `auto` while they stack, because a zero basis in a
  // column collapses them.
  sentences: {
    flexGrow: { xs: 0, md: 1.3 },
    flexShrink: 1,
    flexBasis: { xs: "auto", md: 0 },
    minWidth: 0,
    gap: theme.space.s4,
  },
  list: {
    gap: theme.space.s2,
  },
  item: {
    flexDirection: "row",
    gap: theme.space.s2,
  },
  number: {
    minWidth: 24,
    color: theme.colors.muted,
    fontWeight: "700",
  },
  sentence: {
    flexShrink: 1,
    minWidth: 0,
  },
  actions: {
    flexGrow: { xs: 0, md: 1 },
    flexShrink: 1,
    flexBasis: { xs: "auto", md: 0 },
    minWidth: 0,
    justifyContent: "center",
    gap: theme.space.s3,
  },
}));
