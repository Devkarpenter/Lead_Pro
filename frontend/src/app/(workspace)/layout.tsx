import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { StoreProvider } from "../../components/store-provider";
import { ToastProvider } from "../../components/common/toast-provider";
import { WorkspaceShell } from "../../components/workspace/workspace-shell";

export default function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
          Loading your workspace...
        </div>
      }
    >
      <WorkspaceContent>{children}</WorkspaceContent>
    </Suspense>
  );
}

async function WorkspaceContent({ children }: { children: ReactNode }) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in?redirect_url=/dashboard");

  return (
    <StoreProvider>
      <ToastProvider>
        <WorkspaceShell>{children}</WorkspaceShell>
      </ToastProvider>
    </StoreProvider>
  );
}
