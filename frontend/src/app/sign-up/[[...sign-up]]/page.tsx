import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f8fa] px-4 py-12">
      <Suspense fallback={<div className="text-sm text-slate-500">Loading sign up...</div>}>
        <SignUp fallbackRedirectUrl="/dashboard" />
      </Suspense>
    </main>
  );
}
