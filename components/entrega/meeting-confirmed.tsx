import { Heart, Video } from "lucide-react"
import { MEETING_UPSELL } from "@/lib/members/meeting"

const { copy } = MEETING_UPSELL

/** Aviso mostrado quando o pagamento do encontro virtual foi confirmado na Stripe. */
export function MeetingConfirmed() {
  return (
    <div className="mx-auto w-full max-w-md px-4 pt-6">
      <div role="status" className="flex items-start gap-3 rounded-3xl bg-meet-sage p-4 text-meet-ink">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-meet-leaf text-meet-paper" aria-hidden="true">
          <Video className="size-5" />
        </span>
        <div className="flex flex-col gap-1">
          <p className="font-display flex items-center gap-1.5 text-base font-extrabold">
            {copy.confirmedTitle}
            <Heart className="size-4 fill-meet-rose text-meet-rose" aria-hidden="true" />
          </p>
          <p className="text-sm leading-relaxed text-meet-ink/75">{copy.confirmedBody}</p>
        </div>
      </div>
    </div>
  )
}
