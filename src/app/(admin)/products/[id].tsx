import { Redirect, useLocalSearchParams } from "expo-router";

import { ROUTES } from "@/constants/routes";
import { ProductScreen } from "@/features/products/product-screen";
import { parseItemId } from "@/lib/item-id";

export default function ProductScreenRoute() {
  const id = parseItemId(useLocalSearchParams().id);
  if (!id) return <Redirect href={ROUTES.products} />;
  return <ProductScreen key={id} id={id} />;
}
