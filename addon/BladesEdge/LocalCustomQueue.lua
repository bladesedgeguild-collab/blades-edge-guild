-- Officer-local custom mail queue (not committed with private recipient data).
-- Populate on your machine only, e.g.:
-- BE.LocalCustomQueue = {
--   batchId = "my-batch-2026",
--   { to = "Charname", subject = "...", body = "..." },
-- }
BE = BE or {}
BE.LocalCustomQueue = nil