import { fireEvent, screen } from "@testing-library/react-native";

export const dragHandle = (name: string) =>
  screen.getByRole("button", { name: `Mover: ${name}` });

/** The names of the rows, in order. */
export const rowNames = () =>
  screen
    .queryAllByRole("button", { name: /^Mover: / })
    .map((handle) =>
      String(handle.props.accessibilityLabel).replace("Mover: ", ""),
    );

/** As TalkBack does: Jest has no layout to drag over. */
export const moveRow = (name: string, actionName: "up" | "down") =>
  fireEvent(dragHandle(name), "accessibilityAction", {
    nativeEvent: { actionName },
  });
