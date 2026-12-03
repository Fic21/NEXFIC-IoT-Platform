
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/permissions";
import {
  getDeviceById,
  getDeviceParameters,
  getDeviceParameterStates,
  getDeviceEndpointGroups,
} from "@/lib/monitoring/queries";

type RouteContext = {
  params: Promise<{ deviceId: string }>;
};

export async function GET(
  _request: Request,
  { params }: RouteContext,
) {
  try {
    await requireAdmin();

    const { deviceId } = await params;

    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        deviceId,
      )
    ) {
      return NextResponse.json(
        { success: false, message: "ID perangkat tidak valid." },
        { status: 400 },
      );
    }

    const device = await getDeviceById(deviceId);

    if (!device) {
      return NextResponse.json(
        { success: false, message: "Perangkat tidak ditemukan." },
        { status: 404 },
      );
    }

    const [parameters, states, endpoints] = await Promise.all([
      getDeviceParameters(deviceId),
      getDeviceParameterStates(deviceId),
      getDeviceEndpointGroups(deviceId),
    ]);

    const stateMap = new Map(
      states.map((state) => [state.parameterId, state]),
    );

    const mappedParameters = parameters.map((parameter) => ({
      ...parameter,
      state: stateMap.get(parameter.id) ?? null,
    }));

    const pollingIntervalMs =
      endpoints.length > 0
        ? Math.min(
            ...endpoints.map((endpoint) =>
              Math.max(1000, endpoint.pollingIntervalMs),
            ),
          )
        : 5000;

    return NextResponse.json(
      {
        success: true,
        data: {
          deviceStatus: device.status,
          parameters: mappedParameters,
          endpoints,
          pollingIntervalMs,
          serverTime: new Date().toISOString(),
        },
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      },
    );
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "UNAUTHENTICATED") {
        return NextResponse.json(
          { success: false, message: "Silakan login terlebih dahulu." },
          { status: 401 },
        );
      }

      if (error.message === "FORBIDDEN") {
        return NextResponse.json(
          { success: false, message: "Akses ditolak." },
          { status: 403 },
        );
      }
    }

    console.error("Device latest values error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil nilai terbaru." },
      { status: 500 },
    );
  }
}
