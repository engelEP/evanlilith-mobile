import { fireEvent, render, screen } from "@testing-library/react-native";

import { LocalizedField } from "@/components/localized-field";
import { TestProviders } from "@/test-support/test-providers";

it("shows both inputs, each with its own error, and changes one", async () => {
  const onChange = jest.fn();
  await render(
    <LocalizedField
      label="Nombre"
      value={{ es: "Luna", en: "" }}
      onChange={onChange}
      errors={{ es: "Error uno", en: "Error dos" }}
    />,
    { wrapper: TestProviders },
  );

  expect(screen.getByText("Español")).toBeOnTheScreen();
  expect(screen.getByText("English")).toBeOnTheScreen();
  expect(screen.getByText("Error uno")).toBeOnTheScreen();
  expect(screen.getByText("Error dos")).toBeOnTheScreen();
  expect(screen.getByLabelText("Nombre, Español")).toHaveDisplayValue("Luna");

  await fireEvent.changeText(screen.getByLabelText("Nombre, English"), "Moon");
  expect(onChange).toHaveBeenCalledWith({ es: "Luna", en: "Moon" });
});
