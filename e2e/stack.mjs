// Starts everything behind the frontend. Playwright runs this; see "End-to-end tests" in the Readme.
import { execFileSync, spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, openSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, resolve } from 'node:path'
import { BACKEND_LOG, CONTAINERS, PORTS } from './ports.mjs'
import { startOpenAi, startS3 } from './stand-ins.mjs'

const backend = resolve(process.env.BACKEND_DIR ?? '../../backend')
const aiService = resolve(process.env.AI_SERVICE_DIR ?? '../../ai-service')

const jarName = existsSync(`${backend}/target`) && readdirSync(`${backend}/target`).find((f) => /^neuronix-backend-.*\.jar$/.test(f))
if (!jarName) throw new Error(`Build the backend first: run "mvnw package -DskipTests" in ${backend}`)
const python = [`${aiService}/.venv/Scripts/python.exe`, `${aiService}/.venv/bin/python`].find((p) => existsSync(p))
if (!python) throw new Error(`Install the ai-service first: run "uv sync" in ${aiService}`)

const docker = (...args) => execFileSync('docker', args, { stdio: ['ignore', 'ignore', 'inherit'] })
docker('rm', '-f', ...CONTAINERS)
docker('run', '-d', '--rm', '--name', CONTAINERS[0], '-e', 'POSTGRES_PASSWORD=local', '-p', `127.0.0.1:${PORTS.postgres}:5432`,
  '-v', `${backend}/docker/init-pgvector.sql:/docker-entrypoint-initdb.d/init.sql:ro`, 'pgvector/pgvector:pg17')
docker('run', '-d', '--rm', '--name', CONTAINERS[1], '-p', `127.0.0.1:${PORTS.redis}:6379`, 'redis:7-alpine')
startS3(PORTS.s3)
startOpenAi(PORTS.openAi)

const pause = (ms) => new Promise((done) => setTimeout(done, ms))
for (let i = 0; ; i++) {
  try { docker('exec', CONTAINERS[0], 'pg_isready', '-h', '127.0.0.1', '-q'); break } catch (e) { if (i > 60) throw e; await pause(500) }
}

const internalToken = randomBytes(32).toString('hex')
mkdirSync(dirname(BACKEND_LOG), { recursive: true })
function start(command, args, cwd, logFile, env) {
  const log = openSync(logFile, 'w')
  const child = spawn(command, args, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', log, log] })
  child.on('exit', (code) => { console.error(`${command} ended with ${code}. See ${logFile}`); process.exit(1) })
}
start('java', ['-jar', `${backend}/target/${jarName}`], '.', BACKEND_LOG, {
  SERVER_PORT: PORTS.backend, SPRING_PROFILES_ACTIVE: 'dev', JWT_SECRET: randomBytes(32).toString('hex'), INTERNAL_TOKEN: internalToken,
  DB_URL: `jdbc:postgresql://127.0.0.1:${PORTS.postgres}/postgres`, DB_USERNAME: 'postgres', DB_PASSWORD: 'local',
  REDIS_URL: `redis://127.0.0.1:${PORTS.redis}`, MAIL_MODE: 'log', APP_CORS_ALLOWED_ORIGINS: `http://localhost:${PORTS.frontend}`,
  OPENAI_API_KEY: 'none', SPRING_AI_OPENAI_BASE_URL: `http://127.0.0.1:${PORTS.openAi}`,
  AWS_ENDPOINT_URL_S3: `http://127.0.0.1:${PORTS.s3}`, AWS_ACCESS_KEY_ID: 'none', AWS_SECRET_ACCESS_KEY: 'none',
  AI_ORCHESTRATOR_ENABLED: 'true', AI_SERVICE_BASE_URL: `http://127.0.0.1:${PORTS.aiService}`,
  AUTH_RATE_LIMIT_PER_MINUTE: 1000, CHAT_RATE_LIMIT_PER_MINUTE: 1000, UPLOAD_RATE_LIMIT_PER_MINUTE: 1000, API_RATE_LIMIT_PER_MINUTE: 10000,
})
start(python, ['-m', 'app'], aiService, 'test-results/ai-service.log', {
  PORT: PORTS.aiService, INTERNAL_TOKEN: internalToken, JAVA_BASE_URL: `http://127.0.0.1:${PORTS.backend}`,
  OPENAI_API_KEY: 'none', OPENAI_BASE_URL: `http://127.0.0.1:${PORTS.openAi}/v1`,
  FAKE_AI: 'false', FAKE_JAVA: 'false', TAVILY_API_KEY: '', MCP_SERVERS: '[]',
  CHECKPOINT_DB_URL: `postgresql://postgres:local@127.0.0.1:${PORTS.postgres}/postgres`,
})

const healthy = (url) => fetch(url).then((r) => r.ok, () => false)
createServer(async (_, response) => {
  const ready = await Promise.all([healthy(`http://127.0.0.1:${PORTS.backend}/actuator/health`), healthy(`http://127.0.0.1:${PORTS.aiService}/health`)])
  response.statusCode = ready.every(Boolean) ? 200 : 503
  response.end()
}).listen(PORTS.ready, '127.0.0.1')
