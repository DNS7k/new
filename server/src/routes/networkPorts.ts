import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import db from '../db'
import { requireAuth, AuthRequest } from '../middleware/auth'

const router = Router()

router.get('/', requireAuth, (req: AuthRequest, res: Response) => {
  const { room_id, status, search, floor } = req.query
  let query = 'SELECT * FROM v_ports_full WHERE 1=1'
  const params: unknown[] = []

  if (room_id) { query += ' AND room_id = ?'; params.push(room_id) }
  if (status)  { query += ' AND status = ?'; params.push(status) }
  if (floor)   { query += ' AND floor = ?'; params.push(floor) }
  if (search)  { query += ' AND (label LIKE ? OR description LIKE ?)'; params.push(`%${search}%`, `%${search}%`) }

  query += ' ORDER BY room_name, label'

  const ports = db.prepare(query).all(...params)

  const slotStats = db.prepare(`
    SELECT COALESCE(SUM(s.total_ports), 0) - COUNT(sp.id) as available_switch_slots
    FROM switches s
    LEFT JOIN switch_ports sp ON sp.switch_id = s.id AND sp.status = 'in_use'
  `).get() as { available_switch_slots: number }

  res.json({
    data: ports,
    meta: { available_switch_slots: slotStats.available_switch_slots || 0 },
  })
})

router.get('/:id', requireAuth, (req: AuthRequest, res: Response) => {
  const port = db.prepare('SELECT * FROM v_ports_full WHERE id = ?').get(req.params.id)
  if (!port) { res.status(404).json({ error: 'Porta não encontrada' }); return }
  res.json({ data: port })
})

router.post(
  '/',
  requireAuth,
  [
    body('room_id').isInt().withMessage('Sala é obrigatória'),
    body('label').notEmpty().withMessage('Etiqueta é obrigatória'),
  ],
  (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) { res.status(400).json({ error: errors.array()[0].msg }); return }

    const room = db.prepare('SELECT id FROM rooms WHERE id = ?').get(req.body.room_id)
    if (!room) { res.status(400).json({ error: 'Sala não encontrada' }); return }

    const { room_id, label, description, map_x, map_y, status } = req.body
    const result = db.prepare(
      'INSERT INTO network_ports (room_id, label, description, map_x, map_y, status) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(room_id, label, description || null, map_x ?? 0, map_y ?? 0, status || 'free')

    const port = db.prepare('SELECT * FROM v_ports_full WHERE id = ?').get(result.lastInsertRowid)
    res.status(201).json({ data: port })
  }
)

router.put(
  '/:id',
  requireAuth,
  [
    body('room_id').isInt().withMessage('Sala é obrigatória'),
    body('label').notEmpty().withMessage('Etiqueta é obrigatória'),
  ],
  (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) { res.status(400).json({ error: errors.array()[0].msg }); return }

    const existing = db.prepare('SELECT * FROM network_ports WHERE id = ?').get(req.params.id) as
      | { id: number; status: string }
      | undefined
    if (!existing) { res.status(404).json({ error: 'Porta não encontrada' }); return }

    const { room_id, label, description, map_x, map_y, status } = req.body
    // Don't allow changing status to 'connected' directly — that's done via connections
    const safeStatus = status === 'connected' ? existing.status : (status || existing.status)

    db.prepare(
      'UPDATE network_ports SET room_id=?, label=?, description=?, map_x=?, map_y=?, status=?, updated_at=datetime(\'now\') WHERE id=?'
    ).run(room_id, label, description || null, map_x ?? 0, map_y ?? 0, safeStatus, req.params.id)

    const port = db.prepare('SELECT * FROM v_ports_full WHERE id = ?').get(req.params.id)
    res.json({ data: port })
  }
)

router.patch('/:id/position', requireAuth, (req: AuthRequest, res: Response) => {
  const existing = db.prepare('SELECT id FROM network_ports WHERE id = ?').get(req.params.id)
  if (!existing) { res.status(404).json({ error: 'Porta não encontrada' }); return }

  const { map_x, map_y } = req.body
  db.prepare(
    'UPDATE network_ports SET map_x=?, map_y=?, updated_at=datetime(\'now\') WHERE id=?'
  ).run(map_x ?? 0, map_y ?? 0, req.params.id)

  res.json({ data: { id: req.params.id, map_x, map_y } })
})

router.delete('/:id', requireAuth, (req: AuthRequest, res: Response) => {
  const existing = db.prepare('SELECT id FROM network_ports WHERE id = ?').get(req.params.id)
  if (!existing) { res.status(404).json({ error: 'Porta não encontrada' }); return }

  db.prepare('DELETE FROM network_ports WHERE id = ?').run(req.params.id)
  res.json({ data: { message: 'Porta excluída com sucesso' } })
})

export default router
