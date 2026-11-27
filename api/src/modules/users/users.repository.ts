import { eq } from 'drizzle-orm'

import { db } from '../../db'
import { userSchema } from '../../db/schema'

type NewUser = typeof userSchema.$inferInsert

export type UserRow = typeof userSchema.$inferSelect

export const usersRepository = {
  async create(data: NewUser): Promise<UserRow> {
    const [user] = await db.insert(userSchema).values(data).returning()

    return user as UserRow
  },

  async findByEmail(email: string): Promise<UserRow | undefined> {
    const [user] = await db.select().from(userSchema).where(eq(userSchema.email, email)).limit(1)

    return user
  },

  async findById(id: string): Promise<UserRow | undefined> {
    const [user] = await db.select().from(userSchema).where(eq(userSchema.id, id)).limit(1)

    return user
  },
}
