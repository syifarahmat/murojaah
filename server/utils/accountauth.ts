import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, keyLength: number) => Promise<Buffer>
const PASSWORD_KEY_LENGTH_BYTES = 64
const MINIMUM_PASSWORD_LENGTH = 8
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/* Hash A Password With A Random Salt Using Node Scrypt, Stored As Salt Colon Hash In Hex. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const hash = await scryptAsync(password, salt, PASSWORD_KEY_LENGTH_BYTES)
  return `${salt.toString('hex')}:${hash.toString('hex')}`
}

/* Compare A Password With A Stored Hash In Constant Time. */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [saltHex, hashHex] = storedHash.split(':')
  if (!saltHex || !hashHex) {
    return false
  }
  const expectedHash = Buffer.from(hashHex, 'hex')
  const actualHash = await scryptAsync(password, Buffer.from(saltHex, 'hex'), expectedHash.length)
  return timingSafeEqual(expectedHash, actualHash)
}

/* Validate The Untrusted Credentials Body, Email Is Lower Cased So Accounts Are Case Insensitive. */
export function validateCredentials(body: Record<string, unknown>): { email: string, password: string } {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    throw createError({ statusCode: 422, statusMessage: 'Format email tidak valid' })
  }
  if (password.length < MINIMUM_PASSWORD_LENGTH || password.length > 200) {
    throw createError({ statusCode: 422, statusMessage: `Kata sandi minimal ${MINIMUM_PASSWORD_LENGTH} karakter` })
  }
  return { email, password }
}
