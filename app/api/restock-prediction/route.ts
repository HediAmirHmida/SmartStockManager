import { NextResponse } from 'next/server'
import prisma from '../../lib/prisma'
import { requireAuth } from '../../lib/auth'

const DAY = 86_400_000
const WINDOW_DAYS = 30 // only recent sales count toward the rate
const MIN_DAYS = 7 // stops one early sale from looking like a huge daily rate

export async function GET() {
  let user
  try {
    user = await requireAuth()
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }

  try {
    const items = await prisma.item.findMany({
      where: { userId: user.id },
      include: { sales: { select: { quantity: true, createdAt: true } } },
    })

    const now = Date.now()

    const predictions = items.map((item) => {
      const firstSale = item.sales.reduce((min, s) => Math.min(min, s.createdAt.getTime()), now)
      const days = Math.min(WINDOW_DAYS, Math.max(MIN_DAYS, Math.ceil((now - firstSale) / DAY)))
      const sold = item.sales
        .filter((s) => now - s.createdAt.getTime() <= WINDOW_DAYS * DAY)
        .reduce((sum, s) => sum + s.quantity, 0)
      const dailyRate = sold / days

      const daysUntilOut =
        item.quantity <= 0 ? 0 : dailyRate > 0 ? Math.floor(item.quantity / dailyRate) : null

      // This is the day stock is expected to run out. The name is kept so the page still works.
      const estimatedRestockDate =
        daysUntilOut !== null && daysUntilOut <= 30
          ? new Date(now + daysUntilOut * DAY).toISOString().slice(0, 10)
          : null

      return {
        itemId: item.id,
        itemName: item.name,
        quantity: item.quantity,
        dailyRate: dailyRate.toFixed(2),
        daysUntilOut,
        estimatedRestockDate,
      }
    })

    return NextResponse.json(predictions)
  } catch (error) {
    console.error('Error fetching restock predictions:', error)
    return NextResponse.json({ error: 'Couldn’t calculate predictions' }, { status: 500 })
  }
}