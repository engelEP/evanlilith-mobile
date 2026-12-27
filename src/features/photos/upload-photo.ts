import { File, UploadType } from "expo-file-system";

import {
  ApiError,
  CLIENT_ERROR_CODES,
  errorCodeOf,
  isUnanswered,
} from "@/api/errors";
import { createImage, createUpload } from "@/api/images";
import {
  ERROR_CODES,
  type ImageResponse,
  type ImageUpdate,
} from "@/contracts/admin-v1";
import { PHOTO_CONTENT_TYPE } from "@/features/photos/photo-limits";
import type { UploadState } from "@/features/photos/unfinished-store";

/**
 * - `failed`: the reason is in `source`; trying again continues where it was.
 * - `refused`: the address did not take the file.
 * - `unusable`: the server cannot make a photo out of this file.
 * - `lost`: no answer, so the photo may or may not exist.
 */
export type UploadFailure =
  "failed" | "refused" | "unusable" | "lost" | "cancelled";

export class UploadError extends Error {
  constructor(
    readonly reason: UploadFailure,
    /** Never the error of the file transfer, which may name the address. */
    readonly source?: ApiError,
  ) {
    super(reason);
    this.name = "UploadError";
  }
}

export interface UploadPhotoInput {
  uri: string;
  alt: ImageUpdate["alt"];
  /** How far an earlier attempt got. */
  state: UploadState;
  signal: AbortSignal;
  /** Called at each step reached, to keep it. */
  onState: (state: UploadState) => void;
  /** From 0 to 1, while the file is sent. */
  onProgress: (fraction: number) => void;
}

const UNUSABLE_STATUSES = new Set([413, 415]);

const asApiError = (error: unknown) =>
  error instanceof ApiError ? error : new ApiError(errorCodeOf(error));

function failure(error: unknown, signal: AbortSignal): UploadError {
  if (signal.aborted) return new UploadError("cancelled");
  if (error instanceof UploadError) return error;
  return new UploadError("failed", asApiError(error));
}

async function sendFile(input: UploadPhotoInput): Promise<string> {
  const { uri, signal, onProgress } = input;
  const { uploadPath, url } = await createUpload(signal);
  if (signal.aborted) throw new UploadError("cancelled");

  if (!new File(uri).exists) throw new UploadError("unusable");
  // No session token: the address itself is the permission.
  const task = new File(uri).createUploadTask(url, {
    httpMethod: "PUT",
    uploadType: UploadType.BINARY_CONTENT,
    headers: { "Content-Type": PHOTO_CONTENT_TYPE },
    signal,
    onProgress: ({ bytesSent, totalBytes }) => {
      if (totalBytes > 0) onProgress(Math.min(1, bytesSent / totalBytes));
    },
  });
  let status: number;
  try {
    ({ status } = await task.uploadAsync());
  } catch {
    // Whether it arrived is unknown: the next attempt asks for a new address.
    throw new UploadError("failed", new ApiError(CLIENT_ERROR_CODES.network));
  } finally {
    task.release();
  }
  if (UNUSABLE_STATUSES.has(status)) throw new UploadError("unusable");
  if (status < 200 || status >= 300) throw new UploadError("refused");
  return uploadPath;
}

/** Local file to photo of the site, continuing from the step that failed. */
export async function uploadPhoto(
  input: UploadPhotoInput,
): Promise<ImageResponse> {
  const { alt, state, signal, onState } = input;
  const resumed = state.step === "create";
  let uploadPath: string;
  try {
    if (state.step === "create") {
      uploadPath = state.uploadPath;
    } else {
      uploadPath = await sendFile(input);
      onState({ step: "create", uploadPath });
    }
  } catch (error) {
    throw failure(error, signal);
  }

  try {
    return await createImage({ uploadPath, alt }, signal);
  } catch (error) {
    const unknown = signal.aborted || isUnanswered(error);
    if (unknown) {
      onState({ step: "upload" });
      // Cancelling now is too late to know what the server did.
      throw new UploadError("lost", asApiError(error));
    }
    const fileRefused =
      error instanceof ApiError &&
      error.code === ERROR_CODES.validationFailed &&
      error.fields.uploadPath !== undefined;
    if (!fileRefused) throw failure(error, signal);

    onState({ step: "upload" });
    // An old address that is gone says nothing about the file: send it again.
    if (resumed) return uploadPhoto({ ...input, state: { step: "upload" } });
    throw new UploadError("unusable");
  }
}
