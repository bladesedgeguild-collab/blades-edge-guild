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
  rec.updatedAt = time()
  if BE:CanShare() then
    BladesEdgeDB.relay.lastSeen[name] = date("!%Y-%m-%d")
  end
end

function M:ListForMatching()
  local list = {}
  for _, rec in pairs(BladesEdgeDB.characters) do
  if type(rec) == "table" and rec.name and not rec.hidden then
      list[#list + 1] = rec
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