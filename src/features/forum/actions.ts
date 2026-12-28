"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { createAction } from "@/lib/action";
import { UserFacingError } from "@/lib/errors";

import { replySchema, threadSchema } from "./rules";

const roles = ["mahasiswa", "dosen"] as const;

export const createThreadAction = createAction({
  schema: threadSchema,
  roles: [...roles],
  handler: async (input, { supabase, userId }) => {
    const { data, error } = await supabase
      .from("forum_threads")
      .insert({
        class_id: input.classId,
        author_id: userId,
        title: input.title,
        body: input.body,
        meeting_number: input.meetingNumber ?? null,
      })
      .select("id")
      .single();
    if (error) throw error;
    refresh();
    return { id: data.id };
  },
});

export const replyThreadAction = createAction({
  schema: replySchema,
  roles: [...roles],
  handler: async (input, { supabase, userId }) => {
    const { error } = await supabase
      .from("forum_posts")
      .insert({ thread_id: input.threadId, author_id: userId, body: input.body });
    if (error) throw error;
    refresh();
  },
});

export const deleteThreadAction = createAction({
  schema: z.object({ id: z.uuid() }),
  roles: [...roles],
  handler: async ({ id }, { supabase }) => {
    const { data, error } = await supabase.from("forum_threads").delete().eq("id", id).select("id");
    if (error) throw error;
    if (!data.length) throw new UserFacingError("Topik tidak dapat dihapus");
  },
});

export const deletePostAction = createAction({
  schema: z.object({ id: z.uuid() }),
  roles: [...roles],
  handler: async ({ id }, { supabase }) => {
    const { data, error } = await supabase.from("forum_posts").delete().eq("id", id).select("id");
    if (error) throw error;
    if (!data.length) throw new UserFacingError("Balasan tidak dapat dihapus");
    refresh();
  },
});

export const setThreadPinnedAction = createAction({
  schema: z.object({ id: z.uuid(), pinned: z.boolean() }),
  roles: ["dosen"],
  handler: async ({ id, pinned }, { supabase }) => {
    const { data, error } = await supabase
      .from("forum_threads")
      .update({ is_pinned: pinned })
      .eq("id", id)
      .select("id");
    if (error) throw error;
    if (!data.length) throw new UserFacingError("Hanya dosen pengampu yang dapat menyematkan topik");
    refresh();
  },
});

export const markAnswerAction = createAction({
  schema: z.object({ id: z.uuid(), isAnswer: z.boolean() }),
  roles: ["dosen"],
  handler: async ({ id, isAnswer }, { supabase }) => {
    const { data, error } = await supabase
      .from("forum_posts")
      .update({ is_answer: isAnswer })
      .eq("id", id)
      .select("id");
    if (error) throw error;
    if (!data.length) throw new UserFacingError("Hanya dosen pengampu yang dapat menandai jawaban");
    refresh();
  },
});
