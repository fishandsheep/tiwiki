import { getPlayerDetail } from '../../services/ti'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id') || ''
  const detail = await getPlayerDetail(id)
  if (!detail) throw createError({ statusCode: 404, statusMessage: 'Player not found' })
  return detail
})
