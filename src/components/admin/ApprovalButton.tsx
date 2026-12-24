"use client";

import { useTransition } from "react";
import clsx from "clsx";
import { setApproved } from "@/lib/admin-actions";
import { useI18n } from "@/lib/i18n/client";

export const ApprovalButton = ({ restaurantId, name, live }: { restaurantId: string; name: string; live: boolean }) => {
  const { t } = useI18n();
  const [pending, startTransition] = useTransition();

  const toggle = () => {
    if (live && !window.confirm(t("admin.offlineConfirm", { name }))) return;
    startTransition(async () => {
      await setApproved(restaurantId, !live);
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      className={clsx(
        "rounded-full px-4 py-2 text-sm font-semibold transition-transform active:scale-[0.96] disabled:opacity-60",
        live ? "bg-sand text-ink ring-1 ring-line" : "bg-ink text-paper",
      )}
    >
      {live ? t("admin.takeOffline") : t("admin.approve")}
    </button>
  );
};
