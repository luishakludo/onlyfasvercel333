import { NextResponse } from "next/server"
import { isAdminAuthed } from "@/lib/admin/auth"
import { listSubscribersForAdmin } from "@/lib/members/entitlements"
import { membersFailure } from "@/lib/members/http"

export const dynamic = "force-dynamic"

export async function GET() {
  if (!(await isAdminAuthed())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 })
  try {
    return NextResponse.json({ subscribers: await listSubscribersForAdmin() })
  } catch (error) {
    return membersFailure(error, "admin-subscribers")
  }
}
