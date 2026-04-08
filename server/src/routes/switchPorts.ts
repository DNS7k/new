import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import db from '../db'
import { requireAuth, AuthRequest } from '../middleware/auth'

const router = Router()

router.get('/:id', requireAuth, (req: AuthRequest, res: Response) => {
  const port = db.prepare(`
    SELECT sp.*, c.id as connection_id, c.cable_label, np.label as network_port_label
    FROM switch_ports sp
    LEFT JOIN connections c ON c.switch_port_id = sp.id
    LEFT JOIN network_ports np ON np.id = c.network_port_id
    WHERE sp.id = ?
  `).get(req.params.id)
  if (!port) { res.status(404).json({ error: 'Porta de switch não encontrada' }); return }
  res.json({ data: port })
})

router.put(
  '/:id',
  requireAuth,
  [
    body('status').optional().isIn(['available', 'disabled']).withMessage('Status inválido'),
  ],
  (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) { res.status(400).json({ error: errors.array()[0].msg }); return }

    const existing = db.prepare('SELECT * FROM switch_ports WHERE id = ?').get(req.params.id) as
      | { id: number; status: string }
      | undefined
    if (!existing) { res.status(404).json({ error: 'Porta de switch não encontrada' }); return }

    if (existing.status === 'in_use') {
      res.status(400).json({ error: 'Não é possível editar porta em uso. Remova a conexão primeiro.' })
      return
    }

    const { label, status } = req.body
    db.prepare(
      'UPDATE switch_ports SET label = ?, status = ?, updated_at = datetime(\'now\') WHERE id = ?'
    ).run(label || null, status || existing.status, req.params.id)

    const port = db.prepare('SELECT * FROM switch_ports WHERE id = ?').get(req.params.id)
    res.json({ data: port })
  }
)

export default router
