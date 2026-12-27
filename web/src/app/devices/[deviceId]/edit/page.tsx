import DeviceWizard from "../../../../components/devices/wizard/DeviceWizard";

export default async function EditDevicePage({
  params,
}: {
  params: Promise<{ deviceId: string }>;
}) {
  const { deviceId } = await params;
  return <DeviceWizard deviceId={deviceId} />;
}
