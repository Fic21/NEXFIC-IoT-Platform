CREATE TABLE public.dashboard_layouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  device_id uuid NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
  name varchar(120) NOT NULL DEFAULT 'Default',
  layout_config json NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT now(),
  updated_at timestamptz(6) NOT NULL DEFAULT now(),
  CONSTRAINT dashboard_layouts_user_device_key UNIQUE (user_id, device_id)
);

CREATE INDEX dashboard_layouts_device_id_idx
  ON public.dashboard_layouts(device_id);
