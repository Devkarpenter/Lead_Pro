"use client";

import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  CheckCircle2,
  CircleDot,
  Clock3,
  Plus,
  Target,
  UsersRound,
} from "lucide-react";
import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import { useSelector } from "react-redux";

import { LeadTrendChart } from "../../../components/dashboard/lead-trend-chart";
import { StatusBadge } from "../../../components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../../../components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../../components/ui/table";
import { demoTeamMembers } from "../../../types/lead";
import type { RootState } from "../../../store";

const activities = [
  { initials: "OC", color: "bg-violet-100 text-violet-700", text: "Olivia Chen", action: "qualified Sophie Turner", time: "12 min ago" },
  { initials: "ML", color: "bg-blue-100 text-blue-700", text: "Marcus Lee", action: "logged a call with Daniel Kim", time: "48 min ago" },
  { initials: "AP", color: "bg-amber-100 text-amber-700", text: "Ava Patel", action: "added Amara Johnson", time: "2 hours ago" },
  { initials: "NW", color: "bg-emerald-100 text-emerald-700", text: "Noah Williams", action: "sent a follow-up to Priya Shah", time: "Yesterday" },
];

const campaigns = [
  { name: "Spring product launch", channel: "Email", leads: 128, progress: 74, color: "bg-indigo-500" },
  { name: "Partner referral program", channel: "Referral", leads: 86, progress: 58, color: "bg-teal-500" },
  { name: "Growth leaders webinar", channel: "Event", leads: 54, progress: 39, color: "bg-amber-500" },
];

function MetricCard({
  label,
  value,
  change,
  tone,
  icon: Icon,
}: {
  label: string;
  value: string;
  change: string;
  tone: "indigo" | "teal" | "amber" | "rose";
  icon: typeof UsersRound;
}) {
  const styles = {
    indigo: "bg-indigo-50 text-indigo-600",
    teal: "bg-teal-50 text-teal-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
  };
  return (
    <Card className="min-w-0">
      <CardContent className="p-5 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
            <p className="mt-2 flex items-center gap-1 text-[11px] font-medium text-emerald-600">
              <ArrowUpRight className="size-3.5" />
              {change}
              <span className="font-normal text-slate-400">vs last month</span>
            </p>
          </div>
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${styles[tone]}`}>
            <Icon className="size-[18px]" />
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { user } = useUser();
  const leads = useSelector((state: RootState) => state.leads);
  const total = leads.length;
  const fresh = leads.filter((lead) => lead.status === "NEW").length;
  const active = leads.filter((lead) => ["CONTACTED", "QUALIFIED"].includes(lead.status)).length;
  const converted = leads.filter((lead) => lead.status === "CONVERTED").length;
  const conversionRate = total ? Math.round((converted / total) * 100) : 0;
  const recentLeads = [...leads].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4);

  return (
    <div className="space-y-7">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
            <span className="size-1.5 rounded-full bg-indigo-500" />
            Sample workspace
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">
            Welcome back, {user?.firstName ?? "there"}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Here&apos;s what&apos;s happening with your leads today.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700">
            <Clock3 className="size-4 text-slate-500" />
            Last 30 days
          </span>
          <Link
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700"
            href="/leads/new"
          >
            <Plus className="size-4" />
            Add lead
          </Link>
        </div>
      </section>

      <section aria-label="Lead metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Total leads" value={total.toLocaleString()} change="+12.8%" tone="indigo" icon={UsersRound} />
        <MetricCard label="New leads" value={fresh.toLocaleString()} change="+8.2%" tone="teal" icon={CircleDot} />
        <MetricCard label="Active leads" value={active.toLocaleString()} change="+4.6%" tone="amber" icon={BriefcaseBusiness} />
        <MetricCard label="Converted" value={converted.toLocaleString()} change="+16.3%" tone="rose" icon={CheckCircle2} />
        <Card className="min-w-0 bg-slate-900 text-white">
          <CardContent className="p-5 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-300">Conversion rate</p>
                <p className="mt-3 text-2xl font-bold tracking-tight">{conversionRate}%</p>
                <p className="mt-2 flex items-center gap-1 text-[11px] font-medium text-teal-300">
                  <ArrowUpRight className="size-3.5" />
                  +2.4%
                  <span className="font-normal text-slate-400">vs last month</span>
                </p>
              </div>
              <span className="flex size-10 items-center justify-center rounded-xl bg-white/10 text-teal-200">
                <Target className="size-[18px]" />
              </span>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(310px,1fr)]">
        <Card>
          <CardHeader className="pb-0">
            <div>
              <CardTitle>Lead activity</CardTitle>
              <p className="mt-1 text-xs text-slate-500">New and converted leads over time</p>
            </div>
            <span className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-slate-600">
              Jan — Jun
            </span>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="mb-2 flex items-center gap-5 text-[11px] text-slate-500">
              <span className="flex items-center gap-2"><i className="size-2 rounded-full bg-indigo-500" />New leads</span>
              <span className="flex items-center gap-2"><i className="size-2 rounded-full bg-teal-500" />Converted</span>
            </div>
            <LeadTrendChart />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-0">
            <div>
              <CardTitle>Recent activity</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Latest updates from your team</p>
            </div>
            <span className="text-xs font-medium text-slate-400">Latest</span>
          </CardHeader>
          <CardContent className="pt-4">
            <ol className="space-y-5">
              {activities.map((activity, index) => (
                <li className="relative flex gap-3" key={activity.text}>
                  {index < activities.length - 1 ? (
                    <span className="absolute bottom-[-18px] left-[17px] top-9 w-px bg-slate-100" />
                  ) : null}
                  <span className={`z-10 flex size-[35px] shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${activity.color}`}>
                    {activity.initials}
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <p className="text-xs leading-5 text-slate-700">
                      <span className="font-semibold text-slate-900">{activity.text}</span>{" "}
                      {activity.action}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">{activity.time}</p>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <div>
              <CardTitle>Recent leads</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Keep track of your latest opportunities</p>
            </div>
            <Link className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700" href="/leads">
              View leads <ArrowRight className="size-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="px-0 pb-2 sm:px-0">
            {recentLeads.length ? (
              <div className="divide-y divide-slate-100">
                {recentLeads.map((lead) => (
                  <Link className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50 sm:px-6" href={`/leads/${lead.id}`} key={lead.id}>
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">
                        {lead.firstName[0]}{lead.lastName[0]}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900">{lead.firstName} {lead.lastName}</p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">{lead.company ?? "No company"}</p>
                      </div>
                    </div>
                    <StatusBadge status={lead.status}>{lead.status.charAt(0) + lead.status.slice(1).toLowerCase()}</StatusBadge>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="px-6 py-10 text-center text-sm text-slate-500">No leads yet. Add a lead to get started.</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div>
              <CardTitle>Campaign performance</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Leads generated by your top campaigns</p>
            </div>
            <BriefcaseBusiness className="size-4 text-slate-400" />
          </CardHeader>
          <CardContent className="space-y-5">
            {campaigns.map((campaign) => (
              <div key={campaign.name}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800">{campaign.name}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">{campaign.channel}</p>
                  </div>
                  <p className="shrink-0 text-xs font-semibold text-slate-700">{campaign.leads} leads</p>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${campaign.color}`} style={{ width: `${campaign.progress}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader className="pb-3">
          <div>
            <CardTitle>Employee performance</CardTitle>
            <p className="mt-1 text-xs text-slate-500">Lead ownership and conversion by team member</p>
          </div>
          <span className="text-xs font-medium text-slate-400">This month</span>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table className="min-w-[560px]">
            <TableHeader className="bg-white">
              <TableRow className="border-b border-slate-100 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                <TableHead className="px-0 pb-3">Team member</TableHead>
                <TableHead className="px-0 pb-3">Assigned leads</TableHead>
                <TableHead className="px-0 pb-3">Converted</TableHead>
                <TableHead className="px-0 pb-3">Conversion rate</TableHead>
                <TableHead className="px-0 pb-3 text-right">Performance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {demoTeamMembers.map((member, index) => {
                const assigned = leads.filter((lead) => lead.assignedToUserId === member.id);
                const wins = assigned.filter((lead) => lead.status === "CONVERTED").length;
                const rate = assigned.length ? Math.round((wins / assigned.length) * 100) : 0;
                return (
                  <TableRow className="text-xs" key={member.id}>
                    <TableCell className="px-0 py-3.5">
                      <span className="flex items-center gap-2.5">
                        <span className={`flex size-8 items-center justify-center rounded-full text-[10px] font-bold ${member.color}`}>{member.initials}</span>
                        <span className="font-semibold text-slate-800">{member.name}</span>
                      </span>
                    </TableCell>
                    <TableCell className="px-0 py-3.5 text-slate-600">{assigned.length}</TableCell>
                    <TableCell className="px-0 py-3.5 text-slate-600">{wins}</TableCell>
                    <TableCell className="px-0 py-3.5 text-slate-600">{rate}%</TableCell>
                    <TableCell className="px-0 py-3.5 text-right">
                      <span className={`inline-flex items-center gap-1 font-semibold ${index === 0 ? "text-emerald-600" : "text-slate-500"}`}>
                        {index === 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                        {index === 0 ? "+12%" : `${Math.max(3, 9 - index * 2)}%`}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
