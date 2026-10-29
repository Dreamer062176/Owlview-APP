import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { createManifestWatcher } from '@uni-helper/vite-plugin-uni-manifest'

const args = process.argv.slice(2)
const platformIndex = args.indexOf('-p')
process.env.UNI_PLATFORM = platformIndex === -1 ? 'h5' : args[platformIndex + 1]

const watcher = await createManifestWatcher()
await watcher.unwatch()

const { default: UniPages } = await import('@uni-helper/vite-plugin-uni-pages')
await UniPages({
  exclude: ['**/components/**/**.*', '**/sections/**/**.*'],
  dts: 'src/types/uni-pages.d.ts',
}).prepare({ platformSuffix: true })

const uniCli = createRequire(import.meta.url).resolve('@dcloudio/vite-plugin-uni/bin/uni.js')
const child = spawn(process.execPath, [uniCli, ...args], { stdio: 'inherit' })
await new Promise((resolve, reject) => {
  child.once('error', reject)
  child.once('exit', (code) => {
    process.exitCode = code ?? 1
    resolve()
  })
})
