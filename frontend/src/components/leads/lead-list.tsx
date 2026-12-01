"use client";

import {
  ArrowDown,
  ArrowDownUp,
  ArrowUp,
  Download,
  Filter,
  Plus,
  Search,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useSelector } from "react-redux";

import { StatusBadge, PriorityBadge, SubtleBadge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { FormField, Input, Select } from "../ui/form-field";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import type { RootState } from "../../store";
import {
  demoTeamMembers,
  leadPriorities,
  leadPriorityLabels,
  leadStatuses,
  leadStatusLabels,
  type Lead,
} from "../../types/lead";

type SortKey = "name" | "company" | "createdAt";

function initials(lead: Lead) {
  return `${lead.firstName.charAt(0)}${lead.lastName.charAt(0)}`.toUpperCase();
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

function exportLeads(leads: Lead[]) {
  const headers = ["firstName", "lastName", "email", "phone", "company", "designation", "city", "state", "country", "source", "status", "priority"];
  const escape = (value: string | null) => `"${(value ?? "").replaceAll('"', '""')}"`;
  const csv = [
    headers.join(","),
    ...leads.map((lead) =>
      headers
        .map((header) => escape(lead[header as keyof Lead]?.toString() ?? null))
        .join(","),
    ),
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "leads-preview.csv";
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function LeadList({ initialQuery = "" }: { initialQuery?: string }) {
  const leads = useSelector((state: RootState) => state.leads);
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [source, setSource] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("createdAt");
  const [ascending, setAscending] = useState(false);

  const sources = useMemo(
    () => [...new Set(leads.flatMap((lead) => (lead.source ? [lead.source] : [])))].sort(),
    [leads],
  );
  const filteredLeads = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return leads
      .filter((lead) => {
        const searchable = [
          lead.firstName,
          lead.lastName,
          lead.email,
          lead.company,
          lead.city,
          lead.source,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return (
          (!normalizedQuery || searchable.includes(normalizedQuery)) &&
          (!status || lead.status === status) &&
          (!priority || lead.priority === priority) &&
          (!source || lead.source === source)
        );
      })
      .sort((left, right) => {
        const comparison =
          sortKey === "name"
            ? `${left.firstName} ${left.lastName}`.localeCompare(`${right.firstName} ${right.lastName}`)
            : sortKey === "company"
              ? (left.company ?? "").localeCompare(right.company ?? "")
              : left.createdAt.localeCompare(right.createdAt);
        return ascending ? comparison : -comparison;
      });
  }, [ascending, leads, priority, query, sortKey, source, status]);

  function toggleSort(nextKey: SortKey) {
    if (sortKey === nextKey) setAscending((value) => !value);
    else {
      setSortKey(nextKey);
      setAscending(true);
    }
  }

  function sortIcon(field: SortKey) {
    if (field !== sortKey) return <ArrowDownUp className="size-3.5 text-slate-400" />;
    return ascending ? <ArrowUp className="size-3.5 text-indigo-600" /> : <ArrowDown className="size-3.5 text-indigo-600" />;
  }

  const hasFilters = Boolean(query || status || priority || source);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
            <span className="size-1.5 rounded-full bg-indigo-500" />
            Sample workspace
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Leads</h1>
          <p className="mt-1.5 text-sm text-slate-500">Manage your pipeline and build better customer relationships.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50" href="/leads/import">
            <Upload className="size-4 text-slate-500" />
            Import CSV
          </Link>
          <Button variant="outline" className="bg-white" onClick={() => exportLeads(filteredLeads)}>
            <Download className="size-4 text-slate-500" />
            Export
          </Button>
          <Link className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700" href="/leads/new">
            <Plus className="size-4" />
            Add lead
          </Link>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[235px_minmax(0,1fr)]">
        <aside>
          <Card className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Filter className="size-4 text-slate-500" />
                Filters
              </h2>
              {hasFilters ? (
                <button
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                  onClick={() => { setQuery(""); setStatus(""); setPriority(""); setSource(""); }}
                  type="button"
                >
                  Reset
                </button>
              ) : null}
            </div>
            <div className="mt-5 space-y-4">
              <FormField label="Status">
                <Select aria-label="Filter by status" onChange={(event) => setStatus(event.target.value)} value={status}>
                  <option value="">All statuses</option>
                  {leadStatuses.map((value) => <option key={value} value={value}>{leadStatusLabels[value]}</option>)}
                </Select>
              </FormField>
              <FormField label="Priority">
                <Select aria-label="Filter by priority" onChange={(event) => setPriority(event.target.value)} value={priority}>
                  <option value="">All priorities</option>
                  {leadPriorities.map((value) => <option key={value} value={value}>{leadPriorityLabels[value]}</option>)}
                </Select>
              </FormField>
              <FormField label="Source">
                <Select aria-label="Filter by source" onChange={(event) => setSource(event.target.value)} value={source}>
                  <option value="">All sources</option>
                  {sources.map((value) => <option key={value} value={value}>{value}</option>)}
                </Select>
              </FormField>
            </div>
            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-[11px] leading-5 text-slate-500">Filters update the sample lead list instantly.</p>
            </div>
          </Card>
        </aside>

        <Card className="min-w-0 overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              aria-label="Search leads"
              className="pl-9"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, company, email..."
              value={query}
            />
          </div>
          </div>

        <div className="overflow-x-auto">
          <Table className="min-w-[920px]">
            <TableHeader>
              <TableRow className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                <TableHead className="px-5">
                  <button className="inline-flex items-center gap-1.5 hover:text-slate-700" onClick={() => toggleSort("name")} type="button">Lead {sortIcon("name")}</button>
                </TableHead>
                <TableHead>
                  <button className="inline-flex items-center gap-1.5 hover:text-slate-700" onClick={() => toggleSort("company")} type="button">Company {sortIcon("company")}</button>
                </TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Assignee</TableHead>
                <TableHead>
                  <button className="inline-flex items-center gap-1.5 hover:text-slate-700" onClick={() => toggleSort("createdAt")} type="button">Created {sortIcon("createdAt")}</button>
                </TableHead>
                <TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLeads.map((lead) => {
                const assignee = demoTeamMembers.find((member) => member.id === lead.assignedToUserId);
                return (
                  <TableRow className="group hover:bg-slate-50/70" key={lead.id}>
                    <TableCell className="px-5">
                      <Link className="flex items-center gap-3" href={`/leads/${lead.id}`}>
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[11px] font-bold text-indigo-700">{initials(lead)}</span>
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-semibold text-slate-900 group-hover:text-indigo-700">{lead.firstName} {lead.lastName}</span>
                          <span className="mt-0.5 block truncate text-[11px] text-slate-500">{lead.email ?? "No email address"}</span>
                        </span>
                      </Link>
                    </TableCell>
                    <TableCell>
                      <p className="text-xs font-medium text-slate-700">{lead.company ?? "—"}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{lead.designation ?? "—"}</p>
                    </TableCell>
                    <TableCell><StatusBadge status={lead.status}>{leadStatusLabels[lead.status]}</StatusBadge></TableCell>
                    <TableCell><PriorityBadge priority={lead.priority} /></TableCell>
                    <TableCell>{lead.source ? <SubtleBadge>{lead.source}</SubtleBadge> : <span className="text-xs text-slate-400">—</span>}</TableCell>
                    <TableCell>
                      {assignee ? (
                        <span className="flex items-center gap-2">
                          <span className={`flex size-7 items-center justify-center rounded-full text-[9px] font-bold ${assignee.color}`}>{assignee.initials}</span>
                          <span className="text-xs text-slate-600">{assignee.name}</span>
                        </span>
                      ) : <span className="text-xs text-slate-400">Unassigned</span>}
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">{formatDate(lead.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Link aria-label={`View ${lead.firstName} ${lead.lastName}`} className="rounded-lg p-2 text-slate-400 opacity-0 transition hover:bg-white hover:text-indigo-600 group-hover:opacity-100" href={`/leads/${lead.id}`}>
                        <ArrowDownUp className="size-4 rotate-[-45deg]" />
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {!filteredLeads.length ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><Search className="size-5" /></div>
              <h2 className="mt-4 text-sm font-semibold text-slate-900">No leads found</h2>
              <p className="mt-1 text-xs text-slate-500">Try changing your search or filters.</p>
              {hasFilters ? <Button className="mt-4" size="sm" variant="outline" onClick={() => { setQuery(""); setStatus(""); setPriority(""); setSource(""); }}>Clear filters</Button> : null}
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>Showing <strong className="font-semibold text-slate-700">{filteredLeads.length}</strong> of <strong className="font-semibold text-slate-700">{leads.length}</strong> leads</span>
          <div className="flex items-center gap-2">
            <Button disabled size="sm" variant="outline">Previous</Button>
            <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-50 text-xs font-semibold text-indigo-700">1</span>
            <Button disabled size="sm" variant="outline">Next</Button>
          </div>
        </div>
        </Card>
      </div>
      <p className="text-center text-[11px] text-slate-400">This is sample workspace data. Live lead records will connect to your organization in the next stage.</p>
    </div>
  );
}
