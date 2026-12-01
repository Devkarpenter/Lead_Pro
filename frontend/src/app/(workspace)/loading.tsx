import { Card } from "../../components/ui/card";

export default function WorkspaceLoading() {
  return (
    <div aria-label="Loading workspace" className="animate-pulse space-y-6">
      <div>
        <div className="h-7 w-48 rounded-lg bg-slate-200" />
        <div className="mt-2 h-4 w-72 max-w-full rounded bg-slate-100" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <Card className="h-28 bg-white p-5" key={index}>
            <div className="h-3 w-24 rounded bg-slate-100" />
            <div className="mt-4 h-6 w-16 rounded bg-slate-200" />
          </Card>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="h-80 bg-white p-6">
          <div className="h-4 w-32 rounded bg-slate-200" />
          <div className="mt-7 h-56 rounded-xl bg-slate-50" />
        </Card>
        <Card className="h-80 bg-white p-6">
          <div className="h-4 w-32 rounded bg-slate-200" />
          <div className="mt-7 space-y-5">
            {Array.from({ length: 4 }, (_, index) => (
              <div className="flex items-center gap-3" key={index}>
                <div className="size-9 rounded-full bg-slate-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-3/4 rounded bg-slate-100" />
                  <div className="h-2 w-1/3 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
