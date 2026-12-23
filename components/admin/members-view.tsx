"use client"

import { AccountsList } from "./members/accounts-list"
import { SubscribersList } from "./members/subscribers-list"

export function MembersView() {
  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="font-display text-2xl font-bold">Área de membros</h1>
        <p className="text-sm text-ink/60">Todas as contas criadas e as compras de cada uma. O acesso por página fica em Controle.</p>
      </header>
      <AccountsList />
      <section aria-labelledby="purchases-title" className="flex flex-col gap-4">
        <h2 id="purchases-title" className="font-display text-xl font-bold">
          Compras
        </h2>
        <SubscribersList />
      </section>
    </div>
  )
}
