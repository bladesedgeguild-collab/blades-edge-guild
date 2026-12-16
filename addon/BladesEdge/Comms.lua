BE = BE or {}
local BE = BE

BE.pendingChunks = BE.pendingChunks or {}

local function splitPayload(payload, size)
  local parts = {}
  local i = 1
  while i <= #payload do
    parts[#parts + 1] = payload:sub(i, i + size - 1)
    i = i + size
  end
  if #parts == 0 then parts[1] = "" end
  return parts
end

function BE:RegisterComms()
  if C_ChatInfo and C_ChatInfo.RegisterAddonMessagePrefix then
    C_ChatInfo.RegisterAddonMessagePrefix(BE_ADDON_PREFIX)
  else
    RegisterAddonMessagePrefix(BE_ADDON_PREFIX)
  end
end

function BE:SendAddonMessage(msg)
  if not BE:IsActive() or not IsInGuild() then return end
  if C_ChatInfo and C_ChatInfo.SendAddonMessage then
    C_ChatInfo.SendAddonMessage(BE_ADDON_PREFIX, msg, "GUILD")
  else
    SendAddonMessage(BE_ADDON_PREFIX, msg, "GUILD")
  end
end

function BE:SendChunked(kind, payload)
  local msgId = ("%d-%d"):format(time(), math.random(1000, 9999))
  local parts = splitPayload(payload, BE_CHUNK_SIZE)
  for idx, part in ipairs(parts) do
    local frame = ("C|%s|%s|%d|%d|%s"):format(BE_MSG_VERSION, msgId, idx, #parts, part)
    self:SendAddonMessage(frame)
  end
end

local function assembleChunk(sender, msg)
  local ver, msgId, idx, total, body = msg:match("^C|(%d+)|([^|]+)|(%d+)|(%d+)|(.*)$")
  if not msgId then return nil end
  idx, total = tonumber(idx), tonumber(total)
  BE.pendingChunks[msgId] = BE.pendingChunks[msgId] or { parts = {}, total = total, sender = sender, at = time() }
  local slot = BE.pendingChunks[msgId]
  slot.parts[idx] = body
  local got = 0
  for i = 1, total do
    if slot.parts[i] then got = got + 1 end
  end
  if got < total then return nil end
  local full = table.concat(slot.parts)
  BE.pendingChunks[msgId] = nil
  return full, slot.sender
end

function BE:OnAddonMessage(prefix, message, channel, sender)
  if prefix ~= BE_ADDON_PREFIX or channel ~= "GUILD" then return end
  if not BE:IsActive() then return end
  if not BE.Guild:IsCurrentGuildMember(sender) then return end
  if message:sub(1, 2) == "C|" then
    local payload, from = assembleChunk(sender, message)
    if payload then
      self:HandlePayload(payload, from)
    end
    return
  end
  self:HandlePayload(message, sender)
end

function BE:HandlePayload(message, sender)
  local kind, rest = message:match("^([^:]+):(.+)$")
  if not kind then return end
  if kind == "LFG" then
    BE.LFG:OnMessage(rest, sender)
  elseif kind == "RELAY" then
    BE.Relay:OnMessage(rest, sender)
  end
end

function BE:SendTyped(kind, body)
  self:SendChunked(kind, kind .. ":" .. body)
end