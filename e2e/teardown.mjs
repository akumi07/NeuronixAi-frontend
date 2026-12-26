import { execFileSync } from 'node:child_process'
import { CONTAINERS } from './ports.mjs'

export default () => { execFileSync('docker', ['rm', '-f', ...CONTAINERS], { stdio: 'ignore' }) }
