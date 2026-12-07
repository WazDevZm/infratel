// Server layout for everything under /app. The interactive shell reads the
// current URL, so it is wrapped in <Suspense> and streams in after the
// static page skeleton.
import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { NzeruMark } from "@/components/Logo";

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center"><NzeruMark size={40} /></div>}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
