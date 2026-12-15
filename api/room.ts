import { neon } from '@neondatabase/serverless'
import { handle, type Row } from '../server/room.ts'
export default {
  async fetch(req: Request) {
    return handle(req, async (statement, values) => {
      const sql = neon(process.env.QUIZ_DATABASE_URL!)
      return (await sql.query(statement, values)) as Row[]
    })
  },
}
