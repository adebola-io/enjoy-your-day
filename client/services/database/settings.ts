import { dexie } from './dexie';
import type { Db } from './types';

type RecordUserMetadataHandler = Db.Handler<Db.Requests.RecordMetadata>;
type UpdateUsernameHandler = Db.Handler<Db.Requests.UpdateUsername>;
type GetUserUuidHandler = Db.Handler<Db.Requests.GetUserUuid>;
type StoreDeviceTokenHandler = Db.Handler<Db.Requests.StoreDeviceToken>;
type GetDeviceTokenHandler = Db.Handler<Db.Requests.GetDeviceToken>;
type ResetDataHandler = Db.Handler<Db.Requests.ResetAllData>;

/** The app keeps exactly one user record. */
export async function getUser() {
  return dexie.userMetadata.toCollection().first();
}

export async function readUserUuid() {
  return (await getUser())?.uuid ?? '';
}

export async function readDeviceToken() {
  return (await getUser())?.deviceToken ?? null;
}

export const storeDeviceToken: StoreDeviceTokenHandler = async (data) => {
  const user = await getUser();
  if (!user) return false;
  await dexie.userMetadata.update(user.uuid, {
    deviceToken: data.message.deviceToken,
  });
  return true;
};

export const getDeviceToken: GetDeviceTokenHandler = async () => {
  return readDeviceToken();
};

export const recordUserMetadata: RecordUserMetadataHandler = async (data) => {
  const { metadata } = data.message;
  // Recording the user twice (a retried onboarding step, say) keeps the
  // first record, so the start date and uuid never change afterwards.
  await dexie.transaction('rw', dexie.userMetadata, async () => {
    const existing = await dexie.userMetadata.toCollection().first();
    if (existing) {
      await dexie.userMetadata.update(existing.uuid, { name: metadata.name });
    } else {
      await dexie.userMetadata.add(metadata);
    }
  });
  return true;
};

export const updateUsername: UpdateUsernameHandler = async (data) => {
  const user = await getUser();
  if (!user) return false;
  await dexie.userMetadata.update(user.uuid, { name: data.message.username });
  return true;
};

export const getUserUuid: GetUserUuidHandler = async () => {
  return readUserUuid();
};

export const resetAllData: ResetDataHandler = async () => {
  await dexie.transaction(
    'rw',
    [dexie.goals, dexie.userMetadata, dexie.history],
    async () => {
      await dexie.goals.clear();
      await dexie.userMetadata.clear();
      await dexie.history.clear();
    }
  );
  return true;
};
