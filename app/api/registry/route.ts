import { NextRequest, NextResponse } from 'next/server'
import { getConnectionRequests, addConnectionRequest, updateConnectionStatus } from '@/lib/store'

export async function GET() {
  return NextResponse.json(getConnectionRequests())
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const request = addConnectionRequest(body)
  return NextResponse.json(request, { status: 201 })
}

export async function PATCH(req: NextRequest) {
  const { id, status } = await req.json()
  updateConnectionStatus(id, status)
  return NextResponse.json({ success: true })
}
