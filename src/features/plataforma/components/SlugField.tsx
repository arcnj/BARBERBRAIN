import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { SlugStatus } from "../hooks/useSlugAvailability";
import { cleanSlugInput } from "../domain/slug-input";

interface SlugFieldProps {
  value: string;
  onChange: (slug: string) => void;
  status: SlugStatus;
  message: string | null;
}

/** Endereço do link da barbearia, com a prévia do link e se está livre. */
export function SlugField({
  value,
  onChange,
  status,
  message,
}: SlugFieldProps) {
  const host =
    typeof window !== "undefined"
      ? window.location.host
      : "barberbrain.vercel.app";
  return (
    <div className="space-y-2">
      <Label htmlFor="shop-slug">Endereço do link da barbearia</Label>
      <div className="flex items-center rounded-md border border-input bg-background focus-within:ring-2 focus-within:ring-ring">
        <span className="pl-3 text-sm text-muted-foreground whitespace-nowrap">
          {host}/b/
        </span>
        <Input
          id="shop-slug"
          value={value}
          onChange={(e) => onChange(cleanSlugInput(e.target.value))}
          className="border-0 pl-0 focus-visible:ring-0 focus-visible:ring-offset-0"
          autoComplete="off"
          aria-describedby="shop-slug-status"
          required
        />
      </div>
      {message && (
        <p
          id="shop-slug-status"
          role="status"
          className={cn(
            "flex items-center gap-1.5 text-sm",
            status === "available" && "text-green-500",
            (status === "taken" || status === "invalid") && "text-destructive",
            (status === "checking" || status === "error") &&
              "text-muted-foreground",
          )}
        >
          {status === "checking" && (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          )}
          {status === "available" && <CheckCircle2 className="h-3.5 w-3.5" />}
          {(status === "taken" || status === "invalid") && (
            <XCircle className="h-3.5 w-3.5" />
          )}
          {message}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        É o link que você manda para os clientes agendarem. Dá para mudar
        depois.
      </p>
    </div>
  );
}
