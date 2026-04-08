import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import db from '../db'
import { requireAuth, AuthRequest } from '../middleware/auth'

const router = Router()

router.get('/', requireAuth, (_req: AuthRequest, res: Response) => {
  const switches = db.prepare(`
    SELECT
      sw.*,
      r.name as rack_name,
      COUNT(sp.id) as total_port_rows,
      SUM(CASE WHEN sp.status = 'available' THEN 1 ELSE 0 END) as available_ports,
      SUM(CASE WHEN sp.status = 'in_use'    THEN 1 ELSE 0 END) as used_ports,
      SUM(CASE WHEN sp.status = 'disabled'  THEN 1 ELSE 0 END) as disabled_ports
    FROM switches sw
    LEFT JOIN racks r ON r.id = sw.rack_id
    LEFT JOIN switch_ports sp ON sp.switch_id = sw.id
    GROUP BY sw.id
    ORDER BY sw.name
  `).all()
  res.json({ data: switches })
})

router.get('/:id', requireAuth, (req: AuthRequest, res: Response) => {
  const sw = db.prepare(`
    SELECT sw.*, r.name as rack_name
    FROM switches sw
    LEFT JOIN racks r ON r.id = sw.rack_id
    WHERE sw.id = ?
  `).get(req.params.id)
  if (!sw) { res.status(404).json({ error: 'Switch não encontrado' }); return }
  res.json({ data: sw })
})

router.get('/:id/ports', requireAuth, (req: AuthRequest, res: Response) => {
  const sw = db.prepare('SELECT id FROM switches WHERE id = ?').get(req.params.id)
  if (!sw) { res.status(404).json({ error: 'Switch não encontrado' }); return }

  const ports = db.prepare(`
    SELECT sp.*, c.id as connection_id, c.cable_label, np.label as port_label, np.id as network_port_id
    FROM switch_ports sp
    LEFT JOIN connections c ON c.switch_port_id = sp.id
    LEFT JOIN network_ports np ON np.id = c.network_port_id
    WHERE sp.switch_id = ?
    ORDER BY sp.port_number
  `).all(req.params.id)

  res.json({ data: ports })
})

router.post(
  '/',
  requireAuth,
  [
    body('name').notEmpty().withMessage('Nome é obrigatório'),
    body('total_ports').isInt({ min: 1, max: 512 }).withMessage('Total de portas deve ser entre 1 e 512'),
  ],
  (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) { res.status(400).json({ error: errors.array()[0].msg }); return }

    const { name, rack_id, ip_address, total_ports, description } = req.body
    const totalPorts = parseInt(total_ports, 10)

    const insertSwitch = db.transaction(() => {
      const result = db.prepare(
        'INSERT INTO switches (rack_id, name, ip_address, total_ports, description) VALUES (?, ?, ?, ?, ?)'
      ).run(rack_id || null, name, ip_address || null, totalPorts, description || null)

      const switchId = result.lastInsertRowid
      const insertPort = db.prepare(
        'INSERT INTO switch_ports (switch_id, port_number) VALUES (?, ?)'
      )
      for (let i = 1; i <= totalPorts; i++) {
        insertPort.run(switchId, i)
      }

      return db.prepare('SELECT * FROM switches WHERE id = ?').get(switchId)
    })

    const sw = insertSwitch()
    res.status(201).json({ data: sw })
  }
)

router.put(
  '/:id',
  requireAuth,
  [
    body('name').notEmpty().withMessage('Nome é obrigatório'),
    body('total_ports').isInt({ min: 1, max: 512 }).withMessage('Total de portas deve ser entre 1 e 512'),
  ],
  (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) { res.status(400).json({ error: errors.array()[0].msg }); return }

    const existing = db.prepare('SELECT * FROM switches WHERE id = ?').get(req.params.id) as
      | { id: number; total_ports: number }
      | undefined
    if (!existing) { res.status(404).json({ error: 'Switch não encontrado' }); return }

    const { name, rack_id, ip_address, total_ports, description } = req.body
    const newTotal = parseInt(total_ports, 10)
    const oldTotal = existing.total_ports

    const update = db.transaction(() => {
      db.prepare(
        'UPDATE switches SET rack_id=?, name=?, ip_address=?, total_ports=?, description=?, updated_at=datetime(\'now\') WHERE id=?'
      ).run(rack_id || null, name, ip_address || null, newTotal, description || null, req.params.id)

      if (newTotal > oldTotal) {
        const insertPort = db.prepare('INSERT OR IGNORE INTO switch_ports (switch_id, port_number) VALUES (?, ?)')
        for (let i = oldTotal + 1; i <= newTotal; i++) {
          insertPort.run(req.params.id, i)
        }
      } else if (newTotal < oldTotal) {
        // Only delete ports that are not in use
        db.prepare(
          'DELETE FROM switch_ports WHERE switch_id = ? AND port_number > ? AND status != \'in_use\''
        ).run(req.params.id, newTotal)
      }
    })

    update()
    const sw = db.prepare('SELECT * FROM switches WHERE id = ?').get(req.params.id)
    res.json({ data: sw })
  }
)

router.delete('/:id', requireAuth, (req: AuthRequest, res: Response) => {
  const existing = db.prepare('SELECT id FROM switches WHERE id = ?').get(req.params.id)
  if (!existing) { res.status(404).json({ error: 'Switch não encontrado' }); return }

  db.prepare('DELETE FROM switches WHERE id = ?').run(req.params.id)
  res.json({ data: { message: 'Switch excluído com sucesso' } })
})

export default router
