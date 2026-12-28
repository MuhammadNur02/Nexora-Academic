"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { createClient } from "@/lib/supabase/client";
import { subscribeWithAuth } from "@/lib/supabase/realtime";
import type { Tables } from "@/types/database.types";

export type NotificationItem = Pick<
  Tables<"notifications">,
  "id" | "type" | "title" | "body" | "link" | "read_at" | "created_at"
>;

export const notificationKeys = {
  all: (userId: string) => ["notifications", userId] as const,
  feed: (userId: string, unreadOnly: boolean) => ["notifications", userId, "feed", unreadOnly] as const,
};

const LIMIT = 20;
const FEED_PAGE = 20;

/**
 * Pusat notifikasi: paginasi keyset (created_at, id) agar notifikasi baru tidak menggeser halaman.
 * Key berawalan `notifications/{userId}` → ikut di-invalidate oleh Realtime & mark-read.
 */
export function useNotificationFeed(userId: string, unreadOnly: boolean) {
  return useInfiniteQuery({
    queryKey: notificationKeys.feed(userId, unreadOnly),
    initialPageParam: null as { createdAt: string; id: string } | null,
    queryFn: async ({ pageParam }): Promise<NotificationItem[]> => {
      let q = createClient()
        .from("notifications")
        .select("id, type, title, body, link, read_at, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(FEED_PAGE);
      if (unreadOnly) q = q.is("read_at", null);
      if (pageParam) {
        q = q.or(
          `created_at.lt."${pageParam.createdAt}",and(created_at.eq."${pageParam.createdAt}",id.lt.${pageParam.id})`,
        );
      }
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
    getNextPageParam: (last) => {
      const tail = last.at(-1);
      return last.length === FEED_PAGE && tail ? { createdAt: tail.created_at, id: tail.id } : null;
    },
  });
}

/** 20 notifikasi terbaru milik user (RLS: own_read) + langganan Realtime INSERT. */
export function useNotifications(userId: string) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: notificationKeys.all(userId),
    queryFn: async (): Promise<NotificationItem[]> => {
      const { data, error } = await createClient()
        .from("notifications")
        .select("id, type, title, body, link, read_at, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(LIMIT);
      if (error) throw error;
      return data;
    },
  });

  useEffect(
    () =>
      subscribeWithAuth((supabase) =>
        supabase
          .channel(`notifications:${userId}`)
          .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
            () => void queryClient.invalidateQueries({ queryKey: notificationKeys.all(userId) }),
          ),
      ),
    [queryClient, userId],
  );

  return query;
}

/** Tandai dibaca: satu id, atau semua yang belum dibaca bila `ids` kosong. Optimistic. */
export function useMarkNotificationsRead(userId: string) {
  const queryClient = useQueryClient();
  const key = notificationKeys.all(userId);

  return useMutation({
    mutationFn: async (ids: string[] | "all") => {
      let q = createClient()
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("user_id", userId)
        .is("read_at", null);
      if (ids !== "all") q = q.in("id", ids);
      const { error } = await q;
      if (error) throw error;
    },
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<NotificationItem[]>(key);
      const now = new Date().toISOString();
      queryClient.setQueryData<NotificationItem[]>(key, (list) =>
        list?.map((n) =>
          n.read_at === null && (ids === "all" || ids.includes(n.id)) ? { ...n, read_at: now } : n,
        ),
      );
      return { previous };
    },
    onError: (_err, _ids, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(key, ctx.previous);
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: key }),
  });
}
