"use client";

import { RiFileAddLine } from "@remixicon/react";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { startKrsAction } from "../actions";

export function StartKrsButton() {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="lg"
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          const res = await startKrsAction({});
          if (!res.ok) toast.error(res.error);
        })
      }
    >
      <RiFileAddLine aria-hidden />
      Mulai isi KRS
    </Button>
  );
}
