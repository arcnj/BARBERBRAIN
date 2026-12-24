import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SlugStatus } from "../hooks/useSlugAvailability";
import type { ShopValues } from "../hooks/useShopFields";
import { SlugField } from "./SlugField";

interface ShopFieldsProps {
  values: ShopValues;
  onShopNameChange: (name: string) => void;
  onSlugChange: (slug: string) => void;
  availability: { status: SlugStatus; message: string | null };
}

export function ShopFields({
  values,
  onShopNameChange,
  onSlugChange,
  availability,
}: ShopFieldsProps) {
  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="shop-name">Nome da barbearia</Label>
        <Input
          id="shop-name"
          value={values.shopName}
          onChange={(e) => onShopNameChange(e.target.value)}
          placeholder="Ex.: Barbearia Arena"
          maxLength={80}
          required
        />
      </div>
      <SlugField
        value={values.slug}
        onChange={onSlugChange}
        status={availability.status}
        message={availability.message}
      />
    </>
  );
}
