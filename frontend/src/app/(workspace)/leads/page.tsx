import { LeadList } from "../../../components/leads/lead-list";

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const initialQuery = typeof q === "string" ? q : "";
  return <LeadList initialQuery={initialQuery} key={initialQuery} />;
}
