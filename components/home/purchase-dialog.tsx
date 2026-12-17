"use client"

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { formatPrice } from "@/lib/home/catalog"
import type { Purchase } from "@/lib/home/session"
import { StatusPill, formatDate, purchaseState } from "@/components/home/account-view"
import { cn } from "@/lib/utils"

type PurchaseDialogProps = {
  purchase: Purchase
  onClose: () => void
}

const METHODS: Record<string, string> = { pix: "PIX", card: "Cartão", cartao: "Cartão", boleto: "Boleto" }

export function PurchaseDialog({ purchase, onClose }: PurchaseDialogProps) {
  const state = purchaseState(purchase.status)
  const itemsTotal = purchase.items.reduce((sum, item) => sum + item.price, 0)
  const baseValue = Math.max(purchase.amount - itemsTotal, 0)

  const steps = [
    { label: "Pedido criado", date: purchase.createdAt, done: true },
    {
      label: state === "failed" ? "Pagamento não concluído" : "Pagamento confirmado",
      date: purchase.paidAt,
      done: state === "paid",
    },
  ]

  const details: [string, string][] = [
    ["Criador", purchase.creatorName ? `${purchase.creatorName}${purchase.creatorHandle ? ` (@${purchase.creatorHandle})` : ""}` : "In Priv"],
    ["Forma de pagamento", METHODS[purchase.method.toLowerCase()] ?? purchase.method.toUpperCase()],
    ["Código do pedido", purchase.id.slice(0, 8).toUpperCase()],
    ["Transação", purchase.transactionId ?? "—"],
  ]

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto border-0 bg-transparent p-0 shadow-none sm:max-w-md">
        <div className="clay-panel flex flex-col gap-5 p-6">
          <div className="flex flex-col gap-2 pr-6">
            <DialogTitle className="font-display text-2xl leading-tight font-extrabold">{purchase.planName}</DialogTitle>
            <DialogDescription className="sr-only">Detalhes completos da compra</DialogDescription>
            <div>
              <StatusPill status={purchase.status} />
            </div>
          </div>

          <div className="clay-well flex items-baseline justify-between px-4 py-3">
            <span className="text-sm font-semibold text-home-muted">Total</span>
            <span className="font-display text-2xl font-extrabold">{formatPrice(purchase.amount)}</span>
          </div>

          <ol className="flex flex-col gap-3" aria-label="Andamento do pedido">
            {steps.map((step) => (
              <li key={step.label} className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className={cn("size-3 shrink-0 rounded-full", step.done ? "clay-orange" : "clay-well rounded-full")}
                />
                <span className={cn("flex-1 text-[15px] font-semibold", !step.done && "text-home-muted")}>
                  {step.label}
                </span>
                <span className="text-sm text-home-muted">
                  {step.date ? formatDate(step.date, true) : state === "pending" ? "Aguardando" : "—"}
                </span>
              </li>
            ))}
          </ol>

          <div className="flex flex-col gap-2">
            <h3 className="font-display text-base font-bold">Itens</h3>
            <ul className="clay-well flex flex-col gap-2 px-4 py-3 text-[15px]">
              <li className="flex justify-between gap-3">
                <span>{purchase.planName}</span>
                <span className="font-semibold">{formatPrice(baseValue)}</span>
              </li>
              {purchase.items.map((item, index) => (
                <li key={`${item.title}-${index}`} className="flex justify-between gap-3">
                  <span>{item.title}</span>
                  <span className="font-semibold">{formatPrice(item.price)}</span>
                </li>
              ))}
            </ul>
          </div>

          <dl className="flex flex-col gap-2.5 text-[15px]">
            {details.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="shrink-0 text-home-muted">{label}</dt>
                <dd className="min-w-0 text-right font-semibold break-all">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </DialogContent>
    </Dialog>
  )
}
