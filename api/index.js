import { apiHandler } from '../server.mjs'

export default function handler(req, res) {
  const path = Array.isArray(req.query?.path) ? req.query.path.join('/') : req.query?.path
  if (path) {
    const url = new URL(req.url, 'http://localhost')
    url.pathname = `/api/${path}`
    url.searchParams.delete('path')
    req.url = `${url.pathname}${url.search}`
  }
  return apiHandler(req, res)
}
