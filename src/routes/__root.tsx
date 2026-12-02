import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { MobileTabBar, MobileTopBar, Sidebar } from "../components/AppShell";
import { Assistant } from "../components/Assistant";
import { AuthProvider, useAuth } from "@/lib/auth";
import { DataSkeleton } from "@/components/DataState";
import { Toaster } from "@/components/ui/sonner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#f5f4f0" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "apple-mobile-web-app-title", content: "Bluluma HQ" },
      { title: "Bluluma HQ · Bluluma Design" },
      { name: "description", content: "Sony 的私人專案總控台" },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Bluluma HQ" },
      { property: "og:description", content: "Sony 的私人專案總控台" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+TC:wght@400;500;700&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hant">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider><AppLayout /></AuthProvider>
    </QueryClientProvider>
  );
}

function AppLayout() {
  // /login, /act (one-tap buttons from the 晨報 email) and /showcase (展示模式) render without the app shell or a login.
  const loginPage = useRouterState({ select: (s) => s.location.pathname === "/login" || s.location.pathname === "/act" || s.location.pathname === "/showcase" });
  const { user, ready } = useAuth();
  const signedIn = !loginPage && ready && Boolean(user);
  return <>
      {signedIn && <Sidebar />}
      {signedIn && <MobileTopBar />}
      <Toaster position="top-center" />
      <div className={signedIn ? "md:pl-60" : undefined}>
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <main className={signedIn ? "mx-auto max-w-6xl px-4 pb-28 pt-5 sm:px-6 md:pb-16 md:pt-8 lg:px-10" : "mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8"}>
          {loginPage || (ready && user) ? <Outlet /> : <DataSkeleton />}
        </main>
        <footer className={signedIn ? "hidden border-t border-border py-6 text-center text-xs text-muted-foreground md:block" : "border-t border-border py-6 text-center text-xs text-muted-foreground"}>
          © {new Date().getFullYear()} Bluluma Design. Website by{" "}
          <a href="https://bluluma.com" className="underline-offset-2 hover:underline">Bluluma Design</a>
        </footer>
      </div>
      {signedIn && <MobileTabBar />}
      {signedIn && <Assistant />}
    </>;
}
