import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { setTokenSource } from "@/api/client";
import { createQueryClient } from "@/api/query-client";
import { MessageProvider } from "@/components/message-provider";
import {
  files,
  sizes,
  uploads,
} from "@/features/photos/test-support/fake-photo-files";
import {
  operations,
  pictures,
} from "@/features/photos/test-support/fake-manipulator";
import { forgetUnfinishedCache } from "@/features/photos/unfinished-store";
import { testImage } from "@/test-support/fixtures";
import { TestProviders } from "@/test-support/test-providers";

export const UPLOAD_URL = "https://storage.test/one-time?token=secret";
export const UPLOAD_PATH = "uploads/11111111-1111-4111-8111-111111111111.jpg";

export const upload = { uploadPath: UPLOAD_PATH, url: UPLOAD_URL };

export const otherImage = (n: number, name: string) => ({
  ...testImage,
  id: `0000000${n}-0000-4000-8000-000000000000`,
  url: `https://photos.test/${n}.jpg`,
  alt: { es: name, en: `${name} en` },
});

/** An empty phone and a signed-in session. */
export function resetPhone() {
  files.clear();
  sizes.clear();
  pictures.clear();
  operations.length = 0;
  uploads.calls.length = 0;
  uploads.reply = async () => ({ status: 200 });
  forgetUnfinishedCache();
  setTokenSource({
    getAccessToken: async () => "session-token",
    refresh: async () => "session-token",
    endSession: async () => undefined,
  });
}

export async function renderWithApp(ui: ReactNode) {
  const client = createQueryClient();
  client.setDefaultOptions({
    queries: { retry: false, gcTime: Infinity },
    mutations: { gcTime: Infinity },
  });
  return render(
    <TestProviders>
      <QueryClientProvider client={client}>
        <MessageProvider>{ui}</MessageProvider>
      </QueryClientProvider>
    </TestProviders>,
  );
}
