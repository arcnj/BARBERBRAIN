import { describe, expect, it } from "vitest";
import { firstError, ownerSignupSchema, shopSchema } from "./signup-form";
import { cleanSlugInput } from "./slug-input";

const valid = {
  ownerName: "Gabriel",
  phone: "(11) 99999-0000",
  email: "dono@exemplo.com",
  password: "segredo1",
  confirmPassword: "segredo1",
  shopName: "Barbearia do Zé",
  slug: "barbearia-do-ze",
};

describe("formulário de cadastro da barbearia", () => {
  it("aceita um cadastro completo", () => {
    expect(firstError(ownerSignupSchema, valid)).toBeNull();
  });
  it("explica o que falta, em português", () => {
    expect(firstError(ownerSignupSchema, { ...valid, ownerName: "" })).toBe(
      "Informe o seu nome",
    );
    expect(
      firstError(ownerSignupSchema, { ...valid, confirmPassword: "outra" }),
    ).toBe("As duas senhas não são iguais");
    expect(firstError(ownerSignupSchema, { ...valid, phone: "1234" })).toBe(
      "Telefone com DDD, só números",
    );
    expect(firstError(shopSchema, { shopName: "Zé", slug: "-ze-" })).toMatch(
      /^Endereço do link:/,
    );
  });
  it("telefone é opcional", () => {
    expect(firstError(ownerSignupSchema, { ...valid, phone: "" })).toBeNull();
  });
});

describe("cleanSlugInput", () => {
  it("deixa digitar o hífen e limpa acentos e espaços", () => {
    expect(cleanSlugInput("Barbearia do Zé")).toBe("barbearia-do-ze");
    expect(cleanSlugInput("arena-")).toBe("arena-");
    expect(cleanSlugInput("a--b!!")).toBe("a-b");
  });
});
