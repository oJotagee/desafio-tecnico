process.env.NODE_ENV = 'test'

process.env.DATABASE_URL = 'postgresql://user:password@localhost:5432/test'

process.env.JWT_SECRET = 'test-secret-with-at-least-32-characters'

process.env.CORS_ORIGIN = 'http://localhost:3000'

process.env.JUNTOSEFAZ_API_URL = 'https://gateway.test/api/v1'

process.env.JUNTOSEFAZ_TOKEN = 'test-token'

process.env.JUNTOSEFAZ_WEBHOOK_SECRET = 'test-webhook-secret-with-32-characters'
