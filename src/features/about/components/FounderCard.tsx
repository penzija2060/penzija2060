import { Link, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native-unistyles";

import Button from "@/components/ui/Button";
import Text from "@/components/ui/Text";
import { mailto } from "@/lib/contact";

import InfoCard from "./InfoCard";

// The founding group: the one slate card of the page, as the founding-group band is on the home
// page. Its white button writes to the contact address. With no address configured there is
// nothing to write to, and the card says "Contact" and no more: never a placeholder.
export default function FounderCard({ contactEmail }: { contactEmail: string | null }) {
  const { t } = useTranslation();

  return (
    <InfoCard title={t("about.founderTitle")} anchor="osnovachka" dark>
      <Text style={styles.text}>{t("about.founderText")}</Text>
      {contactEmail ? (
        <Link href={mailto(contactEmail, t("about.founderSubject")) as Href} asChild>
          <Button variant="onDark" label={t("about.founderCta")} />
        </Link>
      ) : (
        <Text style={styles.text}>{t("about.contact")}</Text>
      )}
    </InfoCard>
  );
}

const styles = StyleSheet.create((theme) => ({
  text: {
    color: theme.colors.onPrimaryMuted,
  },
}));
