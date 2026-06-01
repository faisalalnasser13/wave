import { execSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'

function git(command, fallback = '') {
  try {
    return execSync(command, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    return fallback
  }
}

const buildTime = new Date().toISOString()
const gitSha = git('git rev-parse --short HEAD', 'nogit')
const dirty = git('git status --porcelain', '') ? '-dirty' : ''
const version = `${buildTime.replace(/[-:.TZ]/g, '').slice(0, 14)}-${gitSha}${dirty}`

const info = {
  version,
  buildTime,
  gitSha,
  dirty: Boolean(dirty),
  appName: 'arabic-wavelength',
  minClientVersion: process.env.MIN_CLIENT_VERSION || null,
  forceReload: process.env.FORCE_RELOAD === 'true',
}

mkdirSync('src', { recursive: true })
mkdirSync('public', { recursive: true })

writeFileSync(
  'src/buildInfo.js',
  `export const BUILD_INFO = ${JSON.stringify(info, null, 2)}\n`,
)

writeFileSync('public/version.json', `${JSON.stringify(info, null, 2)}\n`)

console.log(`Wrote build version ${version}`)
