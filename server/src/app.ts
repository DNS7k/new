import express from 'express'
import cors from 'cors'
import authRoutes from './routes/auth'
import dashboardRoutes from './routes/dashboard'
import roomsRoutes from './routes/rooms'
import networkPortsRoutes from './routes/networkPorts'
import racksRoutes from './routes/racks'
import switchesRoutes from './routes/switches'
import switchPortsRoutes from './routes/switchPorts'
import connectionsRoutes from './routes/connections'
import { errorHandler } from './middleware/errorHandler'

const app = express()

app.use(cors())
app.use(express.json())

app.use('/api/auth', authRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/rooms', roomsRoutes)
app.use('/api/network-ports', networkPortsRoutes)
app.use('/api/racks', racksRoutes)
app.use('/api/switches', switchesRoutes)
app.use('/api/switch-ports', switchPortsRoutes)
app.use('/api/connections', connectionsRoutes)

app.use(errorHandler)

export default app
