import { fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Text } from "react-native";

import { move } from "@/components/move";
import { OrderList } from "@/components/order-list";
import { TestProviders } from "@/test-support/test-providers";
import { dragHandle, moveRow } from "@/test-support/drag-handle";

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
  async function renderList(disabled = false) {
    const onChange = jest.fn();
    await render(
      <OrderList
        items={["Uno", "Dos", "Tres"]}
        keyOf={(item) => item}
        nameOf={(item) => item}
        renderItem={(item) => <Text>{item}</Text>}
        onChange={onChange}
        disabled={disabled}
      />,
      { wrapper: TestProviders },
    );
    return onChange;
  }

  const actionsOf = (name: string) =>
    dragHandle(name).props.accessibilityActions.map(
      (action: { name: string }) => action.name,
    );

  it("offers TalkBack only the moves that exist", async () => {
    await renderList();
    expect(actionsOf("Uno")).toEqual(["down"]);
    expect(actionsOf("Dos")).toEqual(["up", "down"]);
    expect(actionsOf("Tres")).toEqual(["up"]);
  });

  it("gives the new order and announces the position", async () => {
    const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
    const onChange = await renderList();
    await moveRow("Uno", "down");
    expect(onChange).toHaveBeenCalledWith(["Dos", "Uno", "Tres"]);
    expect(announce).toHaveBeenCalledWith("Uno, posición 2 de 3");
  });

  it("gives the new order once a row is dropped somewhere else", async () => {
    const onChange = await renderList();
    const drop = (fromIndex: number, toIndex: number) =>
      fireEvent(screen.getByTestId("sortable-rows"), "dragEnd", {
        fromIndex,
        toIndex,
      });
    await drop(1, 1);
    expect(onChange).not.toHaveBeenCalled();
    await drop(2, 0);
    expect(onChange).toHaveBeenCalledWith(["Tres", "Uno", "Dos"]);
  });

  it("moves nothing while disabled", async () => {
    const onChange = await renderList(true);
    await moveRow("Uno", "down");
    expect(dragHandle("Uno")).toBeDisabled();
    expect(onChange).not.toHaveBeenCalled();
  });
});
