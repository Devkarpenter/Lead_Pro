import Link from "next/link";

const services = [
  { name: "PostgreSQL", detail: "Primary data store", marker: "DB" },
  { name: "Elasticsearch", detail: "Lead search", marker: "ES" },
  { name: "Redis", detail: "Cache and job broker", marker: "RD" },
  { name: "REST API", detail: "Express service", marker: "API" },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f7f8fa] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link className="flex items-center gap-3" href="/" aria-label="LeadSphere home">
            <span className="flex size-9 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">
              L
            </span>
            <span className="text-lg font-semibold tracking-tight">LeadSphere</span>
          </Link>
          <nav className="flex items-center gap-3">
            <Link
              className="text-sm font-medium text-slate-600 transition hover:text-slate-900"
              href="/sign-in"
            >
              Sign in
            </Link>
            <Link
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
              href="/sign-up"
            >
              Create account
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-16 sm:py-24">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-600">
            Smart CRM &amp; lead management
          </p>
          <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
            A clearer view of every customer relationship.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
            LeadSphere brings your sales workspace together. Sign in to your
            Clerk account or create one to get started with the platform.
          </p>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((service) => (
            <article
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/50"
              key={service.name}
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-xs font-bold tracking-wide text-indigo-700">
                {service.marker}
              </span>
              <h2 className="mt-5 text-base font-semibold">{service.name}</h2>
              <p className="mt-1 text-sm text-slate-500">{service.detail}</p>
            </article>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="font-semibold">API health endpoint</p>
            <p className="mt-1 text-sm text-slate-500">
              Check that the backend process is running locally.
            </p>
          </div>
          <a
            className="inline-flex w-fit items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700"
            href="http://localhost:4000/api/health"
            rel="noreferrer"
            target="_blank"
          >
            Open health check
          </a>
        </div>
      </section>
    </main>
  );
}
