"use client"

import { useEffect, useState } from "react"
import { BellRing, CheckCircle2, Download, Share, SquarePlus, Trash2 } from "lucide-react"
import type { DeviceInfo } from "@/lib/monitor/types"
import { EmptyNote, ErrorNote } from "../clay"
import { formatDateTime } from "../format"
import { useMonitor } from "./use-monitor"

type Support = "checking" | "ok" | "ios-needs-install" | "unsupported"

type InstallPromptEvent = Event & { prompt: () => Promise<void> }

function detectSupport(): Support {
  const ua = navigator.userAgent
  const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  if (ios && !standalone) return "ios-needs-install"
  const hasApis = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window
  return hasApis ? "ok" : "unsupported"
}

function deviceLabel() {
  const ua = navigator.userAgent
  const os = /iphone/i.test(ua)
    ? "iPhone"
    : /ipad/i.test(ua)
      ? "iPad"
      : /android/i.test(ua)
        ? "Android"
        : /windows/i.test(ua)
          ? "Windows"
          : /mac/i.test(ua)
            ? "Mac"
            : "Dispositivo"
  const browser = /edg\//i.test(ua) ? "Edge" : /firefox/i.test(ua) ? "Firefox" : /chrome|crios/i.test(ua) ? "Chrome" : "Safari"
  return `${os} · ${browser}`
}

function keyToBytes(base64Url: string) {
  const padded = base64Url.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(base64Url.length / 4) * 4, "=")
  const raw = atob(padded)
  const bytes = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

function Step({ index, title, children }: { index: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="clay-chip clay-chip-jade size-9 shrink-0 font-display font-bold text-jade">{index}</span>
      <div className="flex min-w-0 flex-col gap-1.5 pt-1">
        <p className="font-semibold">{title}</p>
        {children}
      </div>
    </li>
  )
}

export function PushSetup() {
  const { data, error: loadError, subscribe, unsubscribe, sendTest } = useMonitor()
  const [support, setSupport] = useState<Support>("checking")
  const [localEndpoint, setLocalEndpoint] = useState<string | null>(null)
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null)

  useEffect(() => {
    const current = detectSupport()
    setSupport(current)

    function onPrompt(event: Event) {
      event.preventDefault()
      setInstallPrompt(event as InstallPromptEvent)
    }
    window.addEventListener("beforeinstallprompt", onPrompt)

    if (current === "ok") {
      navigator.serviceWorker
        .register("/admin/sw.js", { scope: "/admin/" })
        .then((reg) => reg.pushManager.getSubscription())
        .then((sub) => setLocalEndpoint(sub?.endpoint ?? null))
        .catch(() => setMessage({ tone: "error", text: "Não foi possível preparar este aparelho para notificações." }))
    }
    return () => window.removeEventListener("beforeinstallprompt", onPrompt)
  }, [])

  const devices = data?.devices ?? []
  const connected = Boolean(localEndpoint && devices.some((d) => d.endpoint === localEndpoint))

  async function run(name: string, task: () => Promise<void>) {
    setBusy(name)
    setMessage(null)
    try {
      await task()
    } catch (e) {
      setMessage({ tone: "error", text: e instanceof Error ? e.message : "Algo deu errado." })
    } finally {
      setBusy(null)
    }
  }

  const enable = () =>
    run("enable", async () => {
      if (!data) throw new Error("Aguarde o carregamento e tente de novo.")
      const permission = await Notification.requestPermission()
      if (permission !== "granted") {
        throw new Error("A permissão foi negada. Libere as notificações nas configurações do navegador e tente de novo.")
      }
      const reg = await navigator.serviceWorker.ready
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(data.vapidPublicKey) }))
      await subscribe(sub.toJSON(), deviceLabel())
      setLocalEndpoint(sub.endpoint)
      setMessage({ tone: "ok", text: "Notificações ativadas neste aparelho." })
    })

  const disable = () =>
    run("disable", async () => {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (sub) {
        await unsubscribe({ endpoint: sub.endpoint })
        await sub.unsubscribe()
      }
      setLocalEndpoint(null)
    })

  const test = (endpoint?: string) =>
    run(`test:${endpoint ?? "all"}`, async () => {
      const result = await sendTest(endpoint)
      setMessage(
        result.ok
          ? { tone: "ok", text: "Teste enviado. A notificação deve aparecer em instantes." }
          : { tone: "error", text: "O envio falhou. Reative as notificações neste aparelho." },
      )
    })

  const removeDevice = (device: DeviceInfo) => run(`remove:${device.id}`, () => unsubscribe({ id: device.id }))

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="app-steps" className="clay flex flex-col gap-5 p-5">
        <h2 id="app-steps" className="font-display text-lg font-bold">
          Receber alertas no celular
        </h2>

        <ol className="flex flex-col gap-5">
          <Step index={1} title="Instale o app na tela inicial">
            {support === "ios-needs-install" ? (
              <p className="text-sm leading-relaxed text-ink/70">
                No iPhone o aviso só funciona com o app instalado. Abra esta página no Safari, toque em{" "}
                <Share className="inline size-4 align-text-bottom" aria-label="Compartilhar" /> Compartilhar e depois em{" "}
                <SquarePlus className="inline size-4 align-text-bottom" aria-hidden="true" /> Adicionar à Tela de Início. Abra o
                app pelo novo ícone e volte aqui.
              </p>
            ) : installPrompt ? (
              <button
                type="button"
                className="clay-btn-soft w-fit"
                onClick={() => installPrompt.prompt().finally(() => setInstallPrompt(null))}
              >
                <Download className="size-4" aria-hidden="true" />
                Instalar app
              </button>
            ) : (
              <p className="text-sm leading-relaxed text-ink/70">
                No Android ou no computador, use o menu do navegador e escolha Instalar app. É opcional, mas deixa o acesso
                mais rápido.
              </p>
            )}
          </Step>

          <Step index={2} title="Ative as notificações neste aparelho">
            {support === "unsupported" ? (
              <ErrorNote>Este navegador não suporta notificações. Tente o Chrome, Edge, Firefox ou o Safari atualizado.</ErrorNote>
            ) : support === "ios-needs-install" ? (
              <p className="text-sm text-ink/60">Disponível depois de instalar o app (passo 1).</p>
            ) : connected ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="clay-pill clay-pill-jade gap-1.5">
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  Ativadas
                </span>
                <button type="button" className="clay-btn-soft" onClick={disable} disabled={busy !== null}>
                  Desativar
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="clay-btn w-fit"
                onClick={enable}
                disabled={busy !== null || support !== "ok" || !data}
              >
                <BellRing className="size-4" aria-hidden="true" />
                {busy === "enable" ? "Ativando..." : "Ativar notificações"}
              </button>
            )}
          </Step>

          <Step index={3} title="Envie um teste">
            <button
              type="button"
              className="clay-btn-soft w-fit"
              onClick={() => test()}
              disabled={busy !== null || devices.length === 0}
            >
              {busy === "test:all" ? "Enviando..." : "Enviar notificação de teste"}
            </button>
          </Step>
        </ol>

        {message ? (
          message.tone === "error" ? (
            <ErrorNote>{message.text}</ErrorNote>
          ) : (
            <p role="status" className="rounded-2xl bg-jade/10 px-4 py-3 text-sm font-medium text-jade">
              {message.text}
            </p>
          )
        ) : null}
        {loadError ? <ErrorNote>{loadError.message}</ErrorNote> : null}
      </section>

      <section aria-labelledby="app-devices" className="clay flex flex-col gap-4 p-5">
        <h2 id="app-devices" className="font-display text-lg font-bold">
          Aparelhos conectados
        </h2>

        {devices.length === 0 ? (
          <EmptyNote>Nenhum aparelho conectado. Ative as notificações no passo 2.</EmptyNote>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {devices.map((device) => (
              <li key={device.id} className="clay-inset flex flex-col gap-2 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {device.label}
                      {device.endpoint === localEndpoint ? <span className="text-jade"> · este aparelho</span> : null}
                    </p>
                    <p className="text-sm text-ink/55">Conectado em {formatDateTime(device.createdAt)}</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remover ${device.label}`}
                    className="clay-btn-soft clay-btn-icon"
                    onClick={() => removeDevice(device)}
                    disabled={busy !== null}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
                <p className="text-sm text-ink/70">
                  {device.lastError
                    ? `Última falha: ${device.lastError}`
                    : device.lastOkAt
                      ? `Última entrega em ${formatDateTime(device.lastOkAt)}`
                      : "Ainda sem entregas"}
                </p>
                <button
                  type="button"
                  className="clay-btn-soft w-fit"
                  onClick={() => test(device.endpoint)}
                  disabled={busy !== null}
                >
                  Testar este aparelho
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
