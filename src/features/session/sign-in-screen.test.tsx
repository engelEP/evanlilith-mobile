import { act, fireEvent, render, screen } from "@testing-library/react-native";

import { ApiError, type AppErrorCode } from "@/api/errors";
import type { EndedReason } from "@/api/client";
import { SignInScreen } from "@/features/session/sign-in-screen";
import { errors } from "@/i18n/messages/errors";
import { TestProviders } from "@/test-support/test-providers";

const mockSignIn = jest.fn<Promise<void>, [string, string]>();
let mockEndedReason: EndedReason | undefined;

jest.mock("@/features/session/session-provider", () => ({
  useSession: () => ({ signIn: mockSignIn, endedReason: mockEndedReason }),
}));

beforeEach(() => {
  mockEndedReason = undefined;
  mockSignIn.mockReset().mockResolvedValue(undefined);
});

const show = () => render(<SignInScreen />, { wrapper: TestProviders });
const email = () => screen.getByLabelText("Correo");
const password = () => screen.getByLabelText("Contraseña");
const button = () => screen.getByRole("button", { name: "Entrar" });

async function fill(address = "ana@test.dev", secret = "secret") {
  await fireEvent.changeText(email(), address);
  await fireEvent.changeText(password(), secret);
}

const press = () => fireEvent.press(button());

it("sends the email normalised and the password as typed, then forgets it", async () => {
  await show();
  await fill("  Ana@Test.DEV ", "  Pass Word ");
  await press();
  expect(mockSignIn).toHaveBeenCalledWith("ana@test.dev", "  Pass Word ");
  expect(password().props.value).toBe("");
});

it("asks for both before calling", async () => {
  await show();
  await press();
  expect(screen.getAllByText("Falta este dato. Complétalo.")).toHaveLength(2);
  expect(mockSignIn).not.toHaveBeenCalled();
});

it.each<AppErrorCode>([
  "INVALID_CREDENTIALS",
  "FORBIDDEN",
  "RATE_LIMITED",
  "NETWORK",
  "CMS_DISABLED",
  "UNEXPECTED",
])("explains %s and keeps what was typed", async (code) => {
  mockSignIn.mockRejectedValue(new ApiError(code));
  await show();
  await fill();
  await press();
  expect(screen.getByText(errors.es.codes[code])).toBeOnTheScreen();
  expect(password().props.value).toBe("secret");
  expect(button()).toBeEnabled();
});

it("does not send twice", async () => {
  let finish = () => {};
  mockSignIn.mockReturnValue(
    new Promise<void>((resolve) => {
      finish = resolve;
    }),
  );
  await show();
  await fill();
  await press();
  await press();
  await fireEvent(password(), "submitEditing");
  expect(mockSignIn).toHaveBeenCalledTimes(1);
  expect(button()).toBeBusy();
  await act(async () => finish());
});

it("shows and hides the password", async () => {
  await show();
  expect(password().props.secureTextEntry).toBe(true);
  await fireEvent.press(
    screen.getByRole("button", { name: "Mostrar contraseña" }),
  );
  expect(password().props.secureTextEntry).toBe(false);
  expect(
    screen.getByRole("button", { name: "Ocultar contraseña" }),
  ).toBeOnTheScreen();
});

it("says that the session ended and that the work is kept", async () => {
  mockEndedReason = "expired";
  await show();
  expect(screen.getByText("Tu sesión terminó")).toBeOnTheScreen();
  expect(screen.getByText(/sigue guardado/)).toBeOnTheScreen();
});

it("says why the account was signed out", async () => {
  mockEndedReason = "forbidden";
  await show();
  expect(screen.getByText(/no puede editar el sitio/)).toBeOnTheScreen();
});
