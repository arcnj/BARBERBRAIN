import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createBarbershop,
  signUpBarbershopOwner,
  type BarbershopSignupInput,
} from "../api/signup.api";

export function useOwnerSignup() {
  return useMutation({
    mutationFn: (input: BarbershopSignupInput) => signUpBarbershopOwner(input),
  });
}

export function useCreateBarbershop() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ name, slug }: { name: string; slug: string }) =>
      createBarbershop(name, slug),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["configuracoes"] }),
  });
}
