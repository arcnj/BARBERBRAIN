import { useState } from "react";
import { slugify } from "@/shared/lib/slug";
import { useSlugAvailability } from "./useSlugAvailability";

export interface ShopValues {
  shopName: string;
  slug: string;
}

/** Nome da barbearia + endereço do link (preenchido a partir do nome até a pessoa mexer nele). */
export function useShopFields(
  initial: ShopValues = { shopName: "", slug: "" },
) {
  const [values, setValues] = useState<ShopValues>(initial);
  const [slugTouched, setSlugTouched] = useState(false);
  const availability = useSlugAvailability(values.slug);

  const setShopName = (shopName: string) =>
    setValues((v) => ({
      shopName,
      slug: slugTouched ? v.slug : slugify(shopName),
    }));
  const setSlug = (slug: string) => {
    setSlugTouched(true);
    setValues((v) => ({ ...v, slug }));
  };
  return { values, setShopName, setSlug, availability };
}
