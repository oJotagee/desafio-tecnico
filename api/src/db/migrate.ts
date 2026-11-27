import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'

import { env } from '../config/env'

// Applies ./drizzle at container start; the image has no drizzle-kit (dev dependency).
const db = drizzle(env.DATABASE_URL)

await migrate(db, { migrationsFolder: `${import.meta.dir}/../../drizzle` })

await db.$client.end()

console.log('Migrations applied')
