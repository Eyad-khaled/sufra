"use client";

import { useState, useTransition } from "react";
import clsx from "clsx";
import type { StaffSnapshot } from "@/app/api/staff/live/route";
import { Sheet } from "@/components/ui/Sheet";
import type { Role } from "@/lib/auth/session";
import { I18nProvider, useI18n } from "@/lib/i18n/client";
import type { Order } from "@/lib/menu/types";
import type { Locale } from "@/lib/money";
import { resolveRequest, setOrderStatus, settleTable } from "@/lib/staff-actions";
import { StaffBar } from "./StaffBar";
import { useNow, useStaffLive } from "./use-staff-live";

type FloorViewProps = { locale: Locale; arabicDigits: boolean; restaurantName: string; role: Role; device: boolean; initial: StaffSnapshot };

export const FloorView = (props: FloorViewProps) => (
  <I18nProvider locale={props.locale} arabicDigits={props.arabicDigits}>
    <Floor {...props} />
  </I18nProvider>
);

type TableState = "free" | "eating" | "ready" | "needs" | "bill";

const STATE_STYLE: Record<TableState, string> = {
  free: "bg-cream text-stone ring-1 ring-line",
  eating: "bg-sand text-ink",
  ready: "bg-olive text-cream",
  needs: "bg-saffron text-ink",
  bill: "bg-ember text-cream",
};

const Floor = ({ restaurantName, role, device, initial }: FloorViewProps) => {
  const { t, num, money, pick, dir, time } = useI18n();
  const { snapshot, setSnapshot, refresh, status } = useStaffLive(initial);
  const [openTable, setOpenTable] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const now = useNow(15_000);

  const ordersFor = (tableId: string) => snapshot.orders.filter((order) => order.tableId === tableId);
  const requestsFor = (tableId: string) => snapshot.requests.filter((request) => request.tableId === tableId);

  const stateOf = (tableId: string): TableState => {
    const requests = requestsFor(tableId);
    const orders = ordersFor(tableId);
    if (requests.some((request) => request.kind === "bill")) return "bill";
    if (requests.length > 0) return "needs";
    if (orders.some((order) => order.status === "ready")) return "ready";
    if (orders.length > 0) return "eating";
    return "free";
  };

  const run = (optimistic: (current: StaffSnapshot) => StaffSnapshot, action: () => Promise<{ ok: boolean }>) => {
    setSnapshot(optimistic);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) await refresh();
    });
  };

  const serve = (order: Order) =>
    run(
      (current) => ({ ...current, orders: current.orders.map((o) => (o.id === order.id ? { ...o, status: "served" } : o)) }),
      () => setOrderStatus(order.id, "served"),
    );

  const done = (requestId: string) =>
    run((current) => ({ ...current, requests: current.requests.filter((r) => r.id !== requestId) }), () => resolveRequest(requestId));

  const settle = (tableId: string) =>
    run(
      (current) => ({
        ...current,
        orders: current.orders.filter((o) => !(o.tableId === tableId && o.status === "served")),
        requests: current.requests.filter((r) => !(r.tableId === tableId && r.kind === "bill")),
      }),
      () => settleTable(tableId),
    );

  const minutesAgo = (at: number) => t("common.minutes", { n: num(Math.max(0, Math.floor((now - at) / 60_000))) });

  type Task = { key: string; at: number; tableId: string; tableLabel: string; title: string; tone: TableState; action: () => void; actionLabel: string };
  const tasks: Task[] = [
    ...snapshot.requests.map((request) => ({
      key: request.id,
      at: request.createdAt,
      tableId: request.tableId,
      tableLabel: request.tableLabel,
      title: request.kind === "bill" ? t("floor.wantsBill") : t("floor.wantsWaiter"),
      tone: (request.kind === "bill" ? "bill" : "needs") as TableState,
      action: request.kind === "bill" ? () => setOpenTable(request.tableId) : () => done(request.id),
      actionLabel: request.kind === "bill" ? t("floor.openBill") : t("floor.done"),
    })),
    ...snapshot.orders
      .filter((order) => order.status === "ready")
      .map((order) => ({
        key: order.id,
        at: order.updatedAt,
        tableId: order.tableId,
        tableLabel: order.tableLabel,
        title: t("floor.serve", { n: num(order.number) }),
        tone: "ready" as TableState,
        action: () => serve(order),
        actionLabel: t("floor.served"),
      })),
  ].sort((a, b) => a.at - b.at);

  const zones = [...new Set(snapshot.tables.map((table) => table.zone))];
  const selected = snapshot.tables.find((table) => table.id === openTable);
  const selectedOrders = selected ? ordersFor(selected.id) : [];
  const unpaid = selectedOrders.filter((order) => order.status === "served").reduce((sum, order) => sum + order.total, 0);
  const pending = selectedOrders.filter((order) => order.status !== "served").reduce((sum, order) => sum + order.total, 0);

  return (
    <div dir={dir} className="flex min-h-dvh flex-col bg-paper">
      <StaffBar title={t("floor.title")} restaurantName={restaurantName} role={role} device={device} status={status} tone="light" />

      <main className="grid flex-1 gap-5 p-4 md:grid-cols-[minmax(18rem,24rem)_1fr] md:p-6">
        <section aria-labelledby="tasks" className="md:sticky md:top-4 md:self-start">
          <h2 id="tasks" className="font-display flex items-center gap-2 text-2xl font-bold">
            {t("floor.tasks")}
            {tasks.length > 0 && <span className="rounded-full bg-ink px-2.5 py-0.5 text-sm text-cream tabular">{num(tasks.length)}</span>}
          </h2>
          <ul className="mt-4 space-y-2.5">
            {tasks.length === 0 && <li className="rounded-2xl border border-dashed border-line py-10 text-center text-sm text-stone">{t("floor.noTasks")}</li>}
            {tasks.map((task) => (
              <li key={task.key} className="flex items-center gap-3 rounded-2xl bg-cream p-3 shadow-[0_1px_0_var(--color-line)] ring-1 ring-line">
                <button
                  type="button"
                  onClick={() => setOpenTable(task.tableId)}
                  className={clsx("font-display flex size-12 shrink-0 items-center justify-center rounded-xl text-lg font-extrabold", STATE_STYLE[task.tone])}
                >
                  {task.tableLabel}
                </button>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-tight">{task.title}</p>
                  <p className="text-xs text-stone">{minutesAgo(task.at)}</p>
                </div>
                <button type="button" onClick={task.action} className="btn-primary px-4 py-2 text-xs">
                  {task.actionLabel}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section aria-label={t("floor.title")} className="space-y-6">
          <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-stone">
            {(["free", "eating", "ready", "needs", "bill"] as TableState[]).map((state) => (
              <li key={state} className="flex items-center gap-1.5">
                <span className={clsx("size-3 rounded-full", STATE_STYLE[state])} />
                {state === "free" ? t("floor.free") : t(`floor.state.${state === "eating" ? "ordering" : state}`)}
              </li>
            ))}
          </ul>
          {zones.map((zone) => (
            <div key={zone}>
              <h3 className="mb-3 text-xs font-semibold tracking-wider text-stone uppercase rtl:tracking-normal">{zone}</h3>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {snapshot.tables
                  .filter((table) => table.zone === zone)
                  .map((table) => {
                    const state = stateOf(table.id);
                    const orders = ordersFor(table.id);
                    const total = orders.reduce((sum, order) => sum + order.total, 0);
                    return (
                      <button
                        key={table.id}
                        type="button"
                        onClick={() => setOpenTable(table.id)}
                        className={clsx(
                          "relative flex aspect-square flex-col justify-between rounded-3xl p-3 text-start transition-transform active:scale-95",
                          STATE_STYLE[state],
                        )}
                      >
                        <span className="flex items-start justify-between gap-2">
                          <span className="font-display text-3xl leading-none font-extrabold">{table.label}</span>
                          <span className="flex items-center gap-1 text-[0.7rem] font-semibold opacity-60" aria-label={`${num(table.seats)} ${t("tables.seats")}`}>
                            <svg viewBox="0 0 16 16" className="size-3" aria-hidden>
                              <path d="M8 7a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM3 14c0-2.8 2.2-5 5-5s5 2.2 5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                            </svg>
                            {num(table.seats)}
                          </span>
                        </span>
                        <span className="text-[0.7rem] font-semibold opacity-80">
                          {total > 0 ? money(total) : state === "free" ? t("floor.free") : ""}
                        </span>
                        {(state === "needs" || state === "bill") && (
                          <span className="absolute end-3 bottom-3 size-2.5 animate-pulse-soft rounded-full bg-current" />
                        )}
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </section>
      </main>

      <Sheet open={!!selected} onClose={() => setOpenTable(null)} label={selected ? t("floor.tableBill", { label: selected.label }) : ""} side="end" className="bg-cream">
        <div dir={dir} className="flex min-h-0 flex-1 flex-col">
          {selected && (
            <>
              <header className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="font-display text-2xl font-bold">{t("floor.tableBill", { label: selected.label })}</h2>
                <button type="button" onClick={() => setOpenTable(null)} className="btn-ghost px-3 py-1.5">
                  {t("common.close")}
                </button>
              </header>
              <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
                {requestsFor(selected.id).map((request) => (
                  <div key={request.id} className="flex items-center justify-between rounded-xl bg-saffron/20 px-3 py-2.5 text-sm">
                    <span className="font-semibold">{request.kind === "bill" ? t("floor.wantsBill") : t("floor.wantsWaiter")}</span>
                    {request.kind === "waiter" && (
                      <button type="button" onClick={() => done(request.id)} className="btn-primary px-3 py-1.5 text-xs">
                        {t("floor.done")}
                      </button>
                    )}
                  </div>
                ))}
                {selectedOrders.length === 0 && <p className="py-10 text-center text-sm text-stone">{t("floor.free")}</p>}
                {selectedOrders.map((order) => (
                  <article key={order.id} className="rounded-2xl ring-1 ring-line">
                    <header className="flex items-center justify-between border-b border-line px-4 py-2.5">
                      <span className="font-semibold">
                        {t("common.order", { n: num(order.number) })} · <span className="text-stone">{time(order.createdAt)}</span>
                      </span>
                      <span className="rounded-full bg-sand px-2.5 py-0.5 text-xs font-semibold">{t(`status.${order.status}`)}</span>
                    </header>
                    <ul className="space-y-1 px-4 py-3 text-sm">
                      {order.lines.map((line) => (
                        <li key={line.id} className="flex justify-between gap-3">
                          <span>
                            {num(line.qty)}× {pick(line.nameEn, line.nameAr)}
                          </span>
                          <span className="text-stone tabular">{money(line.lineTotal)}</span>
                        </li>
                      ))}
                    </ul>
                    <footer className="flex items-center justify-between border-t border-line px-4 py-2.5 text-sm">
                      <span className="text-stone">{order.guestName ?? t("orders.anonymous")}</span>
                      <span className="font-bold tabular">{money(order.total)}</span>
                    </footer>
                    {order.status === "ready" && (
                      <button type="button" onClick={() => serve(order)} className="w-full rounded-b-2xl bg-olive py-2.5 text-sm font-semibold text-cream">
                        {t("floor.served")}
                      </button>
                    )}
                  </article>
                ))}
              </div>
              <footer className="space-y-2 border-t border-line px-5 py-4">
                {pending > 0 && (
                  <p className="flex justify-between text-sm text-stone">
                    <span>{t("status.preparing")}</span>
                    <span className="tabular">{money(pending)}</span>
                  </p>
                )}
                <p className="flex justify-between text-lg font-bold">
                  <span>{t("floor.unpaidTotal")}</span>
                  <span className="tabular">{money(unpaid)}</span>
                </p>
                {unpaid > 0 ? (
                  <a href={`/receipt?table=${selected.id}`} target="_blank" rel="noreferrer" className="btn-outline flex w-full items-center justify-center gap-2 py-3">
                    <svg viewBox="0 0 20 20" className="size-4" aria-hidden>
                      <path d="M5 7V2.5h10V7M5 14.5H3.5v-6A1.5 1.5 0 015 7h10a1.5 1.5 0 011.5 1.5v6H15M5 11.5h10v6H5z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                    </svg>
                    {t("floor.printReceipt")}
                  </a>
                ) : (
                  <button type="button" disabled className="btn-outline w-full py-3">
                    {t("floor.printReceipt")}
                  </button>
                )}
                <button type="button" disabled={unpaid === 0} onClick={() => settle(selected.id)} className="btn-accent w-full py-3">
                  {t("floor.markPaid")}
                </button>
              </footer>
            </>
          )}
        </div>
      </Sheet>
    </div>
  );
};
