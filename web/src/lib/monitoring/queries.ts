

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

      "dataCategory",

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

      "protocol",

      "connectionStatus",

      "lastConnectedAt",

      "lastAttemptAt",

      "lastError",

    )

    .first();

}



export type DeviceEndpointGroup = {

  connectionId: string;

  endpointId: string;

  name: string;

  method: string;

  path: string;

  pollingIntervalMs: number;

  parameterIds: string[];

  dataCategory: string;

  fieldMappings: import("./types").EndpointFieldMapping[];

  payload: unknown | null;

  collectedAt: Date | string | null;

  events: Array<Omit<import("./types").EndpointEvent, "occurredAt" | "receivedAt"> & { occurredAt: Date | string | null; receivedAt: Date | string }>;

};



export async function getDeviceEndpointGroups(

  deviceId: string,

): Promise<DeviceEndpointGroup[]> {

  const connections = await db.orm.public.DeviceConnections

    .where({

      deviceId,

      enabled: true,

      protocol: "rest",

    })

    .select("id")

    .all();



  const groups: DeviceEndpointGroup[] = [];



  for (const connection of connections) {

    const configuration = await db.orm.public.RestApiConfigurations

      .where({ connectionId: connection.id })

      .select("id")

      .first();



    if (!configuration) continue;



    const endpoints = await db.orm.public.RestApiEndpoints

      .where({

        configurationId: configuration.id,

        enabled: true,

      })

      .select(

        "id",

        "name",

        "method",

        "path",

        "pollingIntervalMs",

        "dataCategory",

        "fieldMappings",

      )

      .all();



    for (const endpoint of endpoints) {

      const endpointData = await db.orm.public.RestApiEndpointData

        .where({ endpointId: endpoint.id })

        .select("payload", "collectedAt")

        .first();



      const endpointEvents = await db.orm.public.RestApiEndpointEvents

        .where({ endpointId: endpoint.id })

        .select("id", "eventType", "severity", "payload", "occurredAt", "receivedAt")

        .all();



      const mappings = await db.orm.public.RestApiParameterMappings

        .where({ endpointId: endpoint.id })

        .select("sourceId")

        .all();



      const parameterIds: string[] = [];



      for (const mapping of mappings) {

        const source = await db.orm.public.DeviceParameterSources

          .where({

            id: mapping.sourceId,

            connectionId: connection.id,

            enabled: true,

          })

          .select("parameterId")

          .first();



        if (source && !parameterIds.includes(source.parameterId)) {

          parameterIds.push(source.parameterId);

        }

      }



      groups.push({

        connectionId: connection.id,

        endpointId: endpoint.id,

        name: endpoint.name,

        method: endpoint.method,

        path: endpoint.path,

        pollingIntervalMs: endpoint.pollingIntervalMs,

        parameterIds,

        dataCategory: endpoint.dataCategory,

        fieldMappings: Array.isArray(endpoint.fieldMappings)

          ? endpoint.fieldMappings

          : [],

        payload: endpointData?.payload ?? null,

        collectedAt: endpointData?.collectedAt ?? null,

        events: endpointEvents

          .sort((a, b) =>

            new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime()

          )

          .slice(0, 50),

      });

    }

  }







  return groups;

}
