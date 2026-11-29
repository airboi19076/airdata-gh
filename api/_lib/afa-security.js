
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

function getKey() {
  const value = process.env.AFA_DATA_ENCRYPTION_KEY || '';

  if (!/^[a-f0-9]{64}$/i.test(value)) {
    throw new Error('AFA_DATA_ENCRYPTION_KEY must be 64 hexadecimal characters.');
  }

  return Buffer.from(value, 'hex');
}

export function encryptAfaData(data) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', getKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(data), 'utf8'),
    cipher.final()
  ]);

  return [
    iv.toString('base64'),
    cipher.getAuthTag().toString('base64'),
    encrypted.toString('base64')
  ].join('.');
}

export function decryptAfaData(value) {
  const [ivPart, tagPart, dataPart] = String(value).split('.');

  if (!ivPart || !tagPart || !dataPart) {
    throw new Error('Invalid encrypted AFA applicant data.');
  }

  const decipher = createDecipheriv(
    'aes-256-gcm',
    getKey(),
    Buffer.from(ivPart, 'base64')
  );

  decipher.setAuthTag(Buffer.from(tagPart, 'base64'));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataPart, 'base64')),
    decipher.final()
  ]);

  return JSON.parse(decrypted.toString('utf8'));
}
