"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { I18nProvider } from "@/lib/i18n";

export function Providers({ children }: { children: React.ReactNode }) {
  // Créé une seule fois par montage (pas à chaque rendu).
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            gcTime: 300_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

  // Connexion : /login → « / » se fait en navigation client (router.push), sans
  // rechargement dur. On vide donc le cache dès l'arrivée sur /login, pour
  // qu'aucune donnée du compte précédent ne soit visible après connexion.
  // (La déconnexion, elle, passe par window.location : le cache disparaît avec la page.)
  const pathname = usePathname();
  useEffect(() => {
    if (pathname === "/login" || pathname?.startsWith("/login/")) {
      queryClient.clear();
    }
  }, [pathname, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" themes={["midnight", "signature", "vivid"]} storageKey="arc-studio-theme" defaultTheme="signature" enableSystem={false} enableColorScheme={false}>
        <I18nProvider>{children}</I18nProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
