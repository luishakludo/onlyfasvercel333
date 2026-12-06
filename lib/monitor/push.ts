import * as webpush from "web-push"
import {
  deleteDevice,
  getStoredVapid,
  listDevices,
  saveDevice,
  storeVapidIfMissing,
  type VapidKeys,
} from "./store"

export type PushPayload = {
  title: string
  body: string
  url: string
  tag: string
}

export type PushResult = {
  devices: number
  delivered: number
  failed: number
  removed: number
}

// Chaves por variável de ambiente, se existirem; senão geradas uma única vez e guardadas no banco.
export async function getVapidKeys(): Promise<VapidKeys> {
  const publicKey = process.env.VAPID_PUBLIC_KEY ?? process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  if (publicKey && privateKey) return { publicKey, privateKey }

  const stored = await getStoredVapid()
  if (stored) return stored

  await storeVapidIfMissing(webpush.generateVAPIDKeys())
  const confirmed = await getStoredVapid()
  if (!confirmed) throw new Error("Não foi possível gerar as chaves de notificação.")
  return confirmed
}

function subjectFor(origin: string) {
  if (process.env.VAPID_SUBJECT) return process.env.VAPID_SUBJECT
  return origin.startsWith("https://") ? origin : "mailto:alertas@example.com"
}

export async function sendPushToDevices(
  payload: PushPayload,
  origin: string,
  onlyEndpoint?: string,
): Promise<PushResult> {
  const [keys, all] = await Promise.all([getVapidKeys(), listDevices()])
  const devices = onlyEndpoint ? all.filter((d) => d.endpoint === onlyEndpoint) : all
  const result: PushResult = { devices: devices.length, delivered: 0, failed: 0, removed: 0 }
  const body = JSON.stringify(payload)

  await Promise.all(
    devices.map(async (device) => {
      try {
        await webpush.sendNotification({ endpoint: device.endpoint, keys: device.keys }, body, {
          TTL: 60 * 60,
          urgency: "high",
          vapidDetails: { subject: subjectFor(origin), publicKey: keys.publicKey, privateKey: keys.privateKey },
        })
        result.delivered++
        await saveDevice({ ...device, lastOkAt: new Date().toISOString(), lastError: null })
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode
        if (status === 404 || status === 410) {
          result.removed++
          await deleteDevice(device.endpoint)
          return
        }
        result.failed++
        const message = error instanceof Error ? error.message : "Falha no envio."
        await saveDevice({ ...device, lastError: message.slice(0, 200) })
      }
    }),
  )

  return result
}
