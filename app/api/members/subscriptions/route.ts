import { NextResponse } from "next/server"
import { accountIdFromRequest } from "@/lib/members/auth"
import { listSubscriptions } from "@/lib/members/entitlements"
import { membersFailure, unauthorized } from "@/lib/members/http"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const accountId = await accountIdFromRequest(request)
  if (!accountId) return unauthorized()
  try {
    return NextResponse.json({ subscriptions: await listSubscriptions(accountId) })
  } catch (error) {
    return membersFailure(error, "subscriptions")
  }
}
