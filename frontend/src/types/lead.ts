export const leadStatuses = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "CONVERTED",
  "LOST",
] as const;

export const leadPriorities = ["LOW", "MEDIUM", "HIGH"] as const;

export type LeadStatus = (typeof leadStatuses)[number];
export type LeadPriority = (typeof leadPriorities)[number];

export interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  designation: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  source: string | null;
  status: LeadStatus;
  priority: LeadPriority;
  assignedToUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TeamMember {
  id: string;
  name: string;
  initials: string;
  color: string;
}

export const demoTeamMembers: TeamMember[] = [
  { id: "5bb2a46f-851e-4e31-bd49-23c2e5e6e9a1", name: "Olivia Chen", initials: "OC", color: "bg-violet-100 text-violet-700" },
  { id: "f24a98c5-86da-4492-ae34-6b821e1ce58a", name: "Marcus Lee", initials: "ML", color: "bg-blue-100 text-blue-700" },
  { id: "e50c73aa-4515-4c66-97bc-a0342f52a74f", name: "Ava Patel", initials: "AP", color: "bg-amber-100 text-amber-700" },
  { id: "478a3897-6788-4a56-8e65-3d5ef2fef723", name: "Noah Williams", initials: "NW", color: "bg-emerald-100 text-emerald-700" },
];

export const leadStatusLabels: Record<LeadStatus, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  QUALIFIED: "Qualified",
  CONVERTED: "Converted",
  LOST: "Lost",
};

export const leadPriorityLabels: Record<LeadPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};
