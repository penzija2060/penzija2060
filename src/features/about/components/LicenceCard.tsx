import { useTranslation } from "react-i18next";

import { StyleSheet } from "react-native-unistyles";

import SiteLink from "@/components/ui/SiteLink";
import Text from "@/components/ui/Text";

import InfoCard from "./InfoCard";

// "Licence and data": what is under CC BY 4.0 and what is not, and the repository once it is
// public (`REPOSITORY_URL`): until then there is no link.
export default function LicenceCard({ repositoryUrl }: { repositoryUrl: string | null }) {
  const { t } = useTranslation();

  return (
    <InfoCard title={t("about.licenceTitle")} size="small">
      <Text style={styles.text}>{t("about.licenceText")}</Text>
      {repositoryUrl ? <SiteLink url={repositoryUrl} label={t("about.repository")} /> : null}
    </InfoCard>
  );
}

const styles = StyleSheet.create((theme) => ({
  text: {
    color: theme.colors.body,
  },
}));
