import { z } from "zod";
import { validateSlug } from "@/shared/lib/slug";

const slugSchema = z.string().superRefine((slug, ctx) => {
  const error = validateSlug(slug);
  if (error)
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Endereço do link: ${error.toLowerCase()}`,
    });
});

export const shopSchema = z.object({
  shopName: z
    .string()
    .trim()
    .min(2, "Informe o nome da barbearia")
    .max(80, "O nome da barbearia pode ter no máximo 80 caracteres"),
  slug: slugSchema,
});

export const ownerSignupSchema = shopSchema
  .extend({
    ownerName: z.string().trim().min(2, "Informe o seu nome"),
    phone: z
      .string()
      .trim()
      .refine(
        (v) => v === "" || v.replace(/\D/g, "").length >= 10,
        "Telefone com DDD, só números",
      ),
    email: z.string().trim().email("E-mail inválido"),
    password: z.string().min(6, "A senha precisa ter pelo menos 6 caracteres"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "As duas senhas não são iguais",
    path: ["confirmPassword"],
  });

export type OwnerSignupForm = z.infer<typeof ownerSignupSchema>;

/** Primeira mensagem de erro do formulário, ou null se está tudo certo. */
export function firstError<T>(
  schema: z.ZodType<T>,
  data: unknown,
): string | null {
  const result = schema.safeParse(data);
  return result.success ? null : result.error.errors[0].message;
}
