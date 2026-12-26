// Package Vite's single entry and local assets for direct file:// play.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const read = path => readFileSync(path, 'utf8')
const licenses = ['vue', 'three', '@fontsource/noto-sans-sc'].map(name =>
  name + '\n' + read('node_modules/' + name + '/LICENSE')
).join('\n\n')
const types = { webp: 'image/webp', woff2: 'font/woff2' }

function inlineStyles(file) {
  return read(file).replace(/url\(["']?([^"')]+)["']?\)/g, (url, src) => {
    if (src.startsWith('data:')) return url
    const type = types[src.split('.').pop()]
    if (!type) throw Error('Unsupported asset ' + src)
    const data = readFileSync(resolve(dirname(file), src)).toString('base64')
    return 'url(data:' + type + ';base64,' + data + ')'
  })
}

const page = read('dist/index.html')
  .replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/, (_, src) =>
    '<style>' + inlineStyles(resolve('dist', src)) + '</style>')
  .replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/, (_, src) =>
    '<script type="module">' + read(resolve('dist', src)).replaceAll('</script', '<\\/script') + '</script>')

if (!page.includes('<style>') || !page.includes('<script type="module">')) {
  throw Error('Cannot inline the app bundle')
}
writeFileSync('dist/starpaw.html', page + '\n<!--\n' + licenses + '\n-->\n')
