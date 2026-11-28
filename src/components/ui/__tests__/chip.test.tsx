import { render, screen } from "@testing-library/react-native";

import Chip from "../Chip";

test("a chip always renders its label text", async () => {
  await render(<Chip label="Направено" tone="bad" />);
  expect(screen.getByText("Направено")).toBeTruthy();
});
