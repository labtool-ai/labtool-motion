import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../dist/', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.bin': 'application/octet-stream',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
}
export function serve(port = 0) {
  const server = http.createServer((req, res) => {
    try {
      if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end()
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      const file = path.resolve(root, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''))
      if (
        !file.startsWith(root) ||
        !fs.realpathSync(file).startsWith(root) ||
        !fs.statSync(file).isFile()
      )
        throw Error()
      res.writeHead(200, {
        'Content-Type': types[path.extname(file)] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
      })
      if (req.method === 'HEAD') return res.end()
      fs.createReadStream(file)
        .on('error', () => res.destroy())
        .pipe(res)
    } catch {
      res.writeHead(404).end('Not found')
    }
  })
  return new Promise((resolve, reject) =>
    server.on('error', reject).listen(port, '127.0.0.1', () => resolve(server)),
  )
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!fs.existsSync(root + 'index.html')) throw Error('Run npm run build first.')
  const server = await serve(Number(process.env.PORT || 4196))
  console.log('LabTool Motion running at http://127.0.0.1:' + server.address().port + '/')
}
