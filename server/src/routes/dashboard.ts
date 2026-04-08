import { Router, Response } from 'express'
import db from '../db'
import { requireAuth, AuthRequest } from '../middleware/auth'

const router = Router()

router.get('/stats', requireAuth, (_req: AuthRequest, res: Response) => {
  const portStats = db.prepare(`
    SELECT
      COUNT(*) as total_ports,
      SUM(CASE WHEN status = 'connected'  THEN 1 ELSE 0 END) as connected,
      SUM(CASE WHEN status = 'free'       THEN 1 ELSE 0 END) as free,
      SUM(CASE WHEN status = 'reserved'   THEN 1 ELSE 0 END) as reserved,
      SUM(CASE WHEN status = 'disabled'   THEN 1 ELSE 0 END) as disabled
    FROM network_ports
  `).get() as { total_ports: number; connected: number; free: number; reserved: number; disabled: number }

  const switchStats = db.prepare(`
    SELECT COUNT(*) as total_switches
    FROM switches
  `).get() as { total_switches: number }

  const slotStats = db.prepare(`
    SELECT
      COALESCE(SUM(sw.total_ports), 0) as total_switch_slots,
      COUNT(sp.id) as used_switch_slots
    FROM switches sw
    LEFT JOIN switch_ports sp ON sp.switch_id = sw.id AND sp.status = 'in_use'
  `).get() as { total_switch_slots: number; used_switch_slots: number }

  const available_switch_slots = slotStats.total_switch_slots - slotStats.used_switch_slots

  res.json({
    data: {
      total_ports: portStats.total_ports || 0,
      connected: portStats.connected || 0,
      free: portStats.free || 0,
      reserved: portStats.reserved || 0,
      disabled: portStats.disabled || 0,
      total_switches: switchStats.total_switches || 0,
      total_switch_slots: slotStats.total_switch_slots || 0,
      used_switch_slots: slotStats.used_switch_slots || 0,
      available_switch_slots: available_switch_slots,
    },
  })
})

export default router
