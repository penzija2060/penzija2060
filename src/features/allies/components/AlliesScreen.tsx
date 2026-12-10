import { useEffect, useRef, useState, type ComponentRef } from "react";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import Page from "@/components/layout/Page";
import UpdatedLine from "@/components/ui/UpdatedLine";
import { UPDATED as AGREEMENT_UPDATED } from "../data/agreement";
import Heading from "@/components/ui/Heading";
import Text from "@/components/ui/Text";
import { useHydrated } from "@/hooks/useHydrated";
import { useReducedMotion } from "@/hooks/useReducedMotion";

import type { AlliesData, EndorsementKind } from "../types";
import Agreement from "./Agreement";
import ExpertList from "./ExpertList";
import OrgWall from "./OrgWall";
import SignForm from "./SignForm";

// What opening the form remembers: the kind the signer chose, and which press asked for it (a
// second press while it is open scrolls to it again but keeps what was typed).
type Opening = { kind: EndorsementKind; press: number };

// /sojuznici: the title, the agreement with its two buttons, the organisation wall, the people who
// signed by name. The form opens inline under the agreement, on a press: it is not in the server
// HTML and takes no room until then, and a page that moves because its visitor pressed a button
// has not shifted by surprise. Everything else is in the server HTML (the loader's data).
export default function AlliesScreen({ data }: { data: AlliesData }) {
  const { t } = useTranslation();
  const hydrated = useHydrated();
  const reducedMotion = useReducedMotion();
  const formRef = useRef<ComponentRef<typeof View>>(null);
  const [opening, setOpening] = useState<Opening | null>(null);

  const open = (kind: EndorsementKind) =>
    setOpening((current) => ({ kind, press: (current?.press ?? 0) + 1 }));

  // Bring the form into view when a button opens it: a true side effect on the page.
  const press = opening?.press;
  useEffect(() => {
    if (press === undefined || Platform.OS !== "web") return;
    const node = formRef.current as unknown as HTMLElement | null;
    node?.scrollIntoView?.({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  }, [press, reducedMotion]);

  return (
    <Page>
      <View style={styles.head}>
        <Heading level="h1">{t("allies.title")}</Heading>
        <Text style={styles.lead}>{t("allies.intro")}</Text>
        {data.isSample ? <Text variant="small">{t("home.sampleData")}</Text> : null}
      </View>
      <View style={styles.sign}>
        <Agreement onSign={open} enabled={hydrated} />
        {opening ? (
          <View ref={formRef}>
            <SignForm
              kind={opening.kind}
              onKindChange={(kind) => setOpening((current) => current && { ...current, kind })}
              unavailable={data.isSample}
            />
          </View>
        ) : null}
      </View>
      <OrgWall organisations={data.organisations} />
      <ExpertList experts={data.experts} onSign={() => open("person")} enabled={hydrated} />
      <UpdatedLine dates={[AGREEMENT_UPDATED]} />
    </Page>
  );
}

const styles = StyleSheet.create((theme) => ({
  head: {
    maxWidth: 760,
    gap: theme.space.s3,
  },
  lead: {
    ...theme.typography.lead,
    color: theme.colors.body,
  },
  // The form belongs to the agreement above it, so it sits closer than a section does.
  sign: {
    gap: theme.space.s5,
  },
}));
