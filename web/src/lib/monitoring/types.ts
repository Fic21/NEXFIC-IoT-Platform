
export type EndpointCategory =
  | "telemetry"
  | "device_info"
  | "operational"
  | "events";

export type EndpointFieldMapping = {
  fieldKey: string;
  fieldName: string;
  dataType: "number" | "string" | "boolean";
  externalKey: string;
  jsonPath: string;
  priority: number;
  enabled: boolean;
};

export type EndpointEvent = {
  id: string;
  eventType: string | null;
  severity: string | null;
  payload: unknown;
  occurredAt: string | null;
  receivedAt: string;
};

export type MonitoringEndpoint = {
  connectionId: string;
  endpointId: string;
  name: string;
  method: string;
  path: string;
  pollingIntervalMs: number;
  parameterIds: string[];
  dataCategory: EndpointCategory;
  fieldMappings: EndpointFieldMapping[];
  payload: unknown | null;
  collectedAt: string | null;
  events: EndpointEvent[];
};

export type DeviceParameter = {
  id: string;
  deviceId: string;
  code: string;
  name: string;
  dataType: string;
  dataCategory: EndpointCategory;
  unit: string | null;
  description: string | null;
  enabled: boolean;
};

export type ParameterState = {
  parameterId: string;
  numericValue: number | null;
  stringValue: string | null;
  booleanValue: boolean | null;
  quality: string;
  recordedAt: string | null;
  updatedAt: string;
};

export type MonitoringParameter = DeviceParameter & {
  state: ParameterState | null;
};

export type MonitoringDevice = {
  id: string;
  name: string;
  deviceKey: string;
  deviceType: string;
  manufacturer: string | null;
  model: string | null;
  location: string | null;
  status: string;
};

export type DashboardResponse = {
  success: boolean;
  data: {
    device: MonitoringDevice;
    parameters: MonitoringParameter[];
    connection: {
      protocol: string;
      status: string;
      lastConnectedAt: string | null;
      lastAttemptAt: string | null;
      lastError: string | null;
    } | null;
  };
};

export type LatestResponse = {
  success: boolean;
  data: {
    deviceStatus: string;
    parameters: MonitoringParameter[];
    endpoints: MonitoringEndpoint[];
    pollingIntervalMs: number;
    serverTime: string;
  };
};

export type HistoryPoint = {
  recordedAt: string;
  value: number;
  quality: string;
};

export type HistoryResponse = {
  success: boolean;
  data: {
    parameter: {
      id: string;
      code: string;
      name: string;
      unit: string | null;
      dataType: string;
    };
    points: HistoryPoint[];
  };
};
