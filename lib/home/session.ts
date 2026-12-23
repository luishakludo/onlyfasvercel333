"use client"

import { useSyncExternalStore } from "react"
import useSWR from "swr"
import { z } from "zod"
import { getSupabaseClient } from "@/lib/supabase/client"
import { getStoredToken, setStoredToken, subscribeToken } from "@/lib/home/token"

export type Account = {
  id: string
  username: string
  email: string | null
  createdAt: string
}

export type PurchaseItem = { title: string; price: number }

export type Purchase = {
  id: string
  amount: number
  status: string
  method: string
  gateway: string | null
  planName: string
  items: PurchaseItem[]
  transactionId: string | null
  createdAt: string
  paidAt: string | null
  creatorName: string | null
  creatorHandle: string | null
  creatorAvatar: string | null
}

/** `code` é o motivo vindo do servidor (ex.: username_taken); quem mostra o erro pode traduzi-lo. */
export type AuthResult = { ok: true } | { ok: false; error: string; code?: string }

const ERRORS: Record<string, string> = {
  username_taken: "Esse @ já está em uso. Escolha outro.",
  invalid_credentials: "Usuário ou senha incorretos.",
  locked: "Muitas tentativas. Aguarde 10 minutos e tente de novo.",
  invalid_username: "Use de 3 a 20 caracteres: letras, números, _ ou .",
  invalid_password: "A senha precisa ter de 8 a 72 caracteres.",
  invalid_email: "Digite um e-mail válido.",
  invalid_session: "Sua sessão expirou. Entre novamente.",
}

export function normalizeUsername(value: string) {
  return value.trim().replace(/^@/, "").toLowerCase()
}

export const usernameSchema = z
  .string()
  .transform(normalizeUsername)
  .pipe(z.string().regex(/^[a-z0-9_.]{3,20}$/, ERRORS.invalid_username))

export const passwordSchema = z
  .string()
  .min(8, "A senha precisa ter pelo menos 8 caracteres.")
  .max(72, ERRORS.invalid_password)

export const emailSchema = z.string().trim().email(ERRORS.invalid_email)

async function callRpc<T>(fn: string, args: Record<string, unknown>) {
  const { data, error } = await getSupabaseClient().rpc(fn as never, args as never)
  if (error) {
    const missing =
      error.code === "PGRST202" || error.code === "42883" || /could not find the function/i.test(error.message)
    return {
      data: null as T | null,
      failure: missing
        ? "O cadastro ainda não foi ativado no banco de dados."
        : "Não foi possível conectar agora. Tente novamente.",
    }
  }
  return { data: data as T | null, failure: null }
}

type AuthPayload = { token?: string; error?: string }

async function authenticate(fn: string, args: Record<string, unknown>): Promise<AuthResult> {
  const { data, failure } = await callRpc<AuthPayload>(fn, args)
  if (failure) return { ok: false, error: failure }
  if (!data || data.error || !data.token) {
    return {
      ok: false,
      error: ERRORS[data?.error ?? ""] ?? "Não foi possível concluir agora. Tente novamente.",
      code: data?.error,
    }
  }
  setStoredToken(data.token)
  return { ok: true }
}

export function signUp(input: { username: string; password: string; email?: string }) {
  return authenticate("inpriv_signup", {
    p_username: input.username,
    p_password: input.password,
    p_email: input.email || null,
  })
}

export function signIn(input: { username: string; password: string }) {
  return authenticate("inpriv_login", { p_username: input.username, p_password: input.password })
}

export async function signOut() {
  const token = getStoredToken()
  setStoredToken(null)
  if (token) await callRpc("inpriv_logout", { p_token: token })
}

export async function saveEmail(email: string): Promise<AuthResult> {
  const token = getStoredToken()
  if (!token) return { ok: false, error: ERRORS.invalid_session }
  const { data, failure } = await callRpc<{ error?: string }>("inpriv_set_email", { p_token: token, p_email: email })
  if (failure) return { ok: false, error: failure }
  if (data?.error) return { ok: false, error: ERRORS[data.error] ?? "Não foi possível salvar o e-mail." }
  return { ok: true }
}

export function useSessionToken() {
  return useSyncExternalStore(subscribeToken, getStoredToken, () => null)
}

export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
}

async function fetchAccount([, token]: readonly [string, string]) {
  const { data, failure } = await callRpc<Account>("inpriv_me", { p_token: token })
  if (failure) throw new Error(failure)
  return data
}

export function useAccount() {
  const token = useSessionToken()
  const hydrated = useHydrated()
  const { data, isLoading, mutate } = useSWR(token ? (["inpriv-me", token] as const) : null, fetchAccount, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
    onSuccess: (account) => {
      if (account === null) setStoredToken(null)
    },
  })

  return {
    token,
    account: token ? (data ?? null) : null,
    ready: hydrated && (!token || !isLoading),
    refresh: mutate,
  }
}

type RawPurchase = Omit<Purchase, "items"> & { bumps?: unknown }

function toItems(raw: unknown): PurchaseItem[] {
  if (!Array.isArray(raw)) return []
  return raw.map((entry) => {
    if (typeof entry === "string") return { title: entry, price: 0 }
    const item = (entry ?? {}) as { title?: unknown; name?: unknown; price?: unknown }
    return { title: String(item.title ?? item.name ?? "Item"), price: Number(item.price ?? 0) || 0 }
  })
}

async function fetchPurchases([, token]: readonly [string, string]) {
  const { data, failure } = await callRpc<RawPurchase[]>("inpriv_purchases", { p_token: token })
  if (failure) throw new Error(failure)
  if (data === null) {
    setStoredToken(null)
    return []
  }
  return data.map(({ bumps, ...row }) => ({
    ...row,
    amount: Number(row.amount ?? 0),
    status: row.status ?? "pendente",
    method: row.method ?? "pix",
    planName: row.planName ?? "Compra",
    items: toItems(bumps),
  })) as Purchase[]
}

export function usePurchases(token: string | null) {
  return useSWR(token ? (["inpriv-purchases", token] as const) : null, fetchPurchases, {
    revalidateOnFocus: true,
    shouldRetryOnError: false,
  })
}

export function getInitials(username: string) {
  return username.replace(/[^a-z0-9]/gi, "").slice(0, 2).toUpperCase() || "?"
}
