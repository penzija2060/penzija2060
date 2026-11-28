import { Link, type Href } from "expo-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Grid from "@/components/layout/Grid";
import SectionHead from "@/components/layout/SectionHead";
import Text from "@/components/ui/Text";
import { nextNumber } from "@/features/supporters/utils/counts";
import { NBSP, useFormat } from "@/i18n/format";
import { useLanguage } from "@/i18n/provider";
import { localizedHref } from "@/i18n/route";

import { JOIN_ID, ORGANISATION_SLOTS } from "../data/home";
import type { HomeCounts } from "../types";
import { splitCount, supporterLabel } from "../utils/counts";

// An in-page link: a plain anchor to the join form in the hero, which works before the page's
// script has loaded. React Native Web renders `href` as an anchor.
const ANCHOR: object = { href: `#${JOIN_ID}` };

// The three tiles under "who stands behind this": supporters with a number, organisations (ten
// open places until the first has signed), MPs on record (out of the 120 seats). Each ends in the
// one thing a visitor can do about it.
export default function AlliesTiles({ counts }: { counts: HomeCounts }) {
  const { t } = useTranslation();
  const language = useLanguage();
  const { number } = useFormat();
  const supporters = supporterLabel(counts.supporters, language);
  const organisations =
    counts.organisations >= 1
      ? {
          value: t("home.organisations", { count: counts.organisations }),
          label: t("home.alliesOrganisationsText"),
        }
      : {
          value: t("home.organisationsSlots", { count: ORGANISATION_SLOTS }),
          label: t("home.alliesSlotsText"),
        };

  return (
    <View>
      <SectionHead title={t("home.alliesTitle")} lead={t("home.alliesIntro")} />
      <Grid columns={{ xs: 1, lg: 3 }}>
        <Tile
          value={supporters.value}
          label={t("home.alliesSupportersLabel")}
          cta={
            <Pressable role="link" {...ANCHOR} style={styles.cta}>
              <Text style={styles.ctaLabel}>
                {t("home.alliesBecome", { number: number(nextNumber(counts.lastNumber)) })}
              </Text>
            </Pressable>
          }
        />
        <Tile
          value={organisations.value}
          label={organisations.label}
          cta={<TileLink href="/sojuznici" label={t("home.alliesReadAgreement")} />}
        />
        <Tile
          value={t("home.mpsValue", { count: counts.mpsFor })}
          label={t("home.alliesMpsLabel")}
          cta={<TileLink href="/pratenici" label={t("home.alliesTable")} />}
        />
      </Grid>
    </View>
  );
}

function Tile({ value, label, cta }: { value: string; label: string; cta: ReactNode }) {
  const { figure, rest } = splitCount(value);

  return (
    <View style={styles.tile}>
      <Text style={styles.figure}>
        {figure}
        {rest ? <Text style={styles.unit}>{`${NBSP}${rest}`}</Text> : null}
      </Text>
      <Text variant="caption">{label}</Text>
      {cta}
    </View>
  );
}

function TileLink({ href, label }: { href: string; label: string }) {
  const language = useLanguage();

  return (
    <Link href={localizedHref(href, language) as Href} asChild>
      <Pressable role="link" style={styles.cta}>
        <Text style={styles.ctaLabel}>{label}</Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create((theme) => ({
  tile: {
    ...theme.surfaces.card,
    flexGrow: 1,
    padding: theme.layout.pad,
    gap: 6,
  },
  figure: {
    ...theme.typography.stat,
    fontWeight: "800",
    letterSpacing: -0.02 * 40,
    color: theme.colors.ink,
  },
  unit: {
    fontSize: theme.typography.body.fontSize,
    fontWeight: "600",
    color: theme.colors.muted,
  },
  cta: {
    marginTop: "auto",
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
    _web: { cursor: "pointer" },
  },
  ctaLabel: {
    ...theme.typography.caption,
    fontWeight: "700",
    color: theme.colors.primary,
  },
}));
