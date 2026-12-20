"use client"

import { SubscribersList } from "./members/subscribers-list"

export function MembersView() {
  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="font-display text-2xl font-bold">Área de membros</h1>
        <p className="text-sm text-ink/60">Quem já criou conta e comprou. O acesso por página fica em Controle.</p>
      </header>
      <SubscribersList />
    </div>
  )
}
