import { ReactNode, Suspense } from 'react';
import { Libre_Franklin } from 'next/font/google';
import { cn } from '@/lib/utils';
import { SettingsProvider } from '@/providers/settings-provider';
import { TooltipsProvider } from '@/providers/tooltips-provider';
import { Toaster } from '@/components/ui/sonner';
import { Metadata } from 'next';
import { AuthProvider } from '@/providers/auth-provider';
import { I18nProvider } from '@/providers/i18n-provider';
import { ModulesProvider } from '@/providers/modules-provider';
import { QueryProvider } from '@/providers/query-provider';
import { ThemeProvider } from '@/providers/theme-provider';

/** London-style grotesque — clearer, more editorial than Inter */
const portalFont = Libre_Franklin({
  subsets: ['latin'],
  display: 'swap',
  preload: true,
  variable: '--font-portal',
  weight: ['300', '400', '500', '600', '700'],
});

import '@/css/styles.css';
import '@/components/keenicons/assets/styles.css';

export const metadata: Metadata = {
  title: {
    template: '%s | LancPay',
    default: 'LancPay', // a default is required when creating a template
  },
  icons: {
    icon: '/media/app/favicon-32x32.png?v=3',
  },
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html className={cn('h-full', portalFont.variable, portalFont.className)} suppressHydrationWarning>
      <body
        className={cn(
          'antialiased flex h-full text-base tracking-[-0.01em] text-foreground bg-background',
        )}
      >
        <QueryProvider>
          <AuthProvider>
            <SettingsProvider>
              <ThemeProvider>
                <I18nProvider>
                  <TooltipsProvider>
                    <ModulesProvider>
                      <Suspense>{children}</Suspense>
                      <Toaster />
                    </ModulesProvider>
                  </TooltipsProvider>
                </I18nProvider>
              </ThemeProvider>
            </SettingsProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
