BE = BE or {}
BE.Characters = {}
local M = BE.Characters

local function detectSpec()
  if GetSpecialization and GetSpecialization() then
    local _, name = GetSpecializationInfo(GetSpecialization())
    return name
  end
  return nil
end

function M:RefreshCurrent()
  if not BE:IsActive() then return end
  local name = UnitName("player")
  if not name then return end
  local _, classFile = UnitClass("player")
  local _, raceFile = UnitRace("player")
  local level = UnitLevel("player")
  local rec = BE:GetCharRecord(name)
  rec.name = name
  rec.class = classFile
  rec.race = raceFile
  rec.level = level
  rec.spec = detectSpec()
  rec.professions = BE.Professions:CollectForUnit("player")
  rec.lastSeen = time()
  rec.updatedAt = time()
  if BE:CanShare() then
    BladesEdgeDB.relay.lastSeen[name] = date("!%Y-%m-%d")
  end
end

function M:ListForMatching()
  local list = {}
  local onlyMain = BE:Settings().openOnAnyAlt == false
  for _, rec in pairs(BladesEdgeDB.characters) do
    if type(rec) == "table" and rec.name and not rec.hidden then
      if onlyMain and not rec.isMain then
        -- skip
      else
        list[#list + 1] = rec
      end
    end
  end
  table.sort(list, function(a, b)
    if a.isMain ~= b.isMain then return a.isMain and not b.isMain end
    return (a.level or 0) > (b.level or 0)
  end)
  return list
end

function M:SetMain(name)
  for _, rec in pairs(BladesEdgeDB.characters) do
    if type(rec) == "table" then rec.isMain = (rec.name == name) end
  end
  local rec = BE:GetCharRecord(name)
  rec.isMain = true
end

function M:ToggleHidden(name)
  local rec = BE:GetCharRecord(name)
  rec.hidden = not rec.hidden
end

function M:EncodeSyncPack()
  local chars = {}
  for _, rec in pairs(BladesEdgeDB.characters) do
    if type(rec) == "table" and rec.name then
      chars[#chars + 1] = table.concat({
        rec.name,
        rec.class or "",
        tostring(rec.level or 0),
        rec.isMain and "1" or "0",
        BE.Professions:Encode(rec.professions),
      }, "\31")
    end
  end
  return table.concat(chars, "\30")
end

function M:MergeSyncPack(pack, sourceTag)
  if not pack or pack == "" then return 0 end
  local merged = 0
  for entry in string.gmatch(pack, "[^\30]+") do
    local name, classFile, level, isMain, profRaw =
      entry:match("([^\31]+)\31([^\31]*)\31(%d+)\31([01])\31?(.*)")
    if name then
      local rec = BE:GetCharRecord(name)
      rec.name = name
      rec.class = classFile ~= "" and classFile or rec.class
      rec.level = tonumber(level) or rec.level or 1
      if isMain == "1" then
        for _, other in pairs(BladesEdgeDB.characters) do
          if type(other) == "table" then other.isMain = false end
        end
        rec.isMain = true
      end
      rec.professions = BE.Professions:Decode(profRaw or "")
      rec.syncedFrom = sourceTag
      rec.updatedAt = time()
      merged = merged + 1
    end
  end
  return merged
end

function M:RequestSyncFrom(targetName)
  targetName = (targetName or ""):gsub("^%s+", ""):gsub("%s+$", "")
  if targetName == "" then
    BE:Print("Enter your other character's name (must be online with Blades Edge).")
    return
  end
  if targetName:lower() == (UnitName("player") or ""):lower() then
    BE:Print("That is this character — log onto your other account to sync.")
    return
  end
  BE:SendWhisperTyped(targetName, "SYNC", ("REQ|%s"):format(BE:GetAccountKey()))
  BE:Print(("Sync request sent to %s — both characters need the addon."):format(targetName))
end

function M:OnSyncMessage(rest, sender)
  local kind, body = rest:match("^([^|]+)|(.*)$")
  if kind == "REQ" then
    local pack = self:EncodeSyncPack()
    BE:SendWhisperTyped(sender, "SYNC", ("DATA|%s|%s"):format(BE:GetAccountKey(), pack))
  elseif kind == "DATA" or kind == "ACK" then
    local accountKey, pack = body:match("^([^|]+)|(.*)$")
    if not accountKey then return end
    local n = self:MergeSyncPack(pack, ("sync:%s"):format(sender))
    if n > 0 then
      BE:Print(("Synced %d character(s) from %s."):format(n, sender))
      if BE.Options and BE.Options.RefreshCharacterRows then
        BE.Options:RefreshCharacterRows()
      end
      if kind == "DATA" then
        BE:SendWhisperTyped(sender, "SYNC", ("ACK|%s|%s"):format(BE:GetAccountKey(), self:EncodeSyncPack()))
      end
    end
  end
end