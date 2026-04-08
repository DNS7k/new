import { Router, Request, Response } from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { body, validationResult } from 'express-validator'
import db from '../db'
import { config } from '../config'
import { requireAuth, AuthRequest } from '../middleware/auth'

const router = Router()

router.post(
  '/login',
  [body('username').notEmpty(), body('password').notEmpty()],
  (req: Request, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      res.status(400).json({ error: 'Usuário e senha são obrigatórios' })
      return
    }

    const { username, password } = req.body
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as
      | { id: number; username: string; password: string }
      | undefined

    if (!user || !bcrypt.compareSync(password, user.password)) {
      res.status(401).json({ error: 'Usuário ou senha incorretos' })
      return
    }

    const token = jwt.sign({ id: user.id, username: user.username }, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn,
    } as jwt.SignOptions)

    res.json({ data: { token, username: user.username, expiresIn: config.jwtExpiresIn } })
  }
)

router.get('/me', requireAuth, (req: AuthRequest, res: Response) => {
  res.json({ data: { username: req.user?.username } })
})

export default router
