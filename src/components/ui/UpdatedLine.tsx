import { useTranslation } from "react-i18next";

import { useFormat } from "@/i18n/format";
import { latestUpdated } from "@/lib/updated";

import Text from "./Text";

// "Updated 10 December 2026": the latest of the content modules a page renders.
export default function UpdatedLine({ dates }: { dates: string[] }) {
  const { t } = useTranslation();
  const { date } = useFormat();
  return (
    <Text variant="caption" role="note">
      {t("common.updated", { date: date(latestUpdated(...dates)) })}
    </Text>
  );
}
