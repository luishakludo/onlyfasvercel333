import { NextResponse, type NextRequest } from "next/server"

export function GET(request: NextRequest) {
  const destination = request.nextUrl.clone()
  destination.pathname = "/page2"

  return NextResponse.redirect(destination, 307)
}
