import { useTranslation } from "react-i18next";
import { View } from "react-native";

import SectionHead from "@/components/layout/SectionHead";
import DemandCards from "@/features/roadmap/components/DemandCards";
import type { RoadmapItem } from "@/features/roadmap/types";

type Props = { demands: RoadmapItem[] };

// The home page's section for the demands: its heading over the two cards `/patot` shows too.
export default function DemandLists({ demands }: Props) {
  const { t } = useTranslation();

  return (
    <View>
      <SectionHead title={t("home.demandsTitle")} lead={t("home.demandsIntro")} />
      <DemandCards demands={demands} />
    </View>
  );
}
