BE = BE or {}
BE.Professions = {}
local M = BE.Professions

local KNOWN = {
  ["Alchemy"] = true,
  ["Blacksmithing"] = true,
  ["Enchanting"] = true,
  ["Engineering"] = true,
  ["Herbalism"] = true,
  ["Leatherworking"] = true,
  ["Mining"] = true,
  ["Skinning"] = true,
  ["Tailoring"] = true,
  ["Cooking"] = true,
  ["Fishing"] = true,
  ["First Aid"] = true,
}

local SECONDARY = {
  ["Cooking"] = true,
  ["Fishing"] = true,
  ["First Aid"] = true,
}

local function push(out, seen, name, skill)
  if not name or name == "" or not KNOWN[name] then return end
  skill = tonumber(skill) or 0
  if skill <= 0 then return end
  local key = name:lower()
  if seen[key] then return end
  seen[key] = true
  out[#out + 1] = { name = name, skill = skill }
end

local function sortProfessions(out)
  table.sort(out, function(a, b)
    local sa = SECONDARY[a.name] and 1 or 0
    local sb = SECONDARY[b.name] and 1 or 0
    if sa ~= sb then return sa < sb end
    return a.name < b.name
  end)
end

local function collectFromSkillLines()
  local out = {}
  local seen = {}
  if not GetNumSkillLines or not GetSkillLineInfo then return out end
  for i = 1, GetNumSkillLines() do
    local name, isHeader, _, skillRank, _, _, skillMax = GetSkillLineInfo(i)
    if not isHeader and name and KNOWN[name] then
      local skill = skillRank
      if (not skill or skill <= 0) and skillMax and skillMax > 0 then
        skill = skillMax
      end
      push(out, seen, name, skill)
    end
  end
  sortProfessions(out)
  return out
end

local function collectFromGetProfessions()
  local out = {}
  local seen = {}
  if not GetProfessions then return out end

  local p1, p2, _, fishing, cooking, firstAid = GetProfessions()
  local ids = { p1, p2, cooking, fishing, firstAid }
  for _, id in ipairs(ids) do
    if id then
      local name, _, skill, maxRank
      if GetProfessionInfo then
        name, _, skill, maxRank = GetProfessionInfo(id)
      elseif GetSkillLineInfo then
        name, _, skill, _, _, _, maxRank = GetSkillLineInfo(id)
      end
      if (not skill or skill <= 0) and maxRank and maxRank > 0 then
        skill = maxRank
      end
      push(out, seen, name, skill)
    end
  end
  sortProfessions(out)
  return out
end

function M:CollectForUnit(_unit)
  local fromProf = collectFromGetProfessions()
  if #fromProf > 0 then return fromProf end
  return collectFromSkillLines()
end

function M:Encode(list)
  if not list or #list == 0 then return "" end
  local parts = {}
  for _, p in ipairs(list) do
    parts[#parts + 1] = ("%s:%d"):format(p.name, p.skill or 0)
  end
  return table.concat(parts, ";")
end

function M:Decode(raw)
  if not raw or raw == "" then return {} end
  local out = {}
  for entry in string.gmatch(raw, "[^;]+") do
    local name, skill = entry:match("^([^:]+):(%d+)$")
    if name then
      out[#out + 1] = { name = name, skill = tonumber(skill) or 0 }
    end
  end
  return out
end

function M:FormatList(list)
  if not list or #list == 0 then return "—" end
  local parts = {}
  for _, p in ipairs(list) do
    parts[#parts + 1] = ("%s %d"):format(p.name, p.skill or 0)
  end
  return table.concat(parts, ", ")
end

function M:PrintForPlayer()
  local list = self:CollectForUnit("player")
  BE:Print(("Professions on %s:"):format(UnitName("player") or "?"))
  if #list == 0 then
    BE:Print("  (none detected — try /reload after training)")
    return
  end
  for _, p in ipairs(list) do
    BE:Print(("  %s %d"):format(p.name, p.skill or 0))
  end
end