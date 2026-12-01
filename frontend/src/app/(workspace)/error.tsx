"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";

export default function WorkspaceError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Card className="mx-auto max-w-lg px-6 py-12 text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
        <AlertTriangle className="size-5" />
      </span>
      <h1 className="mt-4 text-lg font-semibold text-slate-900">We couldn&apos;t load this page</h1>
      <p className="mt-2 text-sm leading-6 text-slate-500">Try again. If the problem continues, contact your workspace administrator.</p>
      <Button className="mt-5" onClick={reset}>
        <RotateCcw className="size-4" />
        Try again
      </Button>
    </Card>
  );
}
