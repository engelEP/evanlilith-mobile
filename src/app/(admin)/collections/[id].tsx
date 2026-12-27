import { Redirect, useLocalSearchParams } from "expo-router";

import { ROUTES } from "@/constants/routes";
import { CollectionScreen } from "@/features/collections/collection-screen";
import { parseItemId } from "@/lib/item-id";

export default function CollectionScreenRoute() {
  const id = parseItemId(useLocalSearchParams().id);
  if (!id) return <Redirect href={ROUTES.collections} />;
  return <CollectionScreen key={id} id={id} />;
}
