"use client"

import { useState } from "react"
import Link from "next/link"
import { Check, Copy, Download, Eye, EyeOff, Loader2, Wand2 } from "lucide-react"
import { DeliveryExtras } from "@/components/entrega/delivery-extras"
import { passwordSchema, signUp, useAccount, usernameSchema } from "@/lib/home/session"

const fieldClass = "clay-well flex h-12 items-center gap-1 px-4 focus-within:ring-2 focus-within:ring-home-accent"
const inputClass = "h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-home-muted/70"

const LOWER = "abcdefghjkmnpqrstuvwxyz23456789"
const PASSWORD_CHARS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789"

function randomString(alphabet: string, length: number) {
  const bytes = new Uint32Array(length)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (value) => alphabet[value % alphabet.length]).join("")
}

type Props = { refId: string; product: string; fromUpsell: boolean }

/** Pagamento aprovado: o cliente cria o @ e a senha aqui mesmo e o conteúdo comprado já fica ligado à conta. */
export function InAppDelivery({ refId, fromUpsell }: Props) {
  const { account, ready } = useAccount()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [generated, setGenerated] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)

  function generate() {
    setUsername(`fan_${randomString(LOWER, 6)}`)
    setPassword(randomString(PASSWORD_CHARS, 14))
    setShowPassword(true)
    setGenerated(true)
    setError("")
  }

  async function copyCredentials() {
    try {
      await navigator.clipboard.writeText(`Usuário: @${username}\nSenha: ${password}`)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setError("Não foi possível copiar. Anote os dados antes de continuar.")
    }
  }

  function downloadCredentials() {
    const file = new Blob([`In Priv\nUsuário: @${username}\nSenha: ${password}\n`], { type: "text/plain" })
    const url = URL.createObjectURL(file)
    const link = document.createElement("a")
    link.href = url
    link.download = "in-priv-acesso.txt"
    link.click()
    URL.revokeObjectURL(url)
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    const parsedUsername = usernameSchema.safeParse(username)
    if (!parsedUsername.success) return setError(parsedUsername.error.issues[0].message)
    const parsedPassword = passwordSchema.safeParse(password)
    if (!parsedPassword.success) return setError(parsedPassword.error.issues[0].message)

    setPending(true)
    const result = await signUp({ username: parsedUsername.data, password })
    if (!result.ok) {
      setPending(false)
      return setError(result.error)
    }
    // Pede ao navegador para guardar o login; onde não há suporte, o download e a cópia acima cobrem.
    try {
      const Credential = (window as unknown as { PasswordCredential?: new (data: { id: string; password: string; name?: string }) => Credential }).PasswordCredential
      if (Credential && navigator.credentials) {
        await navigator.credentials.store(new Credential({ id: parsedUsername.data, password, name: `@${parsedUsername.data}` }))
      }
    } catch {
      // Salvar no navegador é opcional.
    }
    setPending(false)
  }

  return (
    <div className="home-canvas min-h-dvh text-home-ink">
      <main className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 py-10">
        <header className="flex flex-col items-center gap-2 text-center">
          <span className="clay-orange grid size-14 place-items-center rounded-full" aria-hidden="true">
            <Check className="size-7" />
          </span>
          <p className="text-xs font-bold tracking-[0.18em] text-home-accent-deep uppercase">Pagamento confirmado</p>
          <h1 className="font-display text-3xl font-extrabold text-balance">
            {account ? "Seu acesso está liberado" : fromUpsell ? "Oferta confirmada" : "Crie sua conta para entrar"}
          </h1>
          <p className="max-w-sm text-[15px] leading-relaxed text-pretty text-home-muted">
            {account
              ? "Tudo o que você comprou já está na sua conta, dentro da In Priv."
              : "O conteúdo fica guardado na sua conta. Escolha um @ e uma senha, só isso."}
          </p>
        </header>

        {!ready && (
          <p role="status" className="text-center text-sm text-home-muted">
            Carregando…
          </p>
        )}

        {ready && !account && (
          <form onSubmit={submit} className="clay-panel flex flex-col gap-4 p-5" noValidate>
            <button type="button" onClick={generate} className="clay-key flex h-11 items-center justify-center gap-2 text-sm font-semibold">
              <Wand2 className="size-4" aria-hidden="true" />
              Gerar usuário e senha para mim
            </button>

            <div className="flex flex-col gap-2">
              <label htmlFor="delivery-username" className="text-sm font-semibold">
                Nome de usuário
              </label>
              <div className={fieldClass}>
                <span aria-hidden="true" className="text-lg font-bold text-home-accent-deep">
                  @
                </span>
                <input
                  id="delivery-username"
                  name="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={21}
                  placeholder="seuusuario"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="delivery-password" className="text-sm font-semibold">
                Senha
              </label>
              <div className={fieldClass}>
                <input
                  id="delivery-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  placeholder="Mínimo de 8 caracteres"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  className="grid size-9 place-items-center rounded-full text-home-muted"
                >
                  {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              </div>
            </div>

            {generated && username && password && (
              <div className="clay-well flex flex-col gap-3 px-4 py-3">
                <p className="text-sm leading-relaxed text-home-ink">
                  Guarde estes dados: sem eles você não consegue entrar de novo. Ao criar a conta, o navegador também pode salvar o login.
                </p>
                <div className="flex gap-2">
                  <button type="button" onClick={copyCredentials} className="clay-key flex h-10 flex-1 items-center justify-center gap-2 text-sm font-semibold">
                    {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                    {copied ? "Copiado" : "Copiar"}
                  </button>
                  <button type="button" onClick={downloadCredentials} className="clay-key flex h-10 flex-1 items-center justify-center gap-2 text-sm font-semibold">
                    <Download className="size-4" aria-hidden="true" />
                    Baixar
                  </button>
                </div>
              </div>
            )}

            {error && (
              <p role="alert" className="clay-well px-4 py-3 text-sm font-semibold text-home-accent-deep">
                {error}
              </p>
            )}

            <button type="submit" disabled={pending} className="clay-orange flex h-13 items-center justify-center gap-2 text-base font-bold disabled:opacity-70">
              {pending && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
              Criar conta e liberar meu acesso
            </button>
          </form>
        )}

        {ready && account && (
          <>
            <DeliveryExtras refId={refId} />
            <Link href="/home?tab=subs" className="clay-orange flex h-13 items-center justify-center text-base font-bold">
              Ir para meus acessos
            </Link>
          </>
        )}
      </main>
    </div>
  )
}
