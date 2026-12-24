import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Helmet } from "react-helmet";
import {
  CalendarCheck,
  Loader2,
  MailCheck,
  Scissors,
  Store,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useMyBarbershop } from "@/features/configuracoes";
import { OwnerSignupForm } from "./OwnerSignupForm";
import { FinishBarbershopForm } from "./FinishBarbershopForm";

const benefits = [
  {
    icon: CalendarCheck,
    text: "Agenda online com link exclusivo da sua barbearia",
  },
  { icon: Users, text: "Cadastre seus barbeiros, comissões e metas" },
  { icon: Store, text: "Produtos, combos, assinaturas e promoções" },
];

// Recarrega para o painel abrir com o papel de dono já carregado.
const goToDashboard = () => window.location.assign("/dashboard");

/** /assinar: o dono cria a conta e a barbearia (período de teste); já entra no painel. */
export function SignupBarbershopPage() {
  const { user, loading } = useAuth();
  const myShop = useMyBarbershop();
  const [emailSentTo, setEmailSentTo] = useState<string | null>(null);

  if (loading || (user && myShop.isLoading)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  if (user && myShop.data) return <Navigate to="/dashboard" replace />;

  return (
    <>
      <Helmet>
        <title>Criar minha barbearia - BarberBrain</title>
        <meta
          name="description"
          content="Cadastre sua barbearia no BarberBrain e teste grátis por 7 dias."
        />
      </Helmet>
      <div className="min-h-screen bg-background px-4 py-10">
        <div className="mx-auto grid w-full max-w-5xl gap-8 md:grid-cols-[1fr_minmax(0,28rem)] md:items-start">
          <div className="space-y-6 md:pt-8">
            <Link to="/" className="inline-flex items-center gap-2">
              <span className="rounded-lg bg-primary/10 p-2">
                <Scissors className="h-6 w-6 text-primary" />
              </span>
              <span className="font-heading text-2xl font-bold text-foreground">
                Barber<span className="text-primary">Brain</span>
              </span>
            </Link>
            <h1 className="font-heading text-3xl font-bold text-foreground md:text-4xl">
              Sua barbearia organizada em minutos
            </h1>
            <p className="text-muted-foreground">
              Teste grátis por 7 dias, sem cartão. Você vira o dono da conta e
              cadastra os seus barbeiros.
            </p>
            <ul className="space-y-3">
              {benefits.map(({ icon: Icon, text }) => (
                <li
                  key={text}
                  className="flex items-start gap-3 text-sm text-foreground"
                >
                  <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  {text}
                </li>
              ))}
            </ul>
          </div>

          <Card className="glass border-border/50">
            {emailSentTo ? (
              <CardContent className="space-y-3 py-8 text-center">
                <MailCheck className="mx-auto h-10 w-10 text-primary" />
                <p className="font-medium text-foreground">
                  Confirme seu e-mail
                </p>
                <p className="text-sm text-muted-foreground">
                  Enviamos um link para{" "}
                  <span className="font-medium text-foreground">
                    {emailSentTo}
                  </span>
                  . Ao confirmar, você entra direto no painel da sua barbearia.
                </p>
                <p className="text-xs text-muted-foreground">
                  Não chegou? Confira a caixa de spam.
                </p>
              </CardContent>
            ) : user ? (
              <>
                <CardHeader>
                  <CardTitle>Falta cadastrar a sua barbearia</CardTitle>
                  <CardDescription>
                    Você já está conectado. Escolha o nome e o endereço do link
                    para abrir o painel.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <FinishBarbershopForm onCreated={goToDashboard} />
                </CardContent>
              </>
            ) : (
              <>
                <CardHeader>
                  <CardTitle>Criar minha barbearia</CardTitle>
                  <CardDescription>
                    Já tem conta?{" "}
                    <Button asChild variant="link" className="h-auto p-0">
                      <Link to="/auth?modo=entrar">Entrar</Link>
                    </Button>
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <OwnerSignupForm
                    onDone={({ email, needsEmailConfirmation }) =>
                      needsEmailConfirmation
                        ? setEmailSentTo(email)
                        : myShop.refetch()
                    }
                  />
                </CardContent>
              </>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
