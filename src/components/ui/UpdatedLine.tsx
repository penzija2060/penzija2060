import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";

import { useFormat } from "@/i18n/format";
import { latestUpdated } from "@/lib/updated";

import Text from "./Text";

// React Native's `Role` type lacks "paragraph"; React Native Web renders it as a real <p>, which
// Readability keeps (it removes a short <div> of under 25 characters, so a <div> would be lost).
const PARAGRAPH = "paragraph" as ComponentProps<typeof Text>["role"];

// "Updated 10 December 2026.": (the full stop keeps a short <p> in Readability's result) the latest of the content modules a page renders.
export default function UpdatedLine({
  dates,
  style,
}: {
  dates: string[];
  style?: ComponentProps<typeof Text>["style"];
}) {
  const { t } = useTranslation();
  const { date } = useFormat();
  return (
    <Text variant="caption" role={PARAGRAPH} style={style}>
      {t("common.updated", { date: date(latestUpdated(...dates)) })}
    </Text>
  );
}
