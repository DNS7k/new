import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import db from '../db'
import { requireAuth, AuthRequest } from '../middleware/auth'

const router = Router()

router.get('/', requireAuth, (_req: AuthRequest, res: Response) => {
  const connections = db.prepare(`
    SELECT
      c.*,
      np.label as network_port_label,
      np.id    as network_port_id,
      r.name   as room_name,
      sp.port_number as switch_port_number,
      sw.name  as switch_name,
      sw.id    as switch_id
    FROM connections c
    JOIN network_ports np ON np.id = c.network_port_id
    JOIN rooms r ON r.id = np.room_id
    JOIN switch_ports sp ON sp.id = c.switch_port_id
    JOIN switches sw ON sw.id = sp.switch_id
    ORDER BY r.name, np.label
  `).all()
  res.json({ data: connections })
})

router.get('/:id', requireAuth, (req: AuthRequest, res: Response) => {
  const conn = db.prepare(`
    SELECT
      c.*,
      np.label as network_port_label,
      r.name   as room_name,
      sp.port_number as switch_port_number,
      sw.name  as switch_name
    FROM connections c
    JOIN network_ports np ON np.id = c.network_port_id
    JOIN rooms r ON r.id = np.room_id
    JOIN switch_ports sp ON sp.id = c.switch_port_id
    JOIN switches sw ON sw.id = sp.switch_id
    WHERE c.id = ?
  `).get(req.params.id)
  if (!conn) { res.status(404).json({ error: 'Conexão não encontrada' }); return }
  res.json({ data: conn })
})

router.post(
  '/',
  requireAuth,
  [
    body('network_port_id').isInt().withMessage('Porta de rede é obrigatória'),
    body('switch_port_id').isInt().withMessage('Porta de switch é obrigatória'),
  ],
  (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) { res.status(400).json({ error: errors.array()[0].msg }); return }

    const { network_port_id, switch_port_id, cable_label, notes } = req.body

    const netPort = db.prepare('SELECT * FROM network_ports WHERE id = ?').get(network_port_id) as
      | { id: number; status: string }
      | undefined
    if (!netPort) { res.status(400).json({ error: 'Porta de rede não encontrada' }); return }
    if (netPort.status !== 'free') {
      res.status(400).json({ error: `Porta de rede não está livre (status: ${netPort.status})` })
      return
    }

    const swPort = db.prepare('SELECT * FROM switch_ports WHERE id = ?').get(switch_port_id) as
      | { id: number; status: string }
      | undefined
    if (!swPort) { res.status(400).json({ error: 'Porta de switch não encontrada' }); return }
    if (swPort.status !== 'available') {
      res.status(400).json({ error: `Porta de switch não está disponível (status: ${swPort.status})` })
      return
    }

    const result = db.prepare(
      'INSERT INTO connections (network_port_id, switch_port_id, cable_label, notes) VALUES (?, ?, ?, ?)'
    ).run(network_port_id, switch_port_id, cable_label || null, notes || null)

    const conn = db.prepare(`
      SELECT c.*, np.label as network_port_label, r.name as room_name,
             sp.port_number as switch_port_number, sw.name as switch_name
      FROM connections c
      JOIN network_ports np ON np.id = c.network_port_id
      JOIN rooms r ON r.id = np.room_id
      JOIN switch_ports sp ON sp.id = c.switch_port_id
      JOIN switches sw ON sw.id = sp.switch_id
      WHERE c.id = ?
    `).get(result.lastInsertRowid)

    res.status(201).json({ data: conn })
  }
)

router.put(
  '/:id',
  requireAuth,
  [],
  (req: AuthRequest, res: Response) => {
    const existing = db.prepare('SELECT id FROM connections WHERE id = ?').get(req.params.id)
    if (!existing) { res.status(404).json({ error: 'Conexão não encontrada' }); return }

    const { cable_label, notes } = req.body
    db.prepare(
      'UPDATE connections SET cable_label=?, notes=?, updated_at=datetime(\'now\') WHERE id=?'
    ).run(cable_label || null, notes || null, req.params.id)

    const conn = db.prepare(`
      SELECT c.*, np.label as network_port_label, r.name as room_name,
             sp.port_number as switch_port_number, sw.name as switch_name
      FROM connections c
      JOIN network_ports np ON np.id = c.network_port_id
      JOIN rooms r ON r.id = np.room_id
      JOIN switch_ports sp ON sp.id = c.switch_port_id
      JOIN switches sw ON sw.id = sp.switch_id
      WHERE c.id = ?
    `).get(req.params.id)

    res.json({ data: conn })
  }
)

router.delete('/:id', requireAuth, (req: AuthRequest, res: Response) => {
  const existing = db.prepare('SELECT id FROM connections WHERE id = ?').get(req.params.id)
  if (!existing) { res.status(404).json({ error: 'Conexão não encontrada' }); return }

  db.prepare('DELETE FROM connections WHERE id = ?').run(req.params.id)
  res.json({ data: { message: 'Conexão removida com sucesso' } })
})

export default router
