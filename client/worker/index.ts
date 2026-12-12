// The Enjoy Your Day Worker: serves the app's static files (configured in
// wrangler.toml) and the push notification API under /__api. It replaces
// the Rust server that ran on Hugging Face.
import { Hono } from 'hono';
import { FcmError, sendMessage } from './fcm';
import { checkRegistration, checkSendRequest, sameSecret } from './messages';
import {
  deleteUser,
  findDeviceToken,
  findDueNotifications,
  listUsers,
  saveUser,
} from './store';

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  /** The Firebase service account JSON, for sending through FCM. */
  FIREBASE_SERVICE_ACCOUNT?: string;
  /** Guards the admin routes (listing users, sending a notification). */
  ADMIN_PASSWORD?: string;
}

interface AppTypes {
  Bindings: Env;
}

interface DeleteBody {
  uuid?: unknown;
}

async function readJson(request: Request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export const api = new Hono<AppTypes>()
  .basePath('/__api')
  .get('/', (c) => c.text('The Enjoy Your Day server is running.'))
  .post('/echo', async (c) => c.text(await c.req.text()))
  .post('/register', async (c) => {
    const checked = checkRegistration(await readJson(c.req.raw));
    if (!checked.ok) return c.text(checked.error, 400);
    await saveUser(c.env.DB, checked.value);
    return c.text('OK');
  })
  .delete('/delete', async (c) => {
    const body = (await readJson(c.req.raw)) as DeleteBody | null;
    if (typeof body?.uuid !== 'string' || !body.uuid) {
      return c.text('Expected { uuid }.', 400);
    }
    await deleteUser(c.env.DB, body.uuid);
    return c.body(null, 204);
  })
  .get('/users', async (c) => {
    if (!sameSecret(c.req.query('password') ?? '', c.env.ADMIN_PASSWORD)) {
      return c.text('Unauthorized.', 401);
    }
    return c.json(await listUsers(c.env.DB));
  })
  .post('/notify', async (c) => {
    const checked = checkSendRequest(await readJson(c.req.raw));
    if (!checked.ok) return c.text(checked.error, 400);
    const request = checked.value;
    if (!sameSecret(request.admin_password, c.env.ADMIN_PASSWORD)) {
      return c.text('Unauthorized.', 401);
    }
    const deviceToken = await findDeviceToken(c.env.DB, request.user_uuid);
    if (!deviceToken) return c.text('User not found.', 404);
    try {
      const name = await sendMessage(
        c.env.FIREBASE_SERVICE_ACCOUNT,
        deviceToken,
        request.notification_data
      );
      return c.text(`Successfully sent message: ${name}`);
    } catch (error) {
      return c.text(`Error sending message: ${String(error)}`, 502);
    }
  })
  .notFound((c) => c.text('Not found.', 404));

/** Sends the notifications scheduled for this minute in each time zone. */
async function sendDueNotifications(env: Env, instant: Date) {
  const due = await findDueNotifications(env.DB, instant);
  const results = await Promise.allSettled(
    due.map((item) =>
      sendMessage(env.FIREBASE_SERVICE_ACCOUNT, item.device_token, item.details)
    )
  );
  const forgotten = new Set<string>();
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') return;
    console.error('Error sending message', String(result.reason));
    // A token FCM no longer knows will never work again.
    if (result.reason instanceof FcmError && result.reason.unregistered) {
      forgotten.add(due[index].uuid);
    }
  });
  await Promise.all([...forgotten].map((uuid) => deleteUser(env.DB, uuid)));
}

export default {
  fetch: api.fetch,
  async scheduled(controller, env, context) {
    context.waitUntil(
      sendDueNotifications(env, new Date(controller.scheduledTime))
    );
  },
} satisfies ExportedHandler<Env>;
