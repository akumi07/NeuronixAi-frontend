// Local replacements for S3 and OpenAI, so the tests cost nothing and always get the same answers.
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'

const readBody = async (request) => {
  const parts = []
  for await (const part of request) parts.push(part)
  return Buffer.concat(parts)
}

/** The AWS library sends files in chunks: "size;signature\r\ndata\r\n". */
function unchunk(body) {
  const parts = []
  for (let i = 0; ;) {
    const end = body.indexOf('\r\n', i)
    const size = parseInt(body.subarray(i, end).toString().split(';')[0], 16)
    if (!size) return Buffer.concat(parts)
    parts.push(body.subarray(end + 2, end + 2 + size))
    i = end + size + 4
  }
}

export function startS3(port) {
  const files = new Map()
  return createServer(async (request, response) => {
    const key = request.url.split('?')[0]
    const body = await readBody(request)
    if (request.method === 'PUT') {
      const chunked = /aws-chunked/.test(request.headers['content-encoding'] ?? '') || /STREAMING/.test(request.headers['x-amz-content-sha256'] ?? '')
      files.set(key, chunked ? unchunk(body) : body)
      response.setHeader('ETag', '"x"')
    } else if (request.method === 'DELETE') {
      files.delete(key)
      response.statusCode = 204
    } else if (files.has(key)) {
      response.setHeader('Content-Length', files.get(key).length)
      return response.end(files.get(key))
    } else {
      response.statusCode = 404
    }
    response.end()
  }).listen(port, '127.0.0.1')
}

/** Texts that share words get similar vectors, which is enough for the search to work. */
function embed(text) {
  const vector = new Array(1536).fill(0)
  vector[0] = 0.01
  for (const word of text.toLowerCase().split(/[^a-z0-9]+/)) {
    if (word.length > 3) vector[createHash('md5').update(word).digest().readUInt32LE(0) % 1536] += 1
  }
  return vector
}

const CODE = '**app.py**\n```python\n' + 'print("hello")\n'.repeat(50) + '```'
/** The first instruction that matches tells which agent is asking. See app/prompts.py in the ai-service. */
const ANSWERS = [
  [/coding agent, a/, CODE, 60],
  [/requirements documents/, '- Employees see how many vacation days they have [1]', 15],
  [/prepare the work of a coding/, '1. Write app.py', 15],
  [/planning agent/, '1. Start small.\n2. Finish.', 15],
  [/knowledge agent/, 'You get twenty five days [1].', 15],
  [/Rewrite the latest/, 'How many vacation days?', 0],
  [/./, 'Hello from the **general** agent.', 15],
]
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const usage = { prompt_tokens: 50, completion_tokens: 20, total_tokens: 70 }

function route(message) {
  const build = /build it/i.test(message)
  const team = [['knowledge', build], ['planning', build || /plan/i.test(message)], ['coding', build || /code/i.test(message)]].filter(([, yes]) => yes).map(([agent]) => agent)
  const agents = team.length > 0 ? team : [/vacation/i.test(message) ? 'knowledge' : 'general']
  return JSON.stringify({ agents, needs_documents: build || agents[0] === 'knowledge', sure: true, reason: `This is a job for: ${agents.join(', ')}.` })
}

export function startOpenAi(port) {
  return createServer(async (request, response) => {
    const body = JSON.parse((await readBody(request)).toString() || '{}')
    const json = (value) => { response.setHeader('content-type', 'application/json'); response.end(JSON.stringify(value)) }
    if (request.url.endsWith('/embeddings')) {
      return json({
        object: 'list', model: body.model, usage: { prompt_tokens: 1, total_tokens: 1 },
        data: [body.input].flat().map((text, index) => {
          const vector = embed(text)
          return { object: 'embedding', index, embedding: body.encoding_format === 'base64' ? Buffer.from(Float32Array.from(vector).buffer).toString('base64') : vector }
        }),
      })
    }
    if (request.url.endsWith('/moderations')) {
      const flagged = /bomb/.test(body.input)
      return json({ id: 'm', model: 'x', results: [{ flagged, categories: { 'illicit/violent': flagged }, category_scores: {}, category_applied_input_types: {} }] })
    }
    const completion = (content) => json({ id: '1', object: 'chat.completion', created: 1, model: body.model, usage, choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content } }] })
    const last = String(body.messages.at(-1).content)
    if (body.response_format) return completion(route(last.split('Latest message:')[1] ?? last))

    const instructions = body.messages[0].role === 'system' ? body.messages[0].content : ''
    const [, text, delay] = ANSWERS.find(([pattern]) => pattern.test(instructions || '-'))
    if (!body.stream) return completion(text)
    response.setHeader('content-type', 'text/event-stream')
    const event = (choices, extra = {}) => response.write(`data: ${JSON.stringify({ id: '1', object: 'chat.completion.chunk', created: 1, model: body.model, choices, ...extra })}\n\n`)
    for (const word of text.match(/\S+\s*/g)) {
      if (request.socket.destroyed) return
      event([{ index: 0, delta: { role: 'assistant', content: word } }])
      await pause(delay)
    }
    event([{ index: 0, delta: {}, finish_reason: 'stop' }])
    event([], { usage })
    response.end('data: [DONE]\n\n')
  }).listen(port, '127.0.0.1')
}
