import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import { demoLeads } from "../data/demo-leads";
import type { Lead } from "../types/lead";

const leadsSlice = createSlice({
  name: "leads",
  initialState: demoLeads,
  reducers: {
    addLead(state, action: PayloadAction<Lead>) {
      state.unshift(action.payload);
    },
    updateLead(state, action: PayloadAction<Lead>) {
      const index = state.findIndex((lead) => lead.id === action.payload.id);
      if (index >= 0) state[index] = action.payload;
    },
    removeLead(state, action: PayloadAction<string>) {
      return state.filter((lead) => lead.id !== action.payload);
    },
    assignLead(
      state,
      action: PayloadAction<{ leadId: string; userId: string | null }>,
    ) {
      const lead = state.find((item) => item.id === action.payload.leadId);
      if (lead) {
        lead.assignedToUserId = action.payload.userId;
        lead.updatedAt = new Date().toISOString();
      }
    },
  },
});

export const { addLead, updateLead, removeLead, assignLead } = leadsSlice.actions;
export default leadsSlice.reducer;
