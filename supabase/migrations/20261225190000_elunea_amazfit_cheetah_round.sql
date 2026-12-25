-- Adds the Amazfit Cheetah Round to the existing owner-bound device registry.
-- The registry keeps only a SHA-256 token hash; the raw pairing token is returned once.
alter table public.elunea_devices
  drop constraint if exists elunea_devices_board_type_check;

alter table public.elunea_devices
  add constraint elunea_devices_board_type_check
  check (board_type in ('esp32','esp32-s3','esp32-c3','esp32-cam','amazfit-cheetah-round'));
