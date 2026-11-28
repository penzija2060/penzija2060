import { render, screen } from "@testing-library/react-native";
import { usePathname } from "expo-router";
import { Text } from "react-native";

import "@/bootstrap";
import i18n from "@/i18n";
import { useFormat } from "@/i18n/format";
import LanguageProvider, { useLanguage } from "@/i18n/provider";
import { useTranslation } from "react-i18next";

jest.mock("expo-router", () => ({ usePathname: jest.fn() }));

const mockPathname = jest.mocked(usePathname);

function Probe() {
  const { t } = useTranslation();
  const language = useLanguage();
  const format = useFormat();
  return (
    <Text testID="probe">
      {[language, t("nav.calculator"), format.denars(1247), format.years(21)].join("|")}
    </Text>
  );
}

async function probeAt(pathname: string) {
  mockPathname.mockReturnValue(pathname);
  await render(
    <LanguageProvider>
      <Probe />
    </LanguageProvider>,
  );
  return screen.getByTestId("probe").props.children;
}

describe("LanguageProvider", () => {
  it("renders Macedonian at the root", async () => {
    expect(await probeAt("/presmetaj")).toBe("mk|Пресметај|1.247 ден.|21 година");
  });

  it("renders English under /en", async () => {
    expect(await probeAt("/en/presmetaj")).toBe("en|Calculator|1,247 MKD|21 years");
  });

  it("never switches the shared instance", async () => {
    await probeAt("/en/presmetaj");
    expect(i18n.language).toBe("mk");
  });
});
