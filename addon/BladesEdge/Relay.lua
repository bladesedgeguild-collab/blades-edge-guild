BE = BE or {}
BE.Relay = {}
local M = BE.Relay

local lastForward = 0
local FORWARD_INTERVAL = 30

function M:NoteLocal()
  if not BE:IsShareEnabled() then return end
  local name = UnitName("player")
  if name then
    BladesEdgeDB.relay.lastSeen[name] = date("!%Y-%m-%d")
  end
end

function M:BroadcastClaims()
  if not BE:IsShareEnabled() or not IsInGuild() then return end
  local chars = {}
  for _, rec in pairs(BladesEdgeDB.characters) do
    if type(rec) == "table" and rec.name and not rec.hidden then
      chars[#chars + 1] = table.concat({
        rec.name,
        rec.class or "",
        tostring(rec.level or 0),
        rec.isMain and "1" or "0",
      }, "\31")
    end
  end
  if #chars == 0 then return end
  BE:SendTyped("RELAY", "CLAIM|" .. BE:GetAccountKey() .. "|" .. table.concat(chars, "\30"))
end

function M:OnMessage(rest, sender)
  local kind, body = rest:match("^([^|]+)|(.*)$")
  if kind == "CLAIM" then
    local accountKey, pack = body:match("^([^|]+)|(.*)$")
    if not accountKey then return end
    for entry in string.gmatch(pack, "[^\30]+") do
      local name, classFile, level, isMain = entry:match("([^\31]+)\31([^\31]*)\31(%d+)\31([01])")
      if name and name ~= UnitName("player") then
        BladesEdgeDB.relay.claims[name] = {
          accountKey = accountKey,
          class = classFile,
          level = tonumber(level),
          isMain = isMain == "1",
          from = sender,
          at = time(),
        }
        BladesEdgeDB.relay.lastSeen[name] = date("!%Y-%m-%d")
      end
    end
    if BE:IsOfficer() then
      self:MaybeForward(body, sender)
    end
  end
end

function M:MaybeForward(body, origin)
  local now = time()
  if now - lastForward < FORWARD_INTERVAL then return end
  lastForward = now
  -- Officers rebroadcast lightly so the GM hears data when members are not co-online.
  BE:SendTyped("RELAY", "CLAIM|" .. body)
end

function M:OnLoginDelayed()
  C_Timer.After(8, function()
    self:NoteLocal()
    self:BroadcastClaims()
  end)
end