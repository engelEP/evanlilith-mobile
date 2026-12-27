import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { ApiError } from "@/api/errors";
import { useSaveGallery } from "@/api/gallery";
import { useMessage } from "@/components/message-provider";
import {
  ERROR_CODES,
  galleryUpdate,
  imageResponse,
  type FieldCode,
  type ImageResponse,
} from "@/contracts/admin-v1";
import { GALLERY_MAX } from "@/features/gallery/gallery-limits";
import { useFormDraft } from "@/hooks/use-form-draft";
import { useI18n } from "@/i18n/provider";
import { isEqual } from "@/lib/changed-fields";
import { draftKeys } from "@/lib/drafts";
import { fieldErrors } from "@/lib/field-errors";

const formValues = z.object({ images: z.array(imageResponse) });

export type ReloadGallery = () => Promise<unknown>;

const idsOf = (images: readonly { id?: string }[]) =>
  images.map((image) => image.id);

/** The answers that mean the list is made of something that changed. */
function isStale(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  return (
    error.code === ERROR_CODES.conflict ||
    error.code === ERROR_CODES.notFound ||
    error.fields.imageIds !== undefined
  );
}

/** The gallery as it is being changed, kept as a draft until it is saved. */
export function useGalleryList(server: ImageResponse[], reload: ReloadGallery) {
  const { t } = useI18n();
  const { showMessage } = useMessage();
  const save = useSaveGallery();
  const form = useForm({ defaultValues: { images: server } });
  const draft = useFormDraft({
    key: draftKeys.gallery,
    schema: formValues,
    form,
  });
  const images = useWatch({ control: form.control, name: "images" });
  const [removed, setRemoved] = useState<{
    image: ImageResponse;
    index: number;
  } | null>(null);
  const [stale, setStale] = useState(false);
  const [invalid, setInvalid] = useState<FieldCode | null>(null);

  // A newer list from the server never replaces what was changed here.
  useEffect(() => {
    const current = form.getValues("images");
    const before = form.formState.defaultValues?.images ?? [];
    const changed = !isEqual(idsOf(current), idsOf(before.filter((i) => !!i)));
    if (!changed) {
      form.reset({ images: server });
      return;
    }
    form.reset({ images: server }, { keepValues: true });
    // Their descriptions may be newer.
    form.setValue(
      "images",
      current.map(
        (image) => server.find((item) => item.id === image.id) ?? image,
      ),
    );
  }, [server, form]);

  function setImages(next: ImageResponse[]) {
    setInvalid(null);
    save.reset();
    form.setValue("images", next);
  }

  return {
    images,
    changed: !isEqual(idsOf(images), idsOf(server)),
    restored: draft.restored,
    removed,
    stale,
    invalid,
    saving: save.isPending,
    saveError: save.isError && !isStale(save.error) ? save.error : null,

    add(added: ImageResponse[]) {
      const current = form.getValues("images");
      const fresh = added.filter(
        (image) => !current.some((item) => item.id === image.id),
      );
      setRemoved(null);
      setImages([...current, ...fresh].slice(0, GALLERY_MAX));
    },
    reorder(next: ImageResponse[]) {
      setRemoved(null);
      setImages(next);
    },
    remove(image: ImageResponse) {
      const current = form.getValues("images");
      const index = current.findIndex((item) => item.id === image.id);
      setRemoved({ image, index });
      setImages(current.filter((item) => item.id !== image.id));
    },
    undo() {
      if (!removed) return;
      const next = [...form.getValues("images")];
      next.splice(removed.index, 0, removed.image);
      setRemoved(null);
      setImages(next);
    },
    /** A photo whose description was saved. */
    replace(saved: ImageResponse) {
      form.setValue(
        "images",
        form
          .getValues("images")
          .map((image) => (image.id === saved.id ? saved : image)),
      );
    },
    discard() {
      draft.clear();
      form.reset({ images: server });
      setRemoved(null);
      setStale(false);
      setInvalid(null);
      save.reset();
    },
    submit() {
      if (save.isPending) return;
      const payload = { imageIds: idsOf(form.getValues("images")) };
      const code = fieldErrors(galleryUpdate, payload).imageIds;
      if (code) {
        setInvalid(code);
        return;
      }
      setStale(false);
      save.mutate(
        form.getValues("images").map((image) => image.id),
        {
          onSuccess: ({ images: saved }) => {
            draft.clear();
            form.reset({ images: saved });
            setRemoved(null);
            showMessage(t.gallery.saved);
          },
          onError: (error) => {
            if (!isStale(error)) return;
            setStale(true);
            void reload();
          },
        },
      );
    },
  };
}
