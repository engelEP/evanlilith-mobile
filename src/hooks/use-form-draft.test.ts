import { act, renderHook } from "@testing-library/react-native";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { DRAFT_DELAY_MS, useFormDraft } from "@/hooks/use-form-draft";
import { readDraft, saveDraft } from "@/lib/drafts";
import { files } from "@/test-support/fake-file-system";

jest.mock("expo-file-system", () =>
  jest.requireActual("@/test-support/fake-file-system"),
);

const schema = z.object({ name: z.string() });
const stored = () => readDraft("k", schema);

const render = () =>
  renderHook(() => {
    const form = useForm({ defaultValues: { name: "" } });
    const dirty = form.formState.isDirty;
    const draft = useFormDraft({ key: "k", schema, form });
    return { form, draft, dirty };
  });

const wait = (ms = DRAFT_DELAY_MS) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });

beforeEach(() => {
  jest.useFakeTimers();
  files.clear();
});
afterEach(() => jest.useRealTimers());

test("restores a stored draft as unsaved changes", async () => {
  saveDraft("k", { name: "typed" });
  const { result } = await render();
  expect(result.current.draft.restored).toBe(true);
  expect(result.current.form.getValues("name")).toBe("typed");
  expect(result.current.dirty).toBe(true);
});

test("saves a moment after typing", async () => {
  const { result } = await render();
  await act(async () => result.current.form.setValue("name", "a"));
  expect(stored()).toBeNull();
  await wait();
  expect(stored()).toEqual({ name: "a" });
});

test("saves at once when unmounted", async () => {
  const { result, unmount } = await render();
  await act(async () => result.current.form.setValue("name", "a"));
  await unmount();
  expect(stored()).toEqual({ name: "a" });
});

test("is not written again after clear", async () => {
  const { result, unmount } = await render();
  await act(async () => result.current.form.setValue("name", "a"));
  await act(async () => result.current.draft.clear());
  await wait();
  expect(stored()).toBeNull();
  await act(async () => result.current.form.reset({ name: "a" }));
  await wait();
  await unmount();
  expect(stored()).toBeNull();
});
