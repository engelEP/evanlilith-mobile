import { fireEvent, render, screen } from "@testing-library/react-native";

import { ConfirmSheet } from "@/components/confirm-sheet";
import { TestProviders } from "@/test-support/test-providers";

async function renderSheet(props: { visible?: boolean; loading?: boolean }) {
  const onConfirm = jest.fn();
  const onCancel = jest.fn();
  await render(
    <ConfirmSheet
      visible
      title="Archivar"
      text="Se ocultará."
      confirmLabel="Sí, archivar"
      destructive
      onConfirm={onConfirm}
      onCancel={onCancel}
      {...props}
    />,
    { wrapper: TestProviders },
  );
  return { onConfirm, onCancel };
}

const button = (name: string) => screen.getByRole("button", { name });

it("confirms or cancels", async () => {
  const { onConfirm, onCancel } = await renderSheet({});
  expect(screen.getByText("Se ocultará.")).toBeOnTheScreen();
  await fireEvent.press(button("Sí, archivar"));
  await fireEvent.press(button("Cancelar"));
  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(onCancel).toHaveBeenCalledTimes(1);
});

it("cannot be left while it runs", async () => {
  const { onConfirm, onCancel } = await renderSheet({ loading: true });
  await fireEvent.press(button("Sí, archivar"));
  await fireEvent.press(button("Cancelar"));
  await fireEvent.press(button("Cerrar"));
  expect(onConfirm).not.toHaveBeenCalled();
  expect(onCancel).not.toHaveBeenCalled();
});

it("shows nothing when not visible", async () => {
  await renderSheet({ visible: false });
  expect(screen.queryByText("Se ocultará.")).not.toBeOnTheScreen();
});
