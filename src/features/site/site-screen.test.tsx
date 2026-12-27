import { QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
import { TextInput } from "react-native";

import { request } from "@/api/client";
import { ApiError } from "@/api/errors";
import { createQueryClient } from "@/api/query-client";
import { queryKeys } from "@/api/query-keys";
import { MessageProvider } from "@/components/message-provider";
import { SiteScreen } from "@/features/site/site-screen";
import { testSettings } from "@/features/site/test-settings";
import { DRAFT_DELAY_MS } from "@/hooks/use-form-draft";
import { draftKeys, readDraft, saveDraft } from "@/lib/drafts";
import { siteSchema, toFormValues } from "@/features/site/site-form";
import { files } from "@/test-support/fake-file-system";
import { TestProviders } from "@/test-support/test-providers";

jest.mock("expo-file-system", () =>
  jest.requireActual("@/test-support/fake-file-system"),
);
jest.mock("@/api/client", () => ({ request: jest.fn() }));

const mockRequest = jest.mocked(request);
const patches = () =>
  mockRequest.mock.calls.filter(([, options]) => options.method === "PATCH");

let client = createQueryClient();

beforeEach(() => {
  files.clear();
  client = createQueryClient();
  client.setQueryData(queryKeys.settings, testSettings);
  mockRequest.mockReset().mockResolvedValue(testSettings);
});
afterEach(() => client.clear());

const show = () =>
  render(<SiteScreen />, {
    wrapper: ({ children }) => (
      <TestProviders>
        <QueryClientProvider client={client}>
          <MessageProvider>{children}</MessageProvider>
        </QueryClientProvider>
      </TestProviders>
    ),
  });

const field = (label: string) => screen.getByLabelText(label);
const save = () => screen.getByRole("button", { name: "Guardar" });

it("saves only the difference, once, and shows the saved values", async () => {
  await show();
  expect(save()).toBeDisabled();
  await fireEvent.changeText(field("TikTok"), "@test");
  expect(
    screen.getByText(/En el sitio: https:\/\/www.tiktok.com\/@test/),
  ).toBeOnTheScreen();

  const saved = {
    ...testSettings,
    contact: {
      ...testSettings.contact,
      tiktokUrl: "https://www.tiktok.com/@test",
    },
  };
  mockRequest.mockResolvedValue(saved);
  await fireEvent.press(save());

  await waitFor(() =>
    expect(
      screen.getByText("Se guardaron los textos y el contacto"),
    ).toBeOnTheScreen(),
  );
  expect(patches()).toHaveLength(1);
  expect(patches()[0]?.[1].body).toEqual({
    contact: { tiktokUrl: "https://www.tiktok.com/@test" },
  });
  expect(field("TikTok").props.value).toBe("https://www.tiktok.com/@test");
  expect(save()).toBeDisabled();
  expect(readDraft(draftKeys.site, siteSchema)).toBeNull();
});

it("shows what is missing without calling the API", async () => {
  await show();
  await fireEvent.changeText(field("Título de portada, English"), "");
  await fireEvent.press(save());
  expect(screen.getByText("Falta este dato. Complétalo.")).toBeOnTheScreen();
  expect(patches()).toHaveLength(0);
  await fireEvent.changeText(field("Título de portada, English"), "Other");
  expect(screen.queryByText("Falta este dato. Complétalo.")).toBeNull();
});

it("focuses the first wrong field", async () => {
  const focus = jest.fn();
  await show();
  jest.spyOn(TextInput.prototype, "focus").mockImplementation(function (
    this: TextInput,
  ) {
    focus(Reflect.get(this, "props"));
  });
  await fireEvent.changeText(field("Instagram"), "no es");
  await fireEvent.changeText(field("Texto de portada, English"), "");
  await fireEvent.press(save());
  expect(focus).toHaveBeenCalledTimes(1);
  expect(focus).toHaveBeenCalledWith(
    expect.objectContaining({
      accessibilityLabel: "Texto de portada, English",
    }),
  );
});

it("keeps what was typed and its draft after a failed save", async () => {
  jest.useFakeTimers();
  await show();
  await fireEvent.changeText(field("Correo de contacto"), "new@test.dev");
  await act(async () => jest.advanceTimersByTime(DRAFT_DELAY_MS));
  mockRequest.mockRejectedValue(
    new ApiError("VALIDATION_FAILED", {
      fields: { "contact.email": "INVALID" },
    }),
  );
  await fireEvent.press(save());
  await act(async () => jest.advanceTimersByTime(DRAFT_DELAY_MS));

  await waitFor(() =>
    expect(screen.getByText("No es válido. Revísalo.")).toBeOnTheScreen(),
  );
  expect(screen.getByText("No se guardó")).toBeOnTheScreen();
  expect(field("Correo de contacto").props.value).toBe("new@test.dev");
  expect(readDraft(draftKeys.site, siteSchema)?.contact.email).toBe(
    "new@test.dev",
  );
  expect(save()).toBeEnabled();
  jest.useRealTimers();
});

it("restores a draft, says so and can discard it", async () => {
  const values = toFormValues(testSettings);
  values.contact.email = "draft@test.dev";
  saveDraft(draftKeys.site, values);
  await show();
  expect(field("Correo de contacto").props.value).toBe("draft@test.dev");
  await fireEvent.press(screen.getByRole("button", { name: "Descartar" }));
  expect(field("Correo de contacto").props.value).toBe("hola@test.dev");
  expect(screen.queryByText("Recuperamos cambios sin guardar")).toBeNull();
  expect(readDraft(draftKeys.site, siteSchema)).toBeNull();
});

it("never overwrites what was typed with newer data", async () => {
  await show();
  await fireEvent.changeText(field("Correo de contacto"), "new@test.dev");
  await act(async () => {
    client.setQueryData(queryKeys.settings, {
      ...testSettings,
      contact: {
        ...testSettings.contact,
        email: "other@test.dev",
        whatsappNumber: "50511111111",
      },
    });
  });
  await waitFor(() =>
    expect(field("WhatsApp").props.value).toBe("50511111111"),
  );
  expect(field("Correo de contacto").props.value).toBe("new@test.dev");
  await fireEvent.press(save());
  expect(patches()[0]?.[1].body).toEqual({
    contact: { email: "new@test.dev" },
  });
});

it("offers to retry when nothing could be loaded", async () => {
  client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false } });
  mockRequest.mockRejectedValue(new ApiError("NETWORK"));
  await show();
  await waitFor(() =>
    expect(screen.getByText("No se pudo cargar")).toBeOnTheScreen(),
  );
  mockRequest.mockResolvedValue(testSettings);
  await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
  await waitFor(() => expect(field("WhatsApp")).toBeOnTheScreen());
});
