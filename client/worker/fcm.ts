// Firebase Cloud Messaging (HTTP v1), signed with WebCrypto.
import { type NotificationDetails, toFcmData } from './messages';

interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

export class FcmError extends Error {
  constructor(
    message: string,
    /** The device token is no longer valid and should be forgotten. */
    readonly unregistered = false
  ) {
    super(message);
  }
}

const SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

interface CachedToken {
  value: string;
  expiresAt: number;
  account: string;
}

interface TokenResponse {
  access_token: string;
  expires_in: number;
}

interface SendResponse {
  name: string;
}

let cachedToken: CachedToken | null = null;

function readServiceAccount(json: string | undefined): ServiceAccount {
  if (!json) throw new FcmError('FIREBASE_SERVICE_ACCOUNT is not set.');
  let account: Partial<ServiceAccount>;
  try {
    account = JSON.parse(json);
  } catch {
    throw new FcmError('FIREBASE_SERVICE_ACCOUNT is not valid JSON.');
  }
  if (!account.project_id || !account.client_email || !account.private_key) {
    throw new FcmError('FIREBASE_SERVICE_ACCOUNT is missing fields.');
  }
  return account as ServiceAccount;
}

function base64Url(input: ArrayBuffer | string) {
  const bytes =
    typeof input === 'string'
      ? new TextEncoder().encode(input)
      : new Uint8Array(input);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function importPrivateKey(pem: string) {
  const body = pem
    .replace(/-----(BEGIN|END) PRIVATE KEY-----/g, '')
    .replace(/\\n/g, '')
    .replace(/\s+/g, '');
  const der = Uint8Array.from(atob(body), (char) => char.charCodeAt(0));
  return crypto.subtle.importKey(
    'pkcs8',
    der,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
}

async function accessToken(account: ServiceAccount) {
  const now = Math.floor(Date.now() / 1000);
  if (
    cachedToken &&
    cachedToken.account === account.client_email &&
    cachedToken.expiresAt - 60 > now
  ) {
    return cachedToken.value;
  }
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = base64Url(
    JSON.stringify({
      iss: account.client_email,
      scope: SCOPE,
      aud: TOKEN_URL,
      iat: now,
      exp: now + 3600,
    })
  );
  const key = await importPrivateKey(account.private_key);
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(`${header}.${claims}`)
  );
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${header}.${claims}.${base64Url(signature)}`,
    }),
  });
  if (!response.ok) {
    throw new FcmError(
      `Could not get an FCM access token (${response.status}).`
    );
  }
  const result = (await response.json()) as TokenResponse;
  cachedToken = {
    value: result.access_token,
    expiresAt: now + result.expires_in,
    account: account.client_email,
  };
  return result.access_token;
}

/** Sends one notification to one device. Returns FCM's message name. */
export async function sendMessage(
  serviceAccountJson: string | undefined,
  deviceToken: string,
  details: NotificationDetails
) {
  const account = readServiceAccount(serviceAccountJson);
  const token = await accessToken(account);
  const response = await fetch(
    `https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: {
          token: deviceToken,
          notification: { title: details.title, body: details.body },
          data: toFcmData(details),
        },
      }),
    }
  );
  if (response.ok) {
    const result = (await response.json()) as SendResponse;
    return result.name;
  }
  const text = await response.text();
  const unregistered = response.status === 404 || text.includes('UNREGISTERED');
  throw new FcmError(
    `FCM rejected the message (${response.status}): ${text.slice(0, 300)}`,
    unregistered
  );
}
