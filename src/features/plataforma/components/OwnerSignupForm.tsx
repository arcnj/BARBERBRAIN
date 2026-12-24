import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { translateAuthError } from "@/lib/auth-errors";
import { EmailTypoHint } from "@/features/auth";
import { firstError, ownerSignupSchema } from "../domain/signup-form";
import { useOwnerSignup } from "../hooks/useBarbershopSignup";
import { ShopFields } from "./ShopFields";
import { useShopFields } from "../hooks/useShopFields";

interface OwnerSignupFormProps {
  onDone: (result: { email: string; needsEmailConfirmation: boolean }) => void;
}

/** Cadastro do dono + barbearia (página de vendas). */
export function OwnerSignupForm({ onDone }: OwnerSignupFormProps) {
  const shop = useShopFields();
  const [owner, setOwner] = useState({
    ownerName: "",
    phone: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const signup = useOwnerSignup();
  const set =
    (field: keyof typeof owner) => (e: React.ChangeEvent<HTMLInputElement>) =>
      setOwner((o) => ({ ...o, [field]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = { ...owner, ...shop.values };
    const error =
      firstError(ownerSignupSchema, data) ??
      (shop.availability.status === "taken"
        ? "Esse endereço do link já está em uso. Escolha outro."
        : null);
    setFormError(error);
    if (error) return;
    signup.mutate(data, {
      onSuccess: ({ needsEmailConfirmation }) =>
        onDone({ email: data.email.trim(), needsEmailConfirmation }),
    });
  };

  const errorMessage =
    formError ??
    (signup.isError
      ? translateAuthError(signup.error, "Não foi possível criar a conta")
      : null);

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-foreground">
          Sua barbearia
        </legend>
        <ShopFields
          values={shop.values}
          onShopNameChange={shop.setShopName}
          onSlugChange={shop.setSlug}
          availability={shop.availability}
        />
      </fieldset>

      <div className="border-t border-border/50" aria-hidden />
      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-foreground">
          Seus dados de acesso
        </legend>
        <div className="space-y-2">
          <Label htmlFor="owner-name">Seu nome</Label>
          <Input
            id="owner-name"
            value={owner.ownerName}
            onChange={set("ownerName")}
            autoComplete="name"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="owner-phone">WhatsApp (opcional)</Label>
          <Input
            id="owner-phone"
            value={owner.phone}
            onChange={set("phone")}
            inputMode="tel"
            placeholder="(11) 99999-9999"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="owner-email">E-mail</Label>
          <Input
            id="owner-email"
            type="email"
            value={owner.email}
            onChange={set("email")}
            autoComplete="email"
            required
          />
          <EmailTypoHint
            email={owner.email}
            onFix={(email) => setOwner((o) => ({ ...o, email }))}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="owner-password">Senha</Label>
            <Input
              id="owner-password"
              type="password"
              value={owner.password}
              onChange={set("password")}
              autoComplete="new-password"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="owner-confirm">Repita a senha</Label>
            <Input
              id="owner-confirm"
              type="password"
              value={owner.confirmPassword}
              onChange={set("confirmPassword")}
              autoComplete="new-password"
              required
            />
          </div>
        </div>
      </fieldset>

      {errorMessage && (
        <p className="text-sm text-destructive" role="alert">
          {errorMessage}
        </p>
      )}

      <Button
        type="submit"
        className="w-full"
        size="lg"
        disabled={signup.isPending}
      >
        {signup.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        Criar minha barbearia
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        7 dias grátis, sem cartão de crédito.
      </p>
    </form>
  );
}
