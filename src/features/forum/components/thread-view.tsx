import { RiArrowLeftLine, RiCheckboxCircleFill, RiPushpinFill } from "@remixicon/react";
import { cn } from "cn";
import Link from "next/link";

import { Markdown } from "@/components/shared/markdown";
import { Pill } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { formatDateTime } from "@/lib/format";

import type { PostItem, ThreadItem } from "../queries";
import { PostActions, ThreadActions } from "./forum-actions";
import { ReplyComposer } from "./reply-composer";

type Viewer = { id: string; isLecturer: boolean };

function Byline({
  name,
  role,
  at,
  avatarUrl,
}: {
  name: string;
  role: string;
  at: string;
  avatarUrl: string | null;
}) {
  return (
    <div className="flex items-center gap-3">
      <UserAvatar name={name} src={avatarUrl} />
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 text-[14px] font-semibold">
          {name}
          {role === "dosen" && <Pill tone="brand" label="Dosen" />}
        </p>
        <p className="text-[12px] text-muted-foreground">{formatDateTime(at)}</p>
      </div>
    </div>
  );
}

/** Topik + balasan + form balas. Hak aksi dihitung di sini; RLS tetap penjaga akhir. */
export function ThreadView({
  thread,
  posts,
  viewer,
  basePath,
  titleAs: Title = "h2",
}: {
  thread: ThreadItem;
  posts: PostItem[];
  viewer: Viewer;
  basePath: string;
  /** "h1" bila halaman tidak punya judul layout (sisi mahasiswa); dosen memakai h1 dari layout kelas. */
  titleAs?: "h1" | "h2";
}) {
  return (
    <div className="space-y-6">
      <Link
        href={basePath}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <RiArrowLeftLine size={16} aria-hidden />
        Semua diskusi
      </Link>

      <article className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {thread.isPinned && <RiPushpinFill size={18} aria-label="Disematkan" className="text-brand" />}
              {thread.meetingNumber && <Pill tone="neutral" label={`Pertemuan ${thread.meetingNumber}`} />}
              {thread.hasAnswer && <Pill tone="success" icon={RiCheckboxCircleFill} label="Terjawab" />}
            </div>
            <Title className="text-2xl font-semibold">{thread.title}</Title>
          </div>
          <ThreadActions
            threadId={thread.id}
            basePath={basePath}
            isPinned={thread.isPinned}
            canPin={viewer.isLecturer}
            canDelete={viewer.isLecturer || viewer.id === thread.author.id}
          />
        </div>
        <Byline
          name={thread.author.name}
          role={thread.author.role}
          at={thread.createdAt}
          avatarUrl={thread.author.avatarUrl}
        />
        <Markdown className="text-[15px]">{thread.body}</Markdown>
      </article>

      <section aria-labelledby="balasan" className="space-y-3">
        <h2 id="balasan" className="text-[17px] font-semibold">
          {posts.length} balasan
        </h2>
        <ol className="space-y-3">
          {posts.map((p) => (
            <li
              key={p.id}
              className={cn(
                "space-y-3 rounded-3xl border bg-card p-5 shadow-card",
                p.isAnswer ? "border-success bg-success-soft" : "border-border",
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <Byline
                  name={p.author.name}
                  role={p.author.role}
                  at={p.createdAt}
                  avatarUrl={p.author.avatarUrl}
                />
                <div className="flex items-center gap-2">
                  {p.isAnswer && <Pill tone="success" icon={RiCheckboxCircleFill} label="Jawaban dosen" />}
                  <PostActions
                    postId={p.id}
                    isAnswer={p.isAnswer}
                    canMark={viewer.isLecturer}
                    canDelete={viewer.isLecturer || viewer.id === p.author.id}
                  />
                </div>
              </div>
              <Markdown className="text-[14px]">{p.body}</Markdown>
            </li>
          ))}
        </ol>
        <ReplyComposer threadId={thread.id} />
      </section>
    </div>
  );
}
