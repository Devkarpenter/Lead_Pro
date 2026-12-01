"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { useDispatch } from "react-redux";
import { z } from "zod";

import { addLead, updateLead } from "../../store/leads-slice";
import type { AppDispatch } from "../../store";
import { useToast } from "../common/toast-provider";
import {
  leadPriorities,
  leadStatuses,
  type Lead,
} from "../../types/lead";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { FormField, Input, Select } from "../ui/form-field";

const leadFormSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required.").max(100),
  lastName: z.string().trim().min(1, "Last name is required.").max(100),
  email: z
    .string()
    .trim()
    .pipe(z.union([z.literal(""), z.email("Enter a valid email address.")])),
  phone: z.string().trim().max(50),
  company: z.string().trim().max(200),
  designation: z.string().trim().max(120),
  city: z.string().trim().max(120),
  state: z.string().trim().max(120),
  country: z.string().trim().max(120),
  source: z.string().trim().max(100),
  status: z.enum(leadStatuses),
  priority: z.enum(leadPriorities),
});

type LeadFormValues = z.infer<typeof leadFormSchema>;

const fields: Array<{
  name: "email" | "phone" | "company" | "designation" | "city" | "state" | "country" | "source";
  label: string;
  placeholder: string;
}> = [
  { name: "email", label: "Email address", placeholder: "name@company.com" },
  { name: "phone", label: "Phone number", placeholder: "+1 (555) 000-0000" },
  { name: "company", label: "Company", placeholder: "Company name" },
  { name: "designation", label: "Job title", placeholder: "e.g. Sales Director" },
  { name: "city", label: "City", placeholder: "City" },
  { name: "state", label: "State / region", placeholder: "State or region" },
  { name: "country", label: "Country", placeholder: "Country" },
  { name: "source", label: "Lead source", placeholder: "e.g. Website, referral" },
];

export function LeadForm({ lead }: { lead?: Lead }) {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const toast = useToast();
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
  } = useForm<LeadFormValues>({
    resolver: zodResolver(leadFormSchema),
    defaultValues: {
      firstName: lead?.firstName ?? "",
      lastName: lead?.lastName ?? "",
      email: lead?.email ?? "",
      phone: lead?.phone ?? "",
      company: lead?.company ?? "",
      designation: lead?.designation ?? "",
      city: lead?.city ?? "",
      state: lead?.state ?? "",
      country: lead?.country ?? "",
      source: lead?.source ?? "",
      status: lead?.status ?? "NEW",
      priority: lead?.priority ?? "MEDIUM",
    },
  });

  function submit(values: LeadFormValues) {
    const now = new Date().toISOString();
    const nextLead: Lead = {
      id: lead?.id ?? crypto.randomUUID(),
      firstName: values.firstName,
      lastName: values.lastName,
      email: values.email || null,
      phone: values.phone || null,
      company: values.company || null,
      designation: values.designation || null,
      city: values.city || null,
      state: values.state || null,
      country: values.country || null,
      source: values.source || null,
      status: values.status,
      priority: values.priority,
      assignedToUserId: lead?.assignedToUserId ?? null,
      createdAt: lead?.createdAt ?? now,
      updatedAt: now,
    };

    if (lead) dispatch(updateLead(nextLead));
    else dispatch(addLead(nextLead));
    toast({
      title: lead ? "Lead updated" : "Lead created",
      description: "This sample record is stored in browser memory.",
    });
    router.push(`/leads/${nextLead.id}`);
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit(submit)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800" href="/leads">
            <ArrowLeft className="size-3.5" />
            Back to leads
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{lead ? "Edit lead" : "Add a lead"}</h1>
          <p className="mt-1 text-sm text-slate-500">{lead ? "Update the contact details and pipeline status." : "Add a new contact to your sales pipeline."}</p>
        </div>
        <div className="flex gap-2">
          <Link className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50" href="/leads">Cancel</Link>
          <Button disabled={isSubmitting} type="submit">
            <Save className="size-4" />
            {lead ? "Save changes" : "Create lead"}
          </Button>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,.8fr)]">
        <Card>
          <CardHeader className="pb-3">
            <div>
              <CardTitle>Contact information</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Basic details to help your team identify this lead.</p>
            </div>
          </CardHeader>
          <CardContent className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            <FormField error={errors.firstName?.message} label="First name">
              <Input autoComplete="given-name" placeholder="First name" {...register("firstName")} />
            </FormField>
            <FormField error={errors.lastName?.message} label="Last name">
              <Input autoComplete="family-name" placeholder="Last name" {...register("lastName")} />
            </FormField>
            {fields.map((field) => (
              <FormField error={errors[field.name]?.message} key={field.name} label={field.label}>
                <Input
                  autoComplete={field.name === "email" ? "email" : field.name === "phone" ? "tel" : "off"}
                  placeholder={field.placeholder}
                  type={field.name === "email" ? "email" : "text"}
                  {...register(field.name)}
                />
              </FormField>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div>
              <CardTitle>Pipeline details</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Keep the lead&apos;s current qualification in view.</p>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField label="Status">
              <Select {...register("status")}>
                {leadStatuses.map((status) => <option key={status} value={status}>{status.charAt(0) + status.slice(1).toLowerCase()}</option>)}
              </Select>
            </FormField>
            <FormField label="Priority">
              <Select {...register("priority")}>
                {leadPriorities.map((priority) => <option key={priority} value={priority}>{priority.charAt(0) + priority.slice(1).toLowerCase()}</option>)}
              </Select>
            </FormField>
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
              <p className="text-xs font-semibold text-indigo-900">Sample workspace</p>
              <p className="mt-1.5 text-xs leading-5 text-indigo-800/80">
                Changes in this stage are held in browser memory. Organization API persistence is wired in the next stage.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
