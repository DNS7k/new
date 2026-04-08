import { config } from './config'
import { migrate } from './db/migrate'
import app from './app'

migrate()

app.listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`)
})
