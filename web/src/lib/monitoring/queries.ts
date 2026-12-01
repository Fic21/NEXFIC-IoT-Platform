
import { db } from "@/prisma/db";

export async function getDeviceById(deviceId: string) {
  return db.orm.public.Devices
    .where({ id: deviceId })
    .select(
      "id",
      "name",
      "deviceKey",
      "deviceType",
      "manufacturer",
      "model",
      "location",
      "status",
    )
    .first();
}

export async function getDeviceParameters(deviceId: string) {
  return db.orm.public.DeviceParameters
    .where({
      deviceId,
      enabled: true,
    })
    .select(
      "id",
      "deviceId",
      "code",
      "name",
      "dataType",
      "unit",
      "description",
      "enabled",
    )
    .all();
}

export async function getDeviceParameterStates(deviceId: string) {
  return db.orm.public.DeviceParameterStates
    .where({ deviceId })
    .select(
      "parameterId",
      "numericValue",
      "stringValue",
      "booleanValue",
      "quality",
      "recordedAt",
      "updatedAt",
    )
    .all();
}

export async function getDeviceConnection(deviceId: string) {
  return db.orm.public.DeviceConnections
    .where({
      deviceId,
      enabled: true,
    })
    .select(
      "connectionStatus",
      "lastConnectedAt",
      "lastAttemptAt",
      "lastError",
    )
    .first();
}
