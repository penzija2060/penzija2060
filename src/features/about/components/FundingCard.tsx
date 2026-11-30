import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

import BrandNumber from "@/components/ui/BrandNumber";
import Text from "@/components/ui/Text";
import { splitCount } from "@/features/home/utils/counts";

import InfoCard from "./InfoCard";

// "How we are funded": the amount, large, then the promise to publish any donation before spending
// it. The amount is 0 denars and the page says so plainly; there is nothing to take as a rate.
export default function FundingCard() {
  const { t } = useTranslation();
  // "0 денари": the figure in the brand number's face, its unit beside it in the text face (the
  // brand face only ever sets digits).
  const { figure, rest } = splitCount(t("about.fundingAmount"));

  return (
    <InfoCard title={t("about.fundingTitle")} anchor="finansii">
      <View style={styles.amount}>
        <BrandNumber size={{ xs: 48, md: 64 }} color="ink">
          {figure}
        </BrandNumber>
        {rest ? <Text style={styles.unit}>{rest}</Text> : null}
      </View>
      <Text style={styles.text}>{t("about.fundingText")}</Text>
    </InfoCard>
  );
}

const styles = StyleSheet.create((theme) => ({
  amount: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: theme.space.s2,
  },
  unit: {
    ...theme.typography.h3,
    fontWeight: "800",
  },
  text: {
    color: theme.colors.body,
  },
}));
