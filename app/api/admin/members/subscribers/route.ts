import { NextResponse } from "next/server"
import { isAdminAuthed } from "@/lib/admin/auth"
import { listSubscribersForAdmin } from "@/lib/members/entitlements"
import { membersFailure } from "@/lib/members/http"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  if (!(await isAdminAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })
  const page = new URL(request.url).searchParams.get("page") ?? ""
  const pageSlug = /^[a-z0-9-]{2,60}$/.test(page) ? page : undefined
  try {
    return NextResponse.json({ subscribers: await listSubscribersForAdmin(200, pageSlug) })
  } catch (error) {
    return membersFailure(error, "admin-subscribers")
  }
}
