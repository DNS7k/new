import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import db from '../db'
import { requireAuth, AuthRequest } from '../middleware/auth'

const router = Router()

router.get('/', requireAuth, (_req: AuthRequest, res: Response) => {
  const racks = db.prepare(`
    SELECT r.*, COUNT(s.id) as switch_count
    FROM racks r
    LEFT JOIN switches s ON s.rack_id = r.id
    GROUP BY r.id
    ORDER BY r.name
  `).all()
  res.json({ data: racks })
})

router.get('/:id', requireAuth, (req: AuthRequest, res: Response) => {
  const rack = db.prepare('SELECT * FROM racks WHERE id = ?').get(req.params.id)
  if (!rack) { res.status(404).json({ error: 'Rack não encontrado' }); return }
  res.json({ data: rack })
})

router.post(
  '/',
  requireAuth,
  [body('name').notEmpty().withMessage('Nome é obrigatório')],
  (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) { res.status(400).json({ error: errors.array()[0].msg }); return }

    const { name, location, description } = req.body
    const result = db.prepare(
      'INSERT INTO racks (name, location, description) VALUES (?, ?, ?)'
    ).run(name, location || null, description || null)

    const rack = db.prepare('SELECT * FROM racks WHERE id = ?').get(result.lastInsertRowid)
    res.status(201).json({ data: rack })
  }
)

router.put(
  '/:id',
  requireAuth,
  [body('name').notEmpty().withMessage('Nome é obrigatório')],
  (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) { res.status(400).json({ error: errors.array()[0].msg }); return }

    const existing = db.prepare('SELECT id FROM racks WHERE id = ?').get(req.params.id)
    if (!existing) { res.status(404).json({ error: 'Rack não encontrado' }); return }

    const { name, location, description } = req.body
    db.prepare(
      'UPDATE racks SET name = ?, location = ?, description = ?, updated_at = datetime(\'now\') WHERE id = ?'
    ).run(name, location || null, description || null, req.params.id)

    const rack = db.prepare('SELECT * FROM racks WHERE id = ?').get(req.params.id)
    res.json({ data: rack })
  }
)

router.delete('/:id', requireAuth, (req: AuthRequest, res: Response) => {
  const existing = db.prepare('SELECT id FROM racks WHERE id = ?').get(req.params.id)
  if (!existing) { res.status(404).json({ error: 'Rack não encontrado' }); return }

  const switchCount = (db.prepare('SELECT COUNT(*) as c FROM switches WHERE rack_id = ?').get(req.params.id) as { c: number }).c
  if (switchCount > 0) {
    res.status(400).json({ error: 'Não é possível excluir rack com switches associados' })
    return
  }

  db.prepare('DELETE FROM racks WHERE id = ?').run(req.params.id)
  res.json({ data: { message: 'Rack excluído com sucesso' } })
})

export default router
