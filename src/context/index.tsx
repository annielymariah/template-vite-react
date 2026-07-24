import type { ReactNode } from 'react'

type AppProvidersProps = {
  children: ReactNode
}

/**
 * Agrega providers globais (auth, theme, notification, loading...).
 * Encaixe providers aqui conforme forem implementados, para evitar
 * pyramid of doom no main.tsx.
 *
 * Exemplo futuro:
 * return (
 *   <AuthProvider>
 *     <ThemeProvider>
 *       <NotificationProvider>
 *         <LoadingProvider>{children}</LoadingProvider>
 *       </NotificationProvider>
 *     </ThemeProvider>
 *   </AuthProvider>
 * )
 */
export function AppProviders({ children }: AppProvidersProps) {
  return children
}
