import { act, renderHook } from "@testing-library/react-native";

import { useConcealed } from "../useConcealed";

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

const frames = (count: number) => act(async () => void jest.advanceTimersByTime(count * 20));

describe("useConcealed", () => {
  it("is false when the numbers are the server's, and stays false", async () => {
    const { result } = await renderHook(() => useConcealed(false));
    expect(result.current).toBe(false);
    await frames(5);
    expect(result.current).toBe(false);
  });

  it("is true from the render that shows other numbers until a couple of frames have passed", async () => {
    const { result, rerender } = await renderHook(
      ({ swapping }: { swapping: boolean }) => useConcealed(swapping),
      { initialProps: { swapping: false } },
    );
    expect(result.current).toBe(false);

    await rerender({ swapping: true });
    // The very render that puts the new numbers on screen is already hidden.
    expect(result.current).toBe(true);

    await frames(5);
    expect(result.current).toBe(false);
  });

  it("does not hide again once it has revealed", async () => {
    const { result, rerender } = await renderHook(
      ({ swapping }: { swapping: boolean }) => useConcealed(swapping),
      { initialProps: { swapping: true } },
    );
    await frames(6);
    expect(result.current).toBe(false);

    await rerender({ swapping: true });
    expect(result.current).toBe(false);
  });

  it("never hides where there are no animation frames to wait for", async () => {
    const original = globalThis.requestAnimationFrame;
    Object.defineProperty(globalThis, "requestAnimationFrame", {
      value: undefined,
      configurable: true,
      writable: true,
    });
    try {
      const { result } = await renderHook(() => useConcealed(true));
      expect(result.current).toBe(false);
    } finally {
      Object.defineProperty(globalThis, "requestAnimationFrame", {
        value: original,
        configurable: true,
        writable: true,
      });
    }
  });
});
