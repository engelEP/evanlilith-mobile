import type {
  InfiniteData,
  QueryClient,
  QueryKey,
} from "@tanstack/react-query";

export interface Page {
  nextCursor: string | null;
}

export type Pages<T extends Page> = InfiniteData<T, string | undefined>;

/** For `useInfiniteQuery`: the server says where the next page starts. */
export const paging = {
  initialPageParam: undefined as string | undefined,
  getNextPageParam: (last: Page) => last.nextCursor ?? undefined,
};

/** The first page alone. */
export const firstPage = <T extends Page>({
  pages,
  pageParams,
}: Pages<T>): Pages<T> => ({
  pages: pages.slice(0, 1),
  pageParams: pageParams.slice(0, 1),
});

/**
 * Asks for the lists again from their start. Without cutting them first, every
 * page that was seen would be asked for, one after the other.
 */
export async function reloadPages(
  client: QueryClient,
  queryKey: QueryKey,
): Promise<void> {
  client.setQueriesData<Pages<Page>>(
    { queryKey },
    (data) => data && firstPage(data),
  );
  await client.invalidateQueries({ queryKey });
}
