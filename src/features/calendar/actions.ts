"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { createAction } from "@/lib/action";
import { UserFacingError } from "@/lib/errors";

import { eventSchema } from "./rules";

export const createEventAction = createAction({
  schema: eventSchema,
  roles: ["admin"],
  handler: async (input, { supabase, userId }) => {
    const { error } = await supabase.from("calendar_events").insert({
      title: input.title,
      description: input.description,
      category: input.category,
      starts_on: input.startsOn,
      ends_on: input.endsOn,
      created_by: userId,
    });
    if (error) throw error;
    refresh();
  },
});

export const deleteEventAction = createAction({
  schema: z.object({ id: z.uuid() }),
  roles: ["admin"],
  handler: async ({ id }, { supabase }) => {
    const { data, error } = await supabase.from("calendar_events").delete().eq("id", id).select("id");
    if (error) throw error;
    if (!data.length) throw new UserFacingError("Acara tidak ditemukan");
    refresh();
  },
});
