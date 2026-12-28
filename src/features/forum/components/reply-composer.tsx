"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { MarkdownEditor } from "@/components/shared/markdown-editor";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";

import { replyThreadAction } from "../actions";

export function ReplyComposer({ threadId }: { threadId: string }) {
  const [body, setBody] = useState("");
  const [error, setError] = useState<string[] | undefined>();
  const [pending, startTransition] = useTransition();

  return (
    <form
      noValidate
      className="space-y-3 rounded-3xl border border-border bg-card p-5 shadow-card"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const r = await replyThreadAction({ threadId, body });
          if (!r.ok) {
            setError(r.fieldErrors?.body);
            if (!r.fieldErrors) toast.error(r.error);
            return;
          }
          setBody("");
          setError(undefined);
          toast.success("Balasan terkirim");
        });
      }}
    >
      <Field data-invalid={Boolean(error) || undefined}>
        <FieldLabel htmlFor="reply-body">Tulis balasan</FieldLabel>
        <MarkdownEditor
          id="reply-body"
          value={body}
          onChange={setBody}
          rows={4}
          maxLength={5000}
          invalid={Boolean(error)}
        />
        <FieldError errors={error?.map((message) => ({ message }))} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" loading={pending}>
          Kirim balasan
        </Button>
      </div>
    </form>
  );
}
