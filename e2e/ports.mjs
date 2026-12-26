/** Unusual ports, so the tests can run next to your own backend. */
export const PORTS = { frontend: 4998, backend: 8099, aiService: 8011, s3: 7001, openAi: 7002, ready: 7003, postgres: 55439, redis: 55440 }
export const CONTAINERS = ['neuronix-e2e-postgres', 'neuronix-e2e-redis']
export const BACKEND_LOG = 'test-results/backend.log'
