import { getTeamDetail } from '../../services/ti'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id') || ''
  const detail = await getTeamDetail(id)
  if (!detail) throw createError({ statusCode: 404, statusMessage: 'Team not found' })
  return detail
})
