import { fireEvent, render, screen } from "@testing-library/react-native";

import { Button } from "@/components/button";
import { StatusPill } from "@/components/status-pill";
import { TestProviders } from "@/test-support/test-providers";

const options = { wrapper: TestProviders };

describe("Button", () => {
  it("fires when pressed", async () => {
    const onPress = jest.fn();
    await render(<Button label="Publish" onPress={onPress} />, options);
    await fireEvent.press(screen.getByRole("button", { name: "Publish" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("does not fire while loading, and says it is busy", async () => {
    const onPress = jest.fn();
    await render(<Button label="Publish" loading onPress={onPress} />, options);
    const button = screen.getByRole("button", { name: "Publish" });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeBusy();
    expect(button).toBeDisabled();
  });
});

describe("StatusPill", () => {
  it.each(["neutral", "success", "outline"] as const)(
    "always writes the status (%s)",
    async (tone) => {
      await render(<StatusPill tone={tone} label="Draft" />, options);
      expect(screen.getByText("Draft")).toBeOnTheScreen();
    },
  );
});
