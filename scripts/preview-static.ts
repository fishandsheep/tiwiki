import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

const root = resolve(process.cwd(), '.output/public')
const hostArg = process.argv.find((arg) => arg.startsWith('--host='))
const portArg = process.argv.find((arg) => arg.startsWith('--port='))
const host = hostArg ? hostArg.slice('--host='.length) : process.env.HOST || '127.0.0.1'
const port = Number(portArg ? portArg.slice('--port='.length) : process.env.PORT || 3000)

function resolveStaticFile(pathname: string): { path: string; status: number } {
  const decoded = decodeURIComponent(pathname).replace(/^\/+/, '')
  const candidate = resolve(root, decoded)
  if (candidate !== root && !candidate.startsWith(`${root}${sep}`)) {
    return { path: resolve(root, '404.html'), status: 404 }
  }
  if (existsSync(candidate) && statSync(candidate).isFile()) {
    return { path: candidate, status: 200 }
  }
  const indexCandidate = resolve(candidate, 'index.html')
  if (existsSync(indexCandidate) && statSync(indexCandidate).isFile()) {
    return { path: indexCandidate, status: 200 }
  }
  const htmlCandidate = `${candidate}.html`
  if (existsSync(htmlCandidate) && statSync(htmlCandidate).isFile()) {
    return { path: htmlCandidate, status: 200 }
  }
  return { path: resolve(root, '404.html'), status: 404 }
}

const server = createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${host}:${port}`)
  if (url.pathname.startsWith('/_vercel/speed-insights/')) {
    res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' })
    res.end('')
    return
  }
  const { path, status } = resolveStaticFile(url.pathname)
  if (!existsSync(path)) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
    res.end('Not Found')
    return
  }
  const contentType = MIME_TYPES[extname(path).toLowerCase()] || 'application/octet-stream'
  res.writeHead(status, { 'content-type': contentType })
  createReadStream(path).pipe(res)
})

server.listen(port, host, () => {
  console.log(`Static preview listening at http://${host}:${port}`)
})
