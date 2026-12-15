-- Stores category-specific REST Pull field mapping definitions per endpoint.
ALTER TABLE public.rest_api_endpoints
ADD COLUMN IF NOT EXISTS field_mappings json;
