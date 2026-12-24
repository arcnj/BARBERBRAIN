import { supabase } from "@/integrations/supabase/client";

export interface BarbershopSignupInput {
  ownerName: string;
  phone: string;
  email: string;
  password: string;
  shopName: string;
  slug: string;
}

/**
 * Cria a conta do dono; o banco cria a barbearia junto (gatilho handle_new_user).
 * Sem sessão = o Supabase pediu confirmação por e-mail.
 */
export async function signUpBarbershopOwner(
  input: BarbershopSignupInput,
): Promise<{ needsEmailConfirmation: boolean }> {
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: `${window.location.origin}/assinar`,
      data: {
        full_name: input.ownerName.trim(),
        phone: input.phone.trim() || undefined,
        barbershop_name: input.shopName.trim(),
        barbershop_slug: input.slug,
      },
    },
  });
  if (error) throw error;
  return { needsEmailConfirmation: !data.session };
}

/** Para quem já tem conta (ou cujo cadastro da barbearia não terminou). */
export async function createBarbershop(
  name: string,
  slug: string,
): Promise<string> {
  const { data, error } = await supabase.rpc("create_barbershop", {
    p_name: name.trim(),
    p_slug: slug,
  });
  if (error) throw error;
  return data;
}

export async function isSlugAvailable(slug: string): Promise<boolean> {
  const { data, error } = await supabase.rpc("is_barbershop_slug_available", {
    p_slug: slug,
  });
  if (error) throw error;
  return data;
}
