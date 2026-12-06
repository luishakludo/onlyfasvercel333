import { cn } from "@/lib/utils"
import type { MonitorRow, RowStatus } from "@/lib/monitor/types"
import { EmptyNote } from "../clay"
import { formatDateTime } from "../format"
import { formatDuration } from "./use-monitor"

const STATUS_LABEL: Record<RowStatus, string> = {
  critical: "Sem leads",
  attention: "Atenção",
  normal: "Normal",
  nodata: "Sem dados",
  off: "Não monitorada",
}

const STATUS_STYLE: Record<RowStatus, string> = {
  critical: "bg-red-100 text-red-900",
  attention: "clay-pill-honey",
  normal: "clay-pill-jade",
  nodata: "",
  off: "",
}

export function StatusPill({ status }: { status: RowStatus }) {
  return <span className={cn("clay-pill", STATUS_STYLE[status])}>{STATUS_LABEL[status]}</span>
}

export function MonitorPagesList({ rows }: { rows: MonitorRow[] }) {
  if (rows.length === 0) return <EmptyNote>Nenhuma página cadastrada ainda.</EmptyNote>

  return (
    <ul className="flex flex-col gap-2.5">
      {rows.map((row) => (
        <li key={`${row.kind}:${row.slug}`} className="clay-inset flex flex-col gap-2 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-semibold">{row.name}</p>
              <p className="truncate text-sm text-ink/55">
                /{row.slug} · {row.kind === "redirect" ? "redirecionador" : "página"}
              </p>
            </div>
            <StatusPill status={row.status} />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink/70">
            <span>
              {row.lastLeadAt && row.minutesSince !== null
                ? `Último lead há ${formatDuration(row.minutesSince)}`
                : "Nenhum lead recente"}
            </span>
            {row.lastLeadAt ? <span className="text-ink/50">{formatDateTime(row.lastLeadAt)}</span> : null}
          </div>

          {row.alert ? (
            <p className="text-sm font-medium text-red-900">
              Alerta aberto desde {formatDateTime(row.alert.startedAt)} ·{" "}
              {row.alert.notifiedAt
                ? `${row.alert.sentCount} ${row.alert.sentCount === 1 ? "aviso enviado" : "avisos enviados"}`
                : "aviso ainda não entregue"}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
