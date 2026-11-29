import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import Reserve from "../Reserve";

test("lays out every candidate, hidden from assistive technology, beside the text on show", async () => {
  await render(
    <Reserve
      candidates={[<Text key="a">Една линија</Text>, <Text key="b">Многу подолга линија</Text>]}
    >
      <Text>Прикажано</Text>
    </Reserve>,
  );

  // The reader meets the text on show once and nothing else.
  expect(screen.getByText("Прикажано")).toBeTruthy();
  expect(screen.queryByText("Една линија")).toBeNull();
  expect(screen.queryByText("Многу подолга линија")).toBeNull();

  // The candidates are there, so the place is as tall as the tallest of them.
  expect(screen.getByText("Една линија", { includeHiddenElements: true })).toBeTruthy();
  expect(screen.getByText("Многу подолга линија", { includeHiddenElements: true })).toBeTruthy();
});
