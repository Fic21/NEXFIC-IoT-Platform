
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/permissions";
import {
  getDeviceById,
  getDeviceParameters,
  getDeviceParameterStates,
  getDeviceConnection,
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

    const [parameters, states, connection] = await Promise.all([
      getDeviceParameters(deviceId),
      getDeviceParameterStates(deviceId),
      getDeviceConnection(deviceId),
    ]);

    const stateMap = new Map(
      states.map((state) => [state.parameterId, state]),
    );

    const mappedParameters = parameters.map((parameter) => {
      const state = stateMap.get(parameter.id);

      return {
        ...parameter,
        state: state
          ? {
              parameterId: state.parameterId,
              numericValue: state.numericValue,
              stringValue: state.stringValue,
              booleanValue: state.booleanValue,
              quality: state.quality,
              recordedAt: state.recordedAt,
              updatedAt: state.updatedAt,
            }
          : null,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        device,
        parameters: mappedParameters,
        connection: connection
          ? {
              protocol: connection.protocol,
              status: connection.connectionStatus,
              lastConnectedAt: connection.lastConnectedAt,
              lastAttemptAt: connection.lastAttemptAt,
              lastError: connection.lastError,
            }
          : null,
      },
    });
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

    console.error("Device dashboard error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil dashboard perangkat." },
      { status: 500 },
    );
  }
}
