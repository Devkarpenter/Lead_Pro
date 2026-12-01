import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f8fa] px-4 py-12">
      <Suspense fallback={<div className="text-sm text-slate-500">Loading sign in...</div>}>
        <SignIn fallbackRedirectUrl="/dashboard" />
      </Suspense>
    </main>
  );
}
