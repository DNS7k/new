import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import db from '../db'
import { requireAuth, AuthRequest } from '../middleware/auth'

const router = Router()

router.get('/', requireAuth, (req: AuthRequest, res: Response) => {
  const floor = req.query.floor
  let query = `
    SELECT r.*, COUNT(np.id) as port_count
    FROM rooms r
    LEFT JOIN network_ports np ON np.room_id = r.id
  `
  const params: unknown[] = []
  if (floor) {
    query += ' WHERE r.floor = ?'
    params.push(floor)
  }
  query += ' GROUP BY r.id ORDER BY r.floor, r.name'
  const rooms = db.prepare(query).all(...params)
  res.json({ data: rooms })
})

router.get('/:id', requireAuth, (req: AuthRequest, res: Response) => {
  const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(req.params.id)
  if (!room) { res.status(404).json({ error: 'Sala não encontrada' }); return }
  res.json({ data: room })
})

router.get('/:id/ports', requireAuth, (req: AuthRequest, res: Response) => {
  const room = db.prepare('SELECT id FROM rooms WHERE id = ?').get(req.params.id)
  if (!room) { res.status(404).json({ error: 'Sala não encontrada' }); return }

  const ports = db.prepare('SELECT * FROM v_ports_full WHERE room_id = ? ORDER BY label').all(req.params.id)
  res.json({ data: ports })
})

router.post(
  '/',
  requireAuth,
  [body('name').notEmpty().withMessage('Nome é obrigatório')],
  (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) { res.status(400).json({ error: errors.array()[0].msg }); return }

    const { name, description, floor, color, map_x, map_y, map_width, map_height } = req.body
    const result = db.prepare(
      'INSERT INTO rooms (name, description, floor, color, map_x, map_y, map_width, map_height) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      name,
      description || null,
      floor || 1,
      color || '#E5E7EB',
      map_x ?? 50,
      map_y ?? 50,
      map_width ?? 120,
      map_height ?? 80
    )

    const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(result.lastInsertRowid)
    res.status(201).json({ data: room })
  }
)

router.put(
  '/:id',
  requireAuth,
  [body('name').notEmpty().withMessage('Nome é obrigatório')],
  (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) { res.status(400).json({ error: errors.array()[0].msg }); return }

    const existing = db.prepare('SELECT id FROM rooms WHERE id = ?').get(req.params.id)
    if (!existing) { res.status(404).json({ error: 'Sala não encontrada' }); return }

    const { name, description, floor, color, map_x, map_y, map_width, map_height } = req.body
    db.prepare(
      'UPDATE rooms SET name=?, description=?, floor=?, color=?, map_x=?, map_y=?, map_width=?, map_height=?, updated_at=datetime(\'now\') WHERE id=?'
    ).run(name, description || null, floor || 1, color || '#E5E7EB', map_x ?? 0, map_y ?? 0, map_width ?? 120, map_height ?? 80, req.params.id)

    const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(req.params.id)
    res.json({ data: room })
  }
)

router.delete('/:id', requireAuth, (req: AuthRequest, res: Response) => {
  const existing = db.prepare('SELECT id FROM rooms WHERE id = ?').get(req.params.id)
  if (!existing) { res.status(404).json({ error: 'Sala não encontrada' }); return }

  const portCount = (db.prepare('SELECT COUNT(*) as c FROM network_ports WHERE room_id = ?').get(req.params.id) as { c: number }).c
  if (portCount > 0) {
    res.status(400).json({ error: 'Não é possível excluir sala com portas de rede associadas' })
    return
  }

  db.prepare('DELETE FROM rooms WHERE id = ?').run(req.params.id)
  res.json({ data: { message: 'Sala excluída com sucesso' } })
})

export default router
