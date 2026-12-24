import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getDbErrorMessage } from "@/lib/errors";
import { firstError, shopSchema } from "../domain/signup-form";
import { useCreateBarbershop } from "../hooks/useBarbershopSignup";
import { ShopFields } from "./ShopFields";
import { useShopFields } from "../hooks/useShopFields";

/** Para quem já tem conta: cria a barbearia e vira o dono dela. */
export function FinishBarbershopForm({ onCreated }: { onCreated: () => void }) {
  const shop = useShopFields();
  const [formError, setFormError] = useState<string | null>(null);
  const create = useCreateBarbershop();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const error =
      firstError(shopSchema, shop.values) ??
      (shop.availability.status === "taken"
        ? "Esse endereço do link já está em uso. Escolha outro."
        : null);
    setFormError(error);
    if (error) return;
    create.mutate(
      { name: shop.values.shopName, slug: shop.values.slug },
      { onSuccess: onCreated },
    );
  };

  const errorMessage =
    formError ??
    (create.isError
      ? getDbErrorMessage(
          create.error,
          "Não foi possível cadastrar a barbearia",
        )
      : null);

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <ShopFields
        values={shop.values}
        onShopNameChange={shop.setShopName}
        onSlugChange={shop.setSlug}
        availability={shop.availability}
      />
      {errorMessage && (
        <p className="text-sm text-destructive" role="alert">
          {errorMessage}
        </p>
      )}
      <Button
        type="submit"
        className="w-full"
        size="lg"
        disabled={create.isPending}
      >
        {create.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        Criar minha barbearia
      </Button>
    </form>
  );
}
