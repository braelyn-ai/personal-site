import { statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const publicBucket = 'https://braelyn.t3.storage.dev/desk'
const blog = 'https://blog.braelyn.ai'

// Prefer a hydrated checkout. The Docker context omits the originals, while a
// clone without LFS has tiny pointer files. Serve those via Vite's own origin
// so phones on the LAN and localhost ports outside the CDN allowlist work too.
export function media(env) {
  const sample = statSync(fileURLToPath(new URL('./public/ipod_classic.glb', import.meta.url)), { throwIfNoEntry: false })
  const pointers = sample && sample.size < 200
  const bucket = env.VITE_BUCKET_URL || (!sample ? publicBucket : pointers ? '/desk' : '')
  const proxy = {
    '/api/blog/': {
      target: env.VITE_BLOG_API_URL || blog,
      changeOrigin: true,
      rewrite: path => path.slice('/api/blog'.length),
    },
  }
  if (bucket === '/desk') {
    proxy['/desk/'] = { target: new URL(publicBucket).origin, changeOrigin: true }
  }
  return {
    define: {
      'import.meta.env.VITE_BUCKET_URL': JSON.stringify(bucket),
      'import.meta.env.VITE_BLOG_API_URL': JSON.stringify(env.VITE_BLOG_API_URL || (pointers ? '/api/blog' : blog)),
    },
    server: { proxy },
  }
}
