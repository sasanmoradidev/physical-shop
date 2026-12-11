"use client";

import { useTransition } from "react";
import { deleteUser } from "@/app/admin/users/actions";
import { Button } from "@/components/ui/button";
import { Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";

type Props = {
  userId: string;
  userName: string;
  isSelf: boolean;
};

export function UserRowActions({ userId, userName, isSelf }: Props) {
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (!window.confirm(`آیا از حذف کامل کاربر «${userName}» مطمئن هستید؟`)) return;

    startTransition(async () => {
      const result = await deleteUser(userId);
      if (result.success) toast.success(result.message);
      else toast.error(result.message || "خطا در حذف کاربر.");
    });
  };

  return (
    <Button
      type="button"
      onClick={handleDelete}
      variant="destructive"
      disabled={isSelf || isPending}
      className="rounded-xl h-9 w-9 flex items-center justify-center p-0"
      aria-label="حذف کاربر"
      title="حذف کاربر"
    >
      {isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Trash2 className="h-4 w-4" />
      )}
    </Button>
  );
}