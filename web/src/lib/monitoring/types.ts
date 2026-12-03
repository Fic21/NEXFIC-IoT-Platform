export type MonitoringEndpoint = {
  connectionId: string;
  endpointId: string;
  name: string;
  method: string;
  path: string;
  pollingIntervalMs: number;
  parameterIds: string[];
};

export type DeviceParameter = {
  id: string;
  deviceId: string;
  code: string;
  name: string;
  dataType: string;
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
