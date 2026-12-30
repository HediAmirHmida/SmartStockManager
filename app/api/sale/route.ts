import { NextRequest, NextResponse } from 'next/server'
import prisma from '../../lib/prisma'
import { requireAuth } from '../../lib/auth'

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

export async function POST(req: NextRequest) {
  let user
  try {
    user = await requireAuth()
  } catch {
    return fail('Authentication required', 401)
  }

  const body = await req.json().catch(() => null)
  const { itemId, quantity, price } = body ?? {}

  if (!Number.isInteger(itemId)) return fail('Invalid item', 400)
  if (!Number.isInteger(quantity) || quantity <= 0) return fail('Quantity must be a whole number above 0', 400)
  if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) return fail('Price must be above 0', 400)

  try {
    const sale = await prisma.$transaction(async (tx) => {
      // Checking and reducing stock in one statement prevents overselling
      const updated = await tx.item.updateMany({
        where: { id: itemId, userId: user.id, quantity: { gte: quantity } },
        data: { quantity: { decrement: quantity } },
      })
      if (updated.count === 0) return null

      const total = Math.round(quantity * price * 100) / 100
      return tx.sale.create({ data: { itemId, quantity, price, total, userId: user.id } })
    })

    if (sale) return NextResponse.json(sale)

    const exists = await prisma.item.findFirst({ where: { id: itemId, userId: user.id } })
    return exists ? fail('Not enough quantity in stock', 400) : fail('Item not found', 404)
  } catch (error) {
    console.error('[POST /api/sale]', error)
    return fail('Couldn’t record the sale', 500)
  }
}

export async function GET(req: NextRequest) {
  let user
  try {
    user = await requireAuth()
  } catch {
    return fail('Authentication required', 401)
  }

  const type = new URL(req.url).searchParams.get('type')

  try {
    if (type === 'summary') {
      const summary = await prisma.sale.groupBy({
        by: ['itemId'],
        where: { userId: user.id },
        _sum: { total: true, quantity: true },
        _count: { _all: true },
        orderBy: { _sum: { total: 'desc' } },
      })

      // One query for all items instead of one query per item
      const items = await prisma.item.findMany({
        where: { userId: user.id, id: { in: summary.map((s) => s.itemId) } },
        include: { category: true },
      })
      const byId = new Map(items.map((i) => [i.id, i]))

      return NextResponse.json(
        summary.map((entry) => {
          const item = byId.get(entry.itemId)
          return {
            ...entry,
            itemName: item?.name ?? 'Unknown Item',
            categoryId: item?.categoryId ?? null,
            categoryName: item?.category?.name ?? 'Unknown Category',
          }
        })
      )
    }

    if (type === 'by-date') {
      const sales = await prisma.sale.findMany({
        where: { userId: user.id },
        select: { total: true, createdAt: true, item: { select: { categoryId: true } } },
        orderBy: { createdAt: 'asc' },
      })

      const grouped = new Map<string, { date: string; categoryId: number; total: number }>()
      for (const sale of sales) {
        const date = sale.createdAt.toISOString().slice(0, 10)
        const { categoryId } = sale.item
        const key = `${date}:${categoryId}`
        const row = grouped.get(key) ?? { date, categoryId, total: 0 }
        row.total += sale.total
        grouped.set(key, row)
      }

      return NextResponse.json([...grouped.values()])
    }

    return fail('Use ?type=summary or ?type=by-date', 400)
  } catch (error) {
    console.error('[GET /api/sale]', error)
    return fail('Couldn’t load sales', 500)
  }
}