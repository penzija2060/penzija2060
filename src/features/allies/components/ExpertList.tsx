import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Grid from "@/components/layout/Grid";
import SectionHead from "@/components/layout/SectionHead";
import Text from "@/components/ui/Text";
import { useFormat } from "@/i18n/format";

import type { PublicEndorsement } from "../types";
import { initials } from "../utils/host";
import SiteLink from "@/components/ui/SiteLink";

type Props = {
  experts: PublicEndorsement[];
  onSign: () => void;
  // False until the page's script has run.
  enabled: boolean;
};

// The people who sign by name, first signer first, and a dashed row that opens the form: before
// anyone has signed it is the only row.
export default function ExpertList({ experts, onSign, enabled }: Props) {
  const { t } = useTranslation();

  return (
    <View>
      <SectionHead title={t("allies.expertsTitle")} />
      <View role="list">
        <Grid columns={{ xs: 1, md: 2, lg: 3 }}>
          {experts.map((expert) => (
            <Expert key={expert.slug} expert={expert} />
          ))}
          <YourName onSign={onSign} enabled={enabled} />
        </Grid>
      </View>
    </View>
  );
}

function Expert({ expert }: { expert: PublicEndorsement }) {
  const { t } = useTranslation();
  const { date } = useFormat();
  const line = [expert.title, t("allies.signedOn", { date: date(expert.signedAt) })]
    .filter((part) => part !== undefined)
    .join(" · ");

  return (
    <View role="listitem" style={styles.person}>
      <View aria-hidden style={styles.avatar}>
        <Text variant="label" style={styles.initials}>
          {initials(expert.name)}
        </Text>
      </View>
      <View style={styles.body}>
        <Text variant="strong">{expert.name}</Text>
        <Text variant="caption">{line}</Text>
        {expert.quote ? (
          <Text variant="caption" style={styles.quote}>
            {t("allies.quote", { text: expert.quote })}
          </Text>
        ) : null}
        {expert.website ? <SiteLink url={expert.website} /> : null}
      </View>
    </View>
  );
}

function YourName({ onSign, enabled }: Pick<Props, "onSign" | "enabled">) {
  const { t } = useTranslation();

  return (
    <View role="listitem" style={styles.cell}>
      <Pressable role="button" disabled={!enabled} onPress={onSign} style={styles.yours(enabled)}>
        <View aria-hidden style={styles.emptyAvatar} />
        <View style={styles.body}>
          <Text variant="strong" style={styles.yourName}>
            {t("allies.yourName")}
          </Text>
          <Text variant="caption">{t("allies.signExpert")}</Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  person: {
    ...theme.surfaces.card,
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.s3,
    padding: theme.space.s4,
  },
  cell: {
    flexGrow: 1,
  },
  yours: (enabled: boolean) => ({
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space.s3,
    padding: theme.space.s4,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: theme.colors.faint,
    borderRadius: theme.radius.lg,
    opacity: enabled ? 1 : 0.55,
    _web: { cursor: "pointer" },
  }),
  avatar: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.soft,
  },
  initials: {
    color: theme.colors.body,
  },
  emptyAvatar: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.pill,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: theme.colors.faint,
  },
  body: {
    flexShrink: 1,
    minWidth: 0,
  },
  quote: {
    color: theme.colors.body,
  },
  yourName: {
    color: theme.colors.muted,
  },
}));
