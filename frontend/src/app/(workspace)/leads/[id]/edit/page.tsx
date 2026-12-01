"use client";

import { useParams } from "next/navigation";
import { useSelector } from "react-redux";

import { LeadForm } from "../../../../../components/leads/lead-form";
import { Card } from "../../../../../components/ui/card";
import type { RootState } from "../../../../../store";

export default function EditLeadPage() {
  const { id } = useParams<{ id: string }>();
  const lead = useSelector((state: RootState) =>
    state.leads.find((item) => item.id === id),
  );

  if (!lead) {
    return (
      <Card className="px-6 py-14 text-center">
        <h1 className="text-lg font-semibold text-slate-900">Lead not found</h1>
        <p className="mt-2 text-sm text-slate-500">This lead is not available in the sample workspace.</p>
      </Card>
    );
  }

  return <LeadForm key={lead.id} lead={lead} />;
}
