import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { validateSlug } from "@/shared/lib/slug";
import { isSlugAvailable } from "../api/signup.api";

export type SlugStatus =
  | "idle"
  | "invalid"
  | "checking"
  | "available"
  | "taken"
  | "error";

/** Confere (com uma pequena espera entre as teclas) se o endereço do link está livre. */
export function useSlugAvailability(slug: string): {
  status: SlugStatus;
  message: string | null;
} {
  const [debounced, setDebounced] = useState(slug);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(slug), 400);
    return () => clearTimeout(t);
  }, [slug]);

  const invalid = slug ? validateSlug(slug) : null;
  const query = useQuery({
    queryKey: ["plataforma", "slug-disponivel", debounced],
    queryFn: () => isSlugAvailable(debounced),
    enabled: !!debounced && !validateSlug(debounced),
    staleTime: 10_000,
  });

  if (!slug) return { status: "idle", message: null };
  if (invalid) return { status: "invalid", message: invalid };
  if (debounced !== slug || query.isFetching)
    return { status: "checking", message: "Conferindo…" };
  if (query.isError)
    return {
      status: "error",
      message: "Não deu para conferir agora; tentaremos ao enviar.",
    };
  if (query.data === false)
    return {
      status: "taken",
      message: "Esse endereço já está em uso. Escolha outro.",
    };
  if (query.data === true)
    return { status: "available", message: "Endereço disponível" };
  return { status: "checking", message: "Conferindo…" };
}
