import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Grid from "@/components/layout/Grid";
import SectionHead from "@/components/layout/SectionHead";
import Chip from "@/components/ui/Chip";
import Text from "@/components/ui/Text";

import type { PublicEndorsement } from "../types";
import SiteLink from "@/components/ui/SiteLink";

// The wall has ten places for the first organisations; once ten have signed it simply grows.
const PLACES = 10;

// The organisations that signed, first signer first, then dashed places up to ten: "first
// organisation", "second place", "third place", then the number. Nothing here changes after the
// page has loaded, so the wall takes its room from the first byte.
export default function OrgWall({ organisations }: { organisations: PublicEndorsement[] }) {
  const { t } = useTranslation();
  const open = Math.max(0, PLACES - organisations.length);

  return (
    <View>
      <SectionHead
        title={t("allies.orgsTitle")}
        aside={open > 0 ? <Chip label={t("allies.orgsSlots")} /> : null}
      />
      <View role="list">
        <Grid columns={{ xs: 2, md: 3, lg: 5 }}>
          {organisations.map((organisation) => (
            <OrgCard key={organisation.slug} organisation={organisation} />
          ))}
          {Array.from({ length: open }, (_, index) => (
            <Place
              key={`place-${organisations.length + index + 1}`}
              place={organisations.length + index + 1}
            />
          ))}
        </Grid>
      </View>
    </View>
  );
}

function OrgCard({ organisation }: { organisation: PublicEndorsement }) {
  const { t } = useTranslation();

  return (
    <View role="listitem" style={styles.card}>
      <Text variant="strong">{organisation.name}</Text>
      {organisation.title ? <Text variant="caption">{organisation.title}</Text> : null}
      {organisation.quote ? (
        <Text variant="caption" style={styles.quote}>
          {t("allies.quote", { text: organisation.quote })}
        </Text>
      ) : null}
      {organisation.website ? <SiteLink url={organisation.website} /> : null}
    </View>
  );
}

// An open place, by its number on the wall.
function Place({ place }: { place: number }) {
  const { t } = useTranslation();
  const label =
    place === 1
      ? t("allies.slotFirst")
      : place === 2
        ? t("allies.slotSecond")
        : place === 3
          ? t("allies.slotThird")
          : t("allies.slotN", { n: place });

  return (
    <View role="listitem" style={styles.place}>
      <Text variant="small" style={styles.placeLabel}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  card: {
    ...theme.surfaces.card,
    flexGrow: 1,
    padding: theme.space.s4,
    gap: theme.space.s1,
  },
  quote: {
    color: theme.colors.body,
  },
  // 1.6 wide to 1 high, as in the mock; a card with more in it grows past that.
  place: {
    flexGrow: 1,
    aspectRatio: 1.6,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.space.s2,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: theme.colors.faint,
    borderRadius: theme.radius.lg,
  },
  placeLabel: {
    textAlign: "center",
  },
}));
