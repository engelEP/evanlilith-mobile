import { fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Text } from "react-native";

import { move } from "@/components/move";
import { OrderList } from "@/components/order-list";
import { TestProviders } from "@/test-support/test-providers";

describe("move", () => {
  it("moves an item without changing the original", () => {
    const items = ["a", "b", "c"];
    expect(move(items, 0, 2)).toEqual(["b", "c", "a"]);
    expect(move(items, 2, 1)).toEqual(["a", "c", "b"]);
    expect(items).toEqual(["a", "b", "c"]);
  });

  it("changes nothing out of range", () => {
    expect(move(["a", "b"], 0, -1)).toEqual(["a", "b"]);
    expect(move(["a", "b"], 1, 2)).toEqual(["a", "b"]);
    expect(move(["a", "b"], 5, 0)).toEqual(["a", "b"]);
  });
});

describe("OrderList", () => {
  const button = (name: string) => screen.getByRole("button", { name });

  async function renderList() {
    const onChange = jest.fn();
    await render(
      <OrderList
        items={["Uno", "Dos", "Tres"]}
        keyOf={(item) => item}
        nameOf={(item) => item}
        renderItem={(item) => <Text>{item}</Text>}
        onChange={onChange}
      />,
      { wrapper: TestProviders },
    );
    return onChange;
  }

  it("disables the ends", async () => {
    await renderList();
    expect(button("Subir Uno")).toBeDisabled();
    expect(button("Bajar Uno")).toBeEnabled();
    expect(button("Subir Tres")).toBeEnabled();
    expect(button("Bajar Tres")).toBeDisabled();
  });

  it("gives the new order and announces the position", async () => {
    const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
    const onChange = await renderList();
    await fireEvent.press(button("Bajar Uno"));
    expect(onChange).toHaveBeenCalledWith(["Dos", "Uno", "Tres"]);
    expect(announce).toHaveBeenCalledWith("Uno, posición 2 de 3");
  });
});
