import { act, fireEvent, render, screen } from "@testing-library/react-native";
import * as WebBrowser from "expo-web-browser";

import { SettingsScreen } from "@/features/settings/settings-screen";
import { websiteUrl } from "@/lib/website-url";
import { TestProviders } from "@/test-support/test-providers";

const mockSignOut = jest.fn<Promise<void>, []>();

jest.mock("@/features/session/session-provider", () => ({
  useSession: () => ({ signOut: mockSignOut }),
}));
jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn() }));
jest.mock("expo-constants", () => ({
  __esModule: true,
  default: { expoConfig: { version: "9.9.9" } },
}));
jest.mock("expo-secure-store", () => ({
  getItem: () => null,
  setItem: jest.fn(),
}));

const show = () => render(<SettingsScreen />, { wrapper: TestProviders });
const button = (name: string) => screen.getByRole("button", { name });

beforeEach(() => mockSignOut.mockReset().mockResolvedValue(undefined));

it("changes the language of the texts at once", async () => {
  await show();
  expect(screen.getByText("Ajustes")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("radio", { name: "English" }));
  expect(screen.getByText("Settings")).toBeOnTheScreen();
  expect(screen.getByRole("radio", { name: "English" })).toBeChecked();
  expect(
    screen.getByText("It does not change the content of the website."),
  ).toBeOnTheScreen();
});

it("opens the website at the origin of the API and shows the version", async () => {
  await show();
  await fireEvent.press(button("Ver el sitio web"));
  expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith("https://api.test");
  expect(screen.getByText("Versión 9.9.9")).toBeOnTheScreen();
  expect(websiteUrl("http://10.0.2.2:4000/api/admin/v1")).toBe(
    "http://10.0.2.2:4000",
  );
});

it("asks before signing out and shows progress", async () => {
  let finish = () => {};
  mockSignOut.mockReturnValue(
    new Promise<void>((resolve) => {
      finish = resolve;
    }),
  );
  await show();
  await fireEvent.press(button("Cerrar sesión"));
  expect(screen.getByText(/formularios sin guardar/)).toBeOnTheScreen();
  expect(mockSignOut).not.toHaveBeenCalled();
  await fireEvent.press(button("Sí, cerrar sesión"));
  await fireEvent.press(button("Sí, cerrar sesión"));
  expect(mockSignOut).toHaveBeenCalledTimes(1);
  expect(button("Sí, cerrar sesión")).toBeBusy();
  await act(async () => finish());
});
