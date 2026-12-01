"use client";

import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Check,
  Clock3,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Trash2,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import { PriorityBadge, StatusBadge, SubtleBadge } from "../../../../components/ui/badge";
import { Button } from "../../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../../../components/ui/card";
import { Select } from "../../../../components/ui/form-field";
import type { AppDispatch, RootState } from "../../../../store";
import { assignLead, removeLead } from "../../../../store/leads-slice";
import { useToast } from "../../../../components/common/toast-provider";
import {
  demoTeamMembers,
  leadPriorityLabels,
  leadStatusLabels,
} from "../../../../types/lead";

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const toast = useToast();
  const lead = useSelector((state: RootState) =>
    state.leads.find((item) => item.id === id),
  );
  const [assignmentSavedFor, setAssignmentSavedFor] = useState("");
  const [assigneeState, setAssigneeState] = useState<{ leadId: string; userId: string }>({
    leadId: id,
    userId: lead?.assignedToUserId ?? "",
  });
  const assignmentSaved = assignmentSavedFor === id;
  const assigneeId =
    assigneeState.leadId === id
      ? assigneeState.userId
      : lead?.assignedToUserId ?? "";

  if (!lead) {
    return (
      <Card className="px-6 py-14 text-center">
        <h1 className="text-lg font-semibold text-slate-900">Lead not found</h1>
        <p className="mt-2 text-sm text-slate-500">This lead is not available in the sample workspace.</p>
        <Link className="mt-5 inline-flex text-sm font-semibold text-indigo-600" href="/leads">Return to leads</Link>
      </Card>
    );
  }

  const currentLead = lead;
  const assignee = demoTeamMembers.find((member) => member.id === currentLead.assignedToUserId);
  const location = [currentLead.city, currentLead.state, currentLead.country].filter(Boolean).join(", ");
  const details: Array<{ label: string; value: string | null; icon: LucideIcon }> = [
    { label: "Email", value: currentLead.email, icon: Mail },
    { label: "Phone", value: currentLead.phone, icon: Phone },
    { label: "Company", value: currentLead.company, icon: Building2 },
    { label: "Job title", value: currentLead.designation, icon: UserRound },
    { label: "Location", value: location || null, icon: MapPin },
    { label: "Source", value: currentLead.source, icon: CalendarDays },
  ];

  function saveAssignment() {
    dispatch(assignLead({ leadId: currentLead.id, userId: assigneeId || null }));
    toast({
      title: "Assignment updated",
      description: "This sample record is stored in browser memory.",
    });
    setAssignmentSavedFor(id);
    window.setTimeout(() => setAssignmentSavedFor(""), 2500);
  }

  function deleteCurrentLead() {
    if (window.confirm(`Delete ${currentLead.firstName} ${currentLead.lastName} from this sample workspace?`)) {
      dispatch(removeLead(currentLead.id));
      router.push("/leads");
    }
  }

  return (
    <div className="space-y-5">
      <Link className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800" href="/leads">
        <ArrowLeft className="size-3.5" />
        Back to leads
      </Link>

      <section className="flex flex-col gap-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/40 sm:flex-row sm:items-start sm:justify-between sm:p-7">
        <div className="flex min-w-0 items-start gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-lg font-bold text-indigo-700">
            {lead.firstName[0]}{lead.lastName[0]}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{lead.firstName} {lead.lastName}</h1>
              <StatusBadge status={lead.status}>{leadStatusLabels[lead.status]}</StatusBadge>
            </div>
            <p className="mt-1 text-sm text-slate-500">{lead.designation ? `${lead.designation} at ` : ""}{lead.company ?? "Company not provided"}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
              {lead.email ? <a className="inline-flex items-center gap-1.5 hover:text-indigo-600" href={`mailto:${lead.email}`}><Mail className="size-3.5" />{lead.email}</a> : null}
              {lead.phone ? <a className="inline-flex items-center gap-1.5 hover:text-indigo-600" href={`tel:${lead.phone}`}><Phone className="size-3.5" />{lead.phone}</a> : null}
              {location ? <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5" />{location}</span> : null}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50" href={`/leads/${currentLead.id}/edit`}>
            <Pencil className="size-4" />
            Edit
          </Link>
          <Button aria-label="Delete lead" className="size-10" onClick={deleteCurrentLead} size="icon" variant="outline">
            <Trash2 className="size-4 text-rose-600" />
          </Button>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,.8fr)]">
        <div className="space-y-5">
          <Card>
            <CardHeader className="pb-3">
              <div>
                <CardTitle>Lead information</CardTitle>
                <p className="mt-1 text-xs text-slate-500">Contact details and qualification</p>
              </div>
              <PriorityBadge priority={lead.priority} />
            </CardHeader>
            <CardContent>
              <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                {details.map(({ label, value, icon: DetailIcon }) => (
                  <div className="flex items-start gap-2.5" key={label}>
                    <DetailIcon className="mt-0.5 size-4 shrink-0 text-slate-400" />
                    <div>
                      <dt className="text-[11px] font-medium text-slate-400">{label}</dt>
                      <dd className="mt-1 text-xs font-medium text-slate-700">{value || "Not provided"}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div>
                <CardTitle>Activity timeline</CardTitle>
                <p className="mt-1 text-xs text-slate-500">Recent updates for this lead</p>
              </div>
            </CardHeader>
            <CardContent>
              <div className="relative space-y-5 before:absolute before:bottom-4 before:left-[15px] before:top-4 before:w-px before:bg-slate-100">
                <div className="relative flex gap-3">
                  <span className="z-10 flex size-8 items-center justify-center rounded-full bg-indigo-50 text-indigo-600"><Pencil className="size-3.5" /></span>
                  <div className="pt-0.5">
                    <p className="text-xs font-medium text-slate-700">Lead profile created</p>
                    <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-400"><Clock3 className="size-3" />{new Date(lead.createdAt).toLocaleString()}</p>
                  </div>
                </div>
                <div className="relative flex gap-3">
                  <span className="z-10 flex size-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Check className="size-3.5" /></span>
                  <div className="pt-0.5">
                    <p className="text-xs font-medium text-slate-700">Current status: {leadStatusLabels[lead.status]}</p>
                    <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-400"><Clock3 className="size-3" />Last updated {new Date(lead.updatedAt).toLocaleString()}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader className="pb-3">
              <div>
                <CardTitle>Assignment</CardTitle>
                <p className="mt-1 text-xs text-slate-500">Choose an owner for this lead</p>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {assignee ? (
                <div className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
                  <span className={`flex size-9 items-center justify-center rounded-full text-[10px] font-bold ${assignee.color}`}>{assignee.initials}</span>
                  <div>
                    <p className="text-xs font-semibold text-slate-800">{assignee.name}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">Current owner</p>
                  </div>
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-500">This lead is currently unassigned.</p>
              )}
              <Select aria-label="Assign lead to" onChange={(event) => setAssigneeState({ leadId: id, userId: event.target.value })} value={assigneeId}>
                <option value="">Unassigned</option>
                {demoTeamMembers.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
              </Select>
              <Button className="w-full" onClick={saveAssignment} type="button" variant={assignmentSaved ? "secondary" : "primary"}>
                {assignmentSaved ? <><Check className="size-4" />Assignment saved</> : "Save assignment"}
              </Button>
              <p className="text-center text-[10px] leading-4 text-slate-400">Sample assignment only; live organization members connect in the next stage.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Lead summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-xs"><span className="text-slate-500">Status</span><StatusBadge status={lead.status}>{leadStatusLabels[lead.status]}</StatusBadge></div>
              <div className="flex items-center justify-between text-xs"><span className="text-slate-500">Priority</span><span className="font-medium text-slate-700">{leadPriorityLabels[lead.priority]}</span></div>
              <div className="flex items-center justify-between text-xs"><span className="text-slate-500">Created</span><span className="font-medium text-slate-700">{new Date(lead.createdAt).toLocaleDateString()}</span></div>
              <div className="flex items-center justify-between text-xs"><span className="text-slate-500">Updated</span><span className="font-medium text-slate-700">{new Date(lead.updatedAt).toLocaleDateString()}</span></div>
              {lead.source ? <div className="flex items-center justify-between text-xs"><span className="text-slate-500">Source</span><SubtleBadge>{lead.source}</SubtleBadge></div> : null}
            </CardContent>
          </Card>
        </div>
      </div>
      <p className="text-center text-[11px] text-slate-400">Sample workspace record. Updates are held in browser memory until API integration is enabled.</p>
    </div>
  );
}
