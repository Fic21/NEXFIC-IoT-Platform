--
-- PostgreSQL database dump
--

\restrict 3PtdKcalmwgrHFtKwgFjAR5220RoPR5q8UvFZaPI7AblIABrw2KnnYECLOo7cLu

-- Dumped from database version 18.7 (Debian 18.7-1.pgdg13+5)
-- Dumped by pg_dump version 18.7 (Debian 18.7-1.pgdg13+5)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: prisma_contract; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA prisma_contract;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: contract; Type: TABLE; Schema: prisma_contract; Owner: -
--

CREATE TABLE prisma_contract.contract (
    core_hash text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    contract_json jsonb NOT NULL
);


--
-- Name: ledger; Type: TABLE; Schema: prisma_contract; Owner: -
--

CREATE TABLE prisma_contract.ledger (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    space text NOT NULL,
    migration_name text NOT NULL,
    migration_hash text NOT NULL,
    origin_core_hash text,
    origin_profile_hash text,
    destination_core_hash text NOT NULL,
    destination_profile_hash text,
    operations jsonb NOT NULL
);


--
-- Name: ledger_id_seq; Type: SEQUENCE; Schema: prisma_contract; Owner: -
--

CREATE SEQUENCE prisma_contract.ledger_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: ledger_id_seq; Type: SEQUENCE OWNED BY; Schema: prisma_contract; Owner: -
--

ALTER SEQUENCE prisma_contract.ledger_id_seq OWNED BY prisma_contract.ledger.id;


--
-- Name: marker; Type: TABLE; Schema: prisma_contract; Owner: -
--

CREATE TABLE prisma_contract.marker (
    space text DEFAULT 'app'::text NOT NULL,
    core_hash text NOT NULL,
    profile_hash text NOT NULL,
    contract_json jsonb,
    canonical_version integer,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    app_tag text,
    meta jsonb DEFAULT '{}'::jsonb NOT NULL,
    invariants text[] DEFAULT '{}'::text[] NOT NULL
);


--
-- Name: alert_assignments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alert_assignments (
    alert_id uuid NOT NULL,
    assigned_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    assigned_by_user_id uuid,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL
);


--
-- Name: alert_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alert_events (
    actor_user_id uuid,
    alert_id uuid NOT NULL,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    details json,
    event_type character varying(40) NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL
);


--
-- Name: alert_notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alert_notifications (
    alert_id uuid NOT NULL,
    channel character varying(20) NOT NULL,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    error text,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    read_at timestamp(6) with time zone,
    sent_at timestamp(6) with time zone,
    status character varying(20) DEFAULT 'PENDING'::character varying NOT NULL,
    user_id uuid NOT NULL
);


--
-- Name: alert_rules; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alert_rules (
    category character varying(30) NOT NULL,
    condition character varying(30) NOT NULL,
    configuration json,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    created_by_user_id uuid,
    device_id uuid,
    enabled boolean DEFAULT true NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(120) NOT NULL,
    parameter_id uuid,
    severity character varying(20) NOT NULL,
    threshold double precision,
    updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
);


--
-- Name: alerts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alerts (
    acknowledged_at timestamp(6) with time zone,
    acknowledged_by_user_id uuid,
    category character varying(30) NOT NULL,
    connection_id uuid,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    device_id uuid,
    fingerprint character varying(255) NOT NULL,
    first_seen_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    last_seen_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    message text NOT NULL,
    occurrence_count integer DEFAULT 1 NOT NULL,
    resolved_at timestamp(6) with time zone,
    resolved_by_user_id uuid,
    rule_id uuid,
    severity character varying(20) NOT NULL,
    status character varying(20) DEFAULT 'ACTIVE'::character varying NOT NULL,
    title character varying(180) NOT NULL,
    updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
);


--
-- Name: connection_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.connection_events (
    connection_id uuid NOT NULL,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    details json,
    event_type character varying(40) NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    message text,
    status character varying(20) NOT NULL
);


--
-- Name: connection_secrets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.connection_secrets (
    authentication_tag text NOT NULL,
    ciphertext text NOT NULL,
    connection_id uuid NOT NULL,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    key_version integer NOT NULL,
    nonce text NOT NULL,
    secret_type character varying(40) NOT NULL,
    updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
);


--
-- Name: device_connections; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.device_connections (
    connection_status character varying(20) DEFAULT 'unknown'::character varying NOT NULL,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp(6) with time zone,
    deleted_by_user_id uuid,
    deletion_reason text,
    device_id uuid NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    last_attempt_at timestamp(6) with time zone,
    last_connected_at timestamp(6) with time zone,
    last_error text,
    name character varying(120) NOT NULL,
    protocol character varying(30) NOT NULL,
    retry_count integer DEFAULT 0 NOT NULL,
    updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
);


--
-- Name: device_parameter_sources; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.device_parameter_sources (
    connection_id uuid NOT NULL,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    external_key text NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    is_primary boolean DEFAULT false NOT NULL,
    parameter_id uuid NOT NULL,
    priority integer DEFAULT 1 NOT NULL,
    source_type character varying(30) NOT NULL
);


--
-- Name: device_parameter_states; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.device_parameter_states (
    boolean_value boolean,
    device_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    numeric_value double precision,
    parameter_id uuid NOT NULL,
    quality character varying(20) DEFAULT 'unknown'::character varying NOT NULL,
    recorded_at timestamp(6) with time zone,
    string_value text,
    updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
);


--
-- Name: device_parameters; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.device_parameters (
    code character varying(100) NOT NULL,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    data_type character varying(30) NOT NULL,
    description text,
    device_id uuid NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(120) NOT NULL,
    unit character varying(30),
    updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
);


--
-- Name: device_telemetry; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.device_telemetry (
    boolean_value boolean,
    connection_id uuid,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    device_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    numeric_value double precision,
    parameter_id uuid NOT NULL,
    quality character varying(20) DEFAULT 'good'::character varying NOT NULL,
    recorded_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    source_id uuid,
    string_value text
);


--
-- Name: devices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.devices (
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    description text,
    device_key character varying(100) NOT NULL,
    device_type character varying(80) NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(120) NOT NULL,
    owner_user_id uuid,
    status character varying(20) DEFAULT 'offline'::character varying NOT NULL,
    updated_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    location character varying(255),
    manufacturer character varying(120),
    model character varying(120)
);


--
-- Name: modbus_configurations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.modbus_configurations (
    baud_rate integer,
    byte_order character varying(10) DEFAULT 'ABCD'::character varying NOT NULL,
    connection_id uuid NOT NULL,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    data_bits integer,
    host text,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    parity character varying(10),
    port integer,
    serial_port text,
    stop_bits integer,
    timeout_ms integer DEFAULT 3000 NOT NULL,
    transport character varying(10) NOT NULL,
    unit_id integer DEFAULT 1 NOT NULL,
    updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
);


--
-- Name: modbus_parameter_mappings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.modbus_parameter_mappings (
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    register_mapping_id uuid NOT NULL,
    source_id uuid NOT NULL
);


--
-- Name: modbus_register_mappings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.modbus_register_mappings (
    address integer NOT NULL,
    configuration_id uuid NOT NULL,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    data_type character varying(30) NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    function_code integer NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(120) NOT NULL,
    polling_interval_ms integer DEFAULT 5000 NOT NULL,
    register_count integer DEFAULT 1 NOT NULL,
    scale double precision DEFAULT 1 NOT NULL,
    value_offset double precision DEFAULT 0 NOT NULL
);


--
-- Name: mqtt_configurations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mqtt_configurations (
    broker_host text NOT NULL,
    broker_port integer DEFAULT 1883 NOT NULL,
    clean_session boolean DEFAULT true NOT NULL,
    client_id text,
    connection_id uuid NOT NULL,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    keep_alive_seconds integer DEFAULT 60 NOT NULL,
    protocol_version character varying(10) DEFAULT '3.1.1'::character varying NOT NULL,
    tls_enabled boolean DEFAULT false NOT NULL,
    updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
);


--
-- Name: mqtt_parameter_mappings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mqtt_parameter_mappings (
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    json_path text,
    source_id uuid NOT NULL,
    topic_id uuid NOT NULL,
    value_field text
);


--
-- Name: mqtt_topics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mqtt_topics (
    configuration_id uuid NOT NULL,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    direction character varying(10) NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    payload_format character varying(30) DEFAULT 'json'::character varying NOT NULL,
    qos integer DEFAULT 0 NOT NULL,
    topic text NOT NULL
);


--
-- Name: permission_audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.permission_audit_logs (
    action character varying(20) NOT NULL,
    actor_user_id uuid,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    permission_code character varying(100) NOT NULL,
    target_user_id uuid
);


--
-- Name: permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.permissions (
    code character varying(100) NOT NULL,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    description text,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(120) NOT NULL
);


--
-- Name: rest_api_configurations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rest_api_configurations (
    auth_type character varying(30) DEFAULT 'none'::character varying NOT NULL,
    base_url text NOT NULL,
    connection_id uuid NOT NULL,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    default_headers json,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    timeout_ms integer DEFAULT 10000 NOT NULL,
    updated_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    verify_tls boolean DEFAULT true NOT NULL
);


--
-- Name: rest_api_endpoints; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rest_api_endpoints (
    configuration_id uuid NOT NULL,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    method character varying(10) NOT NULL,
    name character varying(120) NOT NULL,
    path text NOT NULL,
    polling_interval_ms integer DEFAULT 5000 NOT NULL,
    query_parameters json,
    request_body json,
    request_headers json,
    response_format character varying(30) DEFAULT 'json'::character varying NOT NULL,
    response_path text,
    updated_at timestamp(6) with time zone DEFAULT now() NOT NULL
);


--
-- Name: rest_api_parameter_mappings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rest_api_parameter_mappings (
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    endpoint_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    json_path text NOT NULL,
    source_id uuid NOT NULL,
    value_transform text
);


--
-- Name: telemetry_raw; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.telemetry_raw (
    connection_id uuid NOT NULL,
    device_id uuid NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    payload json NOT NULL,
    payload_format character varying(20) DEFAULT 'json'::character varying NOT NULL,
    received_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    source_id uuid
);


--
-- Name: user_activity_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_activity_logs (
    action character varying(50) NOT NULL,
    created_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    description text,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ip_address character varying(45),
    user_id uuid
);


--
-- Name: user_permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_permissions (
    granted_at timestamp(6) with time zone DEFAULT now() NOT NULL,
    granted_by uuid,
    permission_id uuid NOT NULL,
    user_id uuid NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(100) NOT NULL,
    email character varying(255) NOT NULL,
    password_hash text NOT NULL,
    role character varying(20) DEFAULT 'user'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: ledger id; Type: DEFAULT; Schema: prisma_contract; Owner: -
--

ALTER TABLE ONLY prisma_contract.ledger ALTER COLUMN id SET DEFAULT nextval('prisma_contract.ledger_id_seq'::regclass);


--
-- Name: contract contract_pkey; Type: CONSTRAINT; Schema: prisma_contract; Owner: -
--

ALTER TABLE ONLY prisma_contract.contract
    ADD CONSTRAINT contract_pkey PRIMARY KEY (core_hash);


--
-- Name: ledger ledger_pkey; Type: CONSTRAINT; Schema: prisma_contract; Owner: -
--

ALTER TABLE ONLY prisma_contract.ledger
    ADD CONSTRAINT ledger_pkey PRIMARY KEY (id);


--
-- Name: marker marker_pkey; Type: CONSTRAINT; Schema: prisma_contract; Owner: -
--

ALTER TABLE ONLY prisma_contract.marker
    ADD CONSTRAINT marker_pkey PRIMARY KEY (space);


--
-- Name: alert_assignments alert_assignments_alert_user_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_assignments
    ADD CONSTRAINT alert_assignments_alert_user_key UNIQUE (alert_id, user_id);


--
-- Name: alert_assignments alert_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_assignments
    ADD CONSTRAINT alert_assignments_pkey PRIMARY KEY (id);


--
-- Name: alert_events alert_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_events
    ADD CONSTRAINT alert_events_pkey PRIMARY KEY (id);


--
-- Name: alert_notifications alert_notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_notifications
    ADD CONSTRAINT alert_notifications_pkey PRIMARY KEY (id);


--
-- Name: alert_rules alert_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_rules
    ADD CONSTRAINT alert_rules_pkey PRIMARY KEY (id);


--
-- Name: alerts alerts_fingerprint_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT alerts_fingerprint_key UNIQUE (fingerprint);


--
-- Name: alerts alerts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT alerts_pkey PRIMARY KEY (id);


--
-- Name: connection_events connection_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connection_events
    ADD CONSTRAINT connection_events_pkey PRIMARY KEY (id);


--
-- Name: connection_secrets connection_secrets_connection_type_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connection_secrets
    ADD CONSTRAINT connection_secrets_connection_type_key UNIQUE (connection_id, secret_type);


--
-- Name: connection_secrets connection_secrets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connection_secrets
    ADD CONSTRAINT connection_secrets_pkey PRIMARY KEY (id);


--
-- Name: device_connections device_connections_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_connections
    ADD CONSTRAINT device_connections_pkey PRIMARY KEY (id);


--
-- Name: device_parameter_sources device_parameter_sources_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_parameter_sources
    ADD CONSTRAINT device_parameter_sources_pkey PRIMARY KEY (id);


--
-- Name: device_parameter_states device_parameter_states_parameter_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_parameter_states
    ADD CONSTRAINT device_parameter_states_parameter_id_key UNIQUE (parameter_id);


--
-- Name: device_parameter_states device_parameter_states_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_parameter_states
    ADD CONSTRAINT device_parameter_states_pkey PRIMARY KEY (id);


--
-- Name: device_parameters device_parameters_device_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_parameters
    ADD CONSTRAINT device_parameters_device_code_key UNIQUE (device_id, code);


--
-- Name: device_parameters device_parameters_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_parameters
    ADD CONSTRAINT device_parameters_pkey PRIMARY KEY (id);


--
-- Name: device_telemetry device_telemetry_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_telemetry
    ADD CONSTRAINT device_telemetry_pkey PRIMARY KEY (id);


--
-- Name: devices devices_device_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.devices
    ADD CONSTRAINT devices_device_key_key UNIQUE (device_key);


--
-- Name: devices devices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.devices
    ADD CONSTRAINT devices_pkey PRIMARY KEY (id);


--
-- Name: modbus_configurations modbus_configurations_connection_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.modbus_configurations
    ADD CONSTRAINT modbus_configurations_connection_id_key UNIQUE (connection_id);


--
-- Name: modbus_configurations modbus_configurations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.modbus_configurations
    ADD CONSTRAINT modbus_configurations_pkey PRIMARY KEY (id);


--
-- Name: modbus_parameter_mappings modbus_parameter_mappings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.modbus_parameter_mappings
    ADD CONSTRAINT modbus_parameter_mappings_pkey PRIMARY KEY (id);


--
-- Name: modbus_parameter_mappings modbus_parameter_mappings_source_register_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.modbus_parameter_mappings
    ADD CONSTRAINT modbus_parameter_mappings_source_register_key UNIQUE (source_id, register_mapping_id);


--
-- Name: modbus_register_mappings modbus_register_mappings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.modbus_register_mappings
    ADD CONSTRAINT modbus_register_mappings_pkey PRIMARY KEY (id);


--
-- Name: mqtt_configurations mqtt_configurations_connection_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mqtt_configurations
    ADD CONSTRAINT mqtt_configurations_connection_id_key UNIQUE (connection_id);


--
-- Name: mqtt_configurations mqtt_configurations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mqtt_configurations
    ADD CONSTRAINT mqtt_configurations_pkey PRIMARY KEY (id);


--
-- Name: mqtt_parameter_mappings mqtt_parameter_mappings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mqtt_parameter_mappings
    ADD CONSTRAINT mqtt_parameter_mappings_pkey PRIMARY KEY (id);


--
-- Name: mqtt_parameter_mappings mqtt_parameter_mappings_source_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mqtt_parameter_mappings
    ADD CONSTRAINT mqtt_parameter_mappings_source_id_key UNIQUE (source_id);


--
-- Name: mqtt_topics mqtt_topics_configuration_topic_direction_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mqtt_topics
    ADD CONSTRAINT mqtt_topics_configuration_topic_direction_key UNIQUE (configuration_id, topic, direction);


--
-- Name: mqtt_topics mqtt_topics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mqtt_topics
    ADD CONSTRAINT mqtt_topics_pkey PRIMARY KEY (id);


--
-- Name: device_parameter_sources parameter_sources_parameter_connection_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_parameter_sources
    ADD CONSTRAINT parameter_sources_parameter_connection_key UNIQUE (parameter_id, connection_id);


--
-- Name: permission_audit_logs permission_audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permission_audit_logs
    ADD CONSTRAINT permission_audit_logs_pkey PRIMARY KEY (id);


--
-- Name: permissions permissions_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permissions
    ADD CONSTRAINT permissions_code_key UNIQUE (code);


--
-- Name: permissions permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permissions
    ADD CONSTRAINT permissions_pkey PRIMARY KEY (id);


--
-- Name: rest_api_configurations rest_api_configurations_connection_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rest_api_configurations
    ADD CONSTRAINT rest_api_configurations_connection_id_key UNIQUE (connection_id);


--
-- Name: rest_api_configurations rest_api_configurations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rest_api_configurations
    ADD CONSTRAINT rest_api_configurations_pkey PRIMARY KEY (id);


--
-- Name: rest_api_endpoints rest_api_endpoints_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rest_api_endpoints
    ADD CONSTRAINT rest_api_endpoints_pkey PRIMARY KEY (id);


--
-- Name: rest_api_parameter_mappings rest_api_parameter_mappings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rest_api_parameter_mappings
    ADD CONSTRAINT rest_api_parameter_mappings_pkey PRIMARY KEY (id);


--
-- Name: rest_api_parameter_mappings rest_api_parameter_mappings_source_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rest_api_parameter_mappings
    ADD CONSTRAINT rest_api_parameter_mappings_source_id_key UNIQUE (source_id);


--
-- Name: telemetry_raw telemetry_raw_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telemetry_raw
    ADD CONSTRAINT telemetry_raw_pkey PRIMARY KEY (id);


--
-- Name: user_activity_logs user_activity_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_activity_logs
    ADD CONSTRAINT user_activity_logs_pkey PRIMARY KEY (id);


--
-- Name: user_permissions user_permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_permissions
    ADD CONSTRAINT user_permissions_pkey PRIMARY KEY (user_id, permission_id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: alert_assignments_alert_id_idx_331211af; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alert_assignments_alert_id_idx_331211af ON public.alert_assignments USING btree (alert_id);


--
-- Name: alert_assignments_assigned_by_idx_d0f852df; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alert_assignments_assigned_by_idx_d0f852df ON public.alert_assignments USING btree (assigned_by_user_id);


--
-- Name: alert_assignments_user_id_idx_6c952402; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alert_assignments_user_id_idx_6c952402 ON public.alert_assignments USING btree (user_id);


--
-- Name: alert_events_actor_user_id_idx_c46ca325; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alert_events_actor_user_id_idx_c46ca325 ON public.alert_events USING btree (actor_user_id);


--
-- Name: alert_events_alert_created_idx_a5845fd3; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alert_events_alert_created_idx_a5845fd3 ON public.alert_events USING btree (alert_id, created_at);


--
-- Name: alert_events_alert_id_idx_331211af; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alert_events_alert_id_idx_331211af ON public.alert_events USING btree (alert_id);


--
-- Name: alert_notifications_alert_id_idx_331211af; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alert_notifications_alert_id_idx_331211af ON public.alert_notifications USING btree (alert_id);


--
-- Name: alert_notifications_user_id_idx_6c952402; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alert_notifications_user_id_idx_6c952402 ON public.alert_notifications USING btree (user_id);


--
-- Name: alert_notifications_user_status_idx_ad5e5afd; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alert_notifications_user_status_idx_ad5e5afd ON public.alert_notifications USING btree (user_id, status);


--
-- Name: alert_rules_creator_user_id_idx_764eade2; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alert_rules_creator_user_id_idx_764eade2 ON public.alert_rules USING btree (created_by_user_id);


--
-- Name: alert_rules_device_id_idx_8f329912; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alert_rules_device_id_idx_8f329912 ON public.alert_rules USING btree (device_id);


--
-- Name: alert_rules_parameter_id_idx_9bace73b; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alert_rules_parameter_id_idx_9bace73b ON public.alert_rules USING btree (parameter_id);


--
-- Name: alerts_acknowledged_by_idx_533f4958; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alerts_acknowledged_by_idx_533f4958 ON public.alerts USING btree (acknowledged_by_user_id);


--
-- Name: alerts_connection_id_idx_6326007a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alerts_connection_id_idx_6326007a ON public.alerts USING btree (connection_id);


--
-- Name: alerts_device_id_idx_8f329912; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alerts_device_id_idx_8f329912 ON public.alerts USING btree (device_id);


--
-- Name: alerts_device_last_seen_idx_443149af; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alerts_device_last_seen_idx_443149af ON public.alerts USING btree (device_id, last_seen_at);


--
-- Name: alerts_resolved_by_idx_c409382f; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alerts_resolved_by_idx_c409382f ON public.alerts USING btree (resolved_by_user_id);


--
-- Name: alerts_rule_id_idx_ca14ef35; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alerts_rule_id_idx_ca14ef35 ON public.alerts USING btree (rule_id);


--
-- Name: alerts_status_severity_idx_93ebab5d; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX alerts_status_severity_idx_93ebab5d ON public.alerts USING btree (status, severity);


--
-- Name: connection_events_connection_created_idx_443a6920; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX connection_events_connection_created_idx_443a6920 ON public.connection_events USING btree (connection_id, created_at);


--
-- Name: connection_events_connection_id_idx_6326007a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX connection_events_connection_id_idx_6326007a ON public.connection_events USING btree (connection_id);


--
-- Name: connection_secrets_connection_id_idx_6326007a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX connection_secrets_connection_id_idx_6326007a ON public.connection_secrets USING btree (connection_id);


--
-- Name: device_connections_deleted_at_idx_4179a3b2; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX device_connections_deleted_at_idx_4179a3b2 ON public.device_connections USING btree (deleted_at);


--
-- Name: device_connections_device_id_idx_8f329912; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX device_connections_device_id_idx_8f329912 ON public.device_connections USING btree (device_id);


--
-- Name: device_connections_protocol_idx_ccac2c0a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX device_connections_protocol_idx_ccac2c0a ON public.device_connections USING btree (protocol);


--
-- Name: device_connections_status_idx_c89d8ede; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX device_connections_status_idx_c89d8ede ON public.device_connections USING btree (connection_status);


--
-- Name: device_parameter_sources_parameter_id_idx_9bace73b; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX device_parameter_sources_parameter_id_idx_9bace73b ON public.device_parameter_sources USING btree (parameter_id);


--
-- Name: device_parameters_device_id_idx_8f329912; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX device_parameters_device_id_idx_8f329912 ON public.device_parameters USING btree (device_id);


--
-- Name: device_telemetry_connection_id_idx_6326007a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX device_telemetry_connection_id_idx_6326007a ON public.device_telemetry USING btree (connection_id);


--
-- Name: device_telemetry_device_id_idx_8f329912; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX device_telemetry_device_id_idx_8f329912 ON public.device_telemetry USING btree (device_id);


--
-- Name: device_telemetry_device_recorded_idx_c1f79609; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX device_telemetry_device_recorded_idx_c1f79609 ON public.device_telemetry USING btree (device_id, recorded_at);


--
-- Name: device_telemetry_parameter_id_idx_9bace73b; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX device_telemetry_parameter_id_idx_9bace73b ON public.device_telemetry USING btree (parameter_id);


--
-- Name: device_telemetry_parameter_recorded_idx_f3c674c9; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX device_telemetry_parameter_recorded_idx_f3c674c9 ON public.device_telemetry USING btree (parameter_id, recorded_at);


--
-- Name: device_telemetry_source_id_idx_b2d19e21; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX device_telemetry_source_id_idx_b2d19e21 ON public.device_telemetry USING btree (source_id);


--
-- Name: devices_owner_user_id_idx_89229f56; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX devices_owner_user_id_idx_89229f56 ON public.devices USING btree (owner_user_id);


--
-- Name: devices_status_idx_e98638ab; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX devices_status_idx_e98638ab ON public.devices USING btree (status);


--
-- Name: modbus_parameter_mappings_register_id_idx_0a94c78f; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX modbus_parameter_mappings_register_id_idx_0a94c78f ON public.modbus_parameter_mappings USING btree (register_mapping_id);


--
-- Name: modbus_parameter_mappings_source_id_idx_b2d19e21; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX modbus_parameter_mappings_source_id_idx_b2d19e21 ON public.modbus_parameter_mappings USING btree (source_id);


--
-- Name: modbus_register_mappings_configuration_id_idx_d78def57; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX modbus_register_mappings_configuration_id_idx_d78def57 ON public.modbus_register_mappings USING btree (configuration_id);


--
-- Name: mqtt_parameter_mappings_topic_id_idx_334b0e8b; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX mqtt_parameter_mappings_topic_id_idx_334b0e8b ON public.mqtt_parameter_mappings USING btree (topic_id);


--
-- Name: mqtt_topics_configuration_id_idx_d78def57; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX mqtt_topics_configuration_id_idx_d78def57 ON public.mqtt_topics USING btree (configuration_id);


--
-- Name: parameter_sources_connection_id_idx_6326007a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX parameter_sources_connection_id_idx_6326007a ON public.device_parameter_sources USING btree (connection_id);


--
-- Name: parameter_sources_priority_idx_46bc21cc; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX parameter_sources_priority_idx_46bc21cc ON public.device_parameter_sources USING btree (parameter_id, priority);


--
-- Name: parameter_states_device_id_idx_8f329912; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX parameter_states_device_id_idx_8f329912 ON public.device_parameter_states USING btree (device_id);


--
-- Name: permission_audit_logs_actor_user_id_idx_c46ca325; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX permission_audit_logs_actor_user_id_idx_c46ca325 ON public.permission_audit_logs USING btree (actor_user_id);


--
-- Name: permission_audit_logs_target_user_id_idx_cc615011; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX permission_audit_logs_target_user_id_idx_cc615011 ON public.permission_audit_logs USING btree (target_user_id);


--
-- Name: rest_api_endpoints_configuration_id_idx_d78def57; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX rest_api_endpoints_configuration_id_idx_d78def57 ON public.rest_api_endpoints USING btree (configuration_id);


--
-- Name: rest_api_endpoints_enabled_idx_7f014af8; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX rest_api_endpoints_enabled_idx_7f014af8 ON public.rest_api_endpoints USING btree (enabled);


--
-- Name: rest_parameter_mappings_endpoint_id_idx_efab6ef5; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX rest_parameter_mappings_endpoint_id_idx_efab6ef5 ON public.rest_api_parameter_mappings USING btree (endpoint_id);


--
-- Name: telemetry_raw_connection_id_idx_6326007a; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX telemetry_raw_connection_id_idx_6326007a ON public.telemetry_raw USING btree (connection_id);


--
-- Name: telemetry_raw_connection_received_idx_b1c80235; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX telemetry_raw_connection_received_idx_b1c80235 ON public.telemetry_raw USING btree (connection_id, received_at);


--
-- Name: telemetry_raw_device_id_idx_8f329912; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX telemetry_raw_device_id_idx_8f329912 ON public.telemetry_raw USING btree (device_id);


--
-- Name: telemetry_raw_device_received_idx_6e1d2cee; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX telemetry_raw_device_received_idx_6e1d2cee ON public.telemetry_raw USING btree (device_id, received_at);


--
-- Name: telemetry_raw_source_id_idx_b2d19e21; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX telemetry_raw_source_id_idx_b2d19e21 ON public.telemetry_raw USING btree (source_id);


--
-- Name: user_activity_logs_action_idx_cd0d2116; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX user_activity_logs_action_idx_cd0d2116 ON public.user_activity_logs USING btree (action);


--
-- Name: user_activity_logs_user_id_created_at_idx_b562028f; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX user_activity_logs_user_id_created_at_idx_b562028f ON public.user_activity_logs USING btree (user_id, created_at);


--
-- Name: user_activity_logs_user_id_idx_6c952402; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX user_activity_logs_user_id_idx_6c952402 ON public.user_activity_logs USING btree (user_id);


--
-- Name: user_permissions_granted_by_idx_79ebc814; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX user_permissions_granted_by_idx_79ebc814 ON public.user_permissions USING btree (granted_by);


--
-- Name: user_permissions_permission_id_idx_909cec36; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX user_permissions_permission_id_idx_909cec36 ON public.user_permissions USING btree (permission_id);


--
-- Name: user_permissions_user_id_idx_6c952402; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX user_permissions_user_id_idx_6c952402 ON public.user_permissions USING btree (user_id);


--
-- Name: alert_assignments alert_assignments_alert_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_assignments
    ADD CONSTRAINT alert_assignments_alert_id_fkey FOREIGN KEY (alert_id) REFERENCES public.alerts(id) ON DELETE CASCADE;


--
-- Name: alert_assignments alert_assignments_assigned_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_assignments
    ADD CONSTRAINT alert_assignments_assigned_by_user_id_fkey FOREIGN KEY (assigned_by_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: alert_assignments alert_assignments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_assignments
    ADD CONSTRAINT alert_assignments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: alert_events alert_events_actor_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_events
    ADD CONSTRAINT alert_events_actor_user_id_fkey FOREIGN KEY (actor_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: alert_events alert_events_alert_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_events
    ADD CONSTRAINT alert_events_alert_id_fkey FOREIGN KEY (alert_id) REFERENCES public.alerts(id) ON DELETE CASCADE;


--
-- Name: alert_notifications alert_notifications_alert_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_notifications
    ADD CONSTRAINT alert_notifications_alert_id_fkey FOREIGN KEY (alert_id) REFERENCES public.alerts(id) ON DELETE CASCADE;


--
-- Name: alert_notifications alert_notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_notifications
    ADD CONSTRAINT alert_notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: alert_rules alert_rules_creator_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_rules
    ADD CONSTRAINT alert_rules_creator_user_id_fkey FOREIGN KEY (created_by_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: alert_rules alert_rules_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_rules
    ADD CONSTRAINT alert_rules_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id) ON DELETE CASCADE;


--
-- Name: alert_rules alert_rules_parameter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_rules
    ADD CONSTRAINT alert_rules_parameter_id_fkey FOREIGN KEY (parameter_id) REFERENCES public.device_parameters(id) ON DELETE CASCADE;


--
-- Name: alerts alerts_acknowledged_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT alerts_acknowledged_by_user_id_fkey FOREIGN KEY (acknowledged_by_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: alerts alerts_connection_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT alerts_connection_id_fkey FOREIGN KEY (connection_id) REFERENCES public.device_connections(id) ON DELETE SET NULL;


--
-- Name: alerts alerts_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT alerts_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id) ON DELETE SET NULL;


--
-- Name: alerts alerts_resolved_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT alerts_resolved_by_user_id_fkey FOREIGN KEY (resolved_by_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: alerts alerts_rule_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT alerts_rule_id_fkey FOREIGN KEY (rule_id) REFERENCES public.alert_rules(id) ON DELETE SET NULL;


--
-- Name: connection_events connection_events_connection_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connection_events
    ADD CONSTRAINT connection_events_connection_id_fkey FOREIGN KEY (connection_id) REFERENCES public.device_connections(id) ON DELETE CASCADE;


--
-- Name: connection_secrets connection_secrets_connection_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.connection_secrets
    ADD CONSTRAINT connection_secrets_connection_id_fkey FOREIGN KEY (connection_id) REFERENCES public.device_connections(id) ON DELETE CASCADE;


--
-- Name: device_connections device_connections_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_connections
    ADD CONSTRAINT device_connections_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id) ON DELETE CASCADE;


--
-- Name: device_parameters device_parameters_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_parameters
    ADD CONSTRAINT device_parameters_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id) ON DELETE CASCADE;


--
-- Name: device_telemetry device_telemetry_connection_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_telemetry
    ADD CONSTRAINT device_telemetry_connection_id_fkey FOREIGN KEY (connection_id) REFERENCES public.device_connections(id) ON DELETE SET NULL;


--
-- Name: device_telemetry device_telemetry_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_telemetry
    ADD CONSTRAINT device_telemetry_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id) ON DELETE CASCADE;


--
-- Name: device_telemetry device_telemetry_parameter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_telemetry
    ADD CONSTRAINT device_telemetry_parameter_id_fkey FOREIGN KEY (parameter_id) REFERENCES public.device_parameters(id) ON DELETE CASCADE;


--
-- Name: device_telemetry device_telemetry_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_telemetry
    ADD CONSTRAINT device_telemetry_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.device_parameter_sources(id) ON DELETE SET NULL;


--
-- Name: devices devices_owner_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.devices
    ADD CONSTRAINT devices_owner_user_id_fkey FOREIGN KEY (owner_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: modbus_configurations modbus_configurations_connection_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.modbus_configurations
    ADD CONSTRAINT modbus_configurations_connection_id_fkey FOREIGN KEY (connection_id) REFERENCES public.device_connections(id) ON DELETE CASCADE;


--
-- Name: modbus_parameter_mappings modbus_parameter_mappings_register_mapping_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.modbus_parameter_mappings
    ADD CONSTRAINT modbus_parameter_mappings_register_mapping_id_fkey FOREIGN KEY (register_mapping_id) REFERENCES public.modbus_register_mappings(id) ON DELETE CASCADE;


--
-- Name: modbus_parameter_mappings modbus_parameter_mappings_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.modbus_parameter_mappings
    ADD CONSTRAINT modbus_parameter_mappings_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.device_parameter_sources(id) ON DELETE CASCADE;


--
-- Name: modbus_register_mappings modbus_register_mappings_configuration_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.modbus_register_mappings
    ADD CONSTRAINT modbus_register_mappings_configuration_id_fkey FOREIGN KEY (configuration_id) REFERENCES public.modbus_configurations(id) ON DELETE CASCADE;


--
-- Name: mqtt_configurations mqtt_configurations_connection_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mqtt_configurations
    ADD CONSTRAINT mqtt_configurations_connection_id_fkey FOREIGN KEY (connection_id) REFERENCES public.device_connections(id) ON DELETE CASCADE;


--
-- Name: mqtt_parameter_mappings mqtt_parameter_mappings_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mqtt_parameter_mappings
    ADD CONSTRAINT mqtt_parameter_mappings_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.device_parameter_sources(id) ON DELETE CASCADE;


--
-- Name: mqtt_parameter_mappings mqtt_parameter_mappings_topic_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mqtt_parameter_mappings
    ADD CONSTRAINT mqtt_parameter_mappings_topic_id_fkey FOREIGN KEY (topic_id) REFERENCES public.mqtt_topics(id) ON DELETE CASCADE;


--
-- Name: mqtt_topics mqtt_topics_configuration_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mqtt_topics
    ADD CONSTRAINT mqtt_topics_configuration_id_fkey FOREIGN KEY (configuration_id) REFERENCES public.mqtt_configurations(id) ON DELETE CASCADE;


--
-- Name: device_parameter_sources parameter_sources_connection_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_parameter_sources
    ADD CONSTRAINT parameter_sources_connection_id_fkey FOREIGN KEY (connection_id) REFERENCES public.device_connections(id) ON DELETE CASCADE;


--
-- Name: device_parameter_sources parameter_sources_parameter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_parameter_sources
    ADD CONSTRAINT parameter_sources_parameter_id_fkey FOREIGN KEY (parameter_id) REFERENCES public.device_parameters(id) ON DELETE CASCADE;


--
-- Name: device_parameter_states parameter_states_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_parameter_states
    ADD CONSTRAINT parameter_states_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id) ON DELETE CASCADE;


--
-- Name: device_parameter_states parameter_states_parameter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.device_parameter_states
    ADD CONSTRAINT parameter_states_parameter_id_fkey FOREIGN KEY (parameter_id) REFERENCES public.device_parameters(id) ON DELETE CASCADE;


--
-- Name: permission_audit_logs permission_audit_logs_actor_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permission_audit_logs
    ADD CONSTRAINT permission_audit_logs_actor_user_id_fkey FOREIGN KEY (actor_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: permission_audit_logs permission_audit_logs_target_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permission_audit_logs
    ADD CONSTRAINT permission_audit_logs_target_user_id_fkey FOREIGN KEY (target_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: rest_api_configurations rest_api_configurations_connection_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rest_api_configurations
    ADD CONSTRAINT rest_api_configurations_connection_id_fkey FOREIGN KEY (connection_id) REFERENCES public.device_connections(id) ON DELETE CASCADE;


--
-- Name: rest_api_endpoints rest_api_endpoints_configuration_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rest_api_endpoints
    ADD CONSTRAINT rest_api_endpoints_configuration_id_fkey FOREIGN KEY (configuration_id) REFERENCES public.rest_api_configurations(id) ON DELETE CASCADE;


--
-- Name: rest_api_parameter_mappings rest_parameter_mappings_endpoint_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rest_api_parameter_mappings
    ADD CONSTRAINT rest_parameter_mappings_endpoint_id_fkey FOREIGN KEY (endpoint_id) REFERENCES public.rest_api_endpoints(id) ON DELETE CASCADE;


--
-- Name: rest_api_parameter_mappings rest_parameter_mappings_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rest_api_parameter_mappings
    ADD CONSTRAINT rest_parameter_mappings_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.device_parameter_sources(id) ON DELETE CASCADE;


--
-- Name: telemetry_raw telemetry_raw_connection_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telemetry_raw
    ADD CONSTRAINT telemetry_raw_connection_id_fkey FOREIGN KEY (connection_id) REFERENCES public.device_connections(id) ON DELETE CASCADE;


--
-- Name: telemetry_raw telemetry_raw_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telemetry_raw
    ADD CONSTRAINT telemetry_raw_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.devices(id) ON DELETE CASCADE;


--
-- Name: telemetry_raw telemetry_raw_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telemetry_raw
    ADD CONSTRAINT telemetry_raw_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.device_parameter_sources(id) ON DELETE SET NULL;


--
-- Name: user_activity_logs user_activity_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_activity_logs
    ADD CONSTRAINT user_activity_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: user_permissions user_permissions_granted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_permissions
    ADD CONSTRAINT user_permissions_granted_by_fkey FOREIGN KEY (granted_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: user_permissions user_permissions_permission_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_permissions
    ADD CONSTRAINT user_permissions_permission_id_fkey FOREIGN KEY (permission_id) REFERENCES public.permissions(id) ON DELETE CASCADE;


--
-- Name: user_permissions user_permissions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_permissions
    ADD CONSTRAINT user_permissions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict 3PtdKcalmwgrHFtKwgFjAR5220RoPR5q8UvFZaPI7AblIABrw2KnnYECLOo7cLu

