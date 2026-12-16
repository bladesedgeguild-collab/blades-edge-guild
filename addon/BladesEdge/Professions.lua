BE = BE or {}
BE.Professions = {}
local M = BE.Professions

local SECONDARY_NAMES = {
  ["Cooking"] = true,
  ["Fishing"] = true,
  ["First Aid"] = true,
}

function M:CollectForUnit(unit)
  local out = {}
  if not GetProfessions then return out end

  local p1, p2, _, _, cooking, fishing = GetProfessions()
  local ids = { p1, p2 }
  if cooking then ids[#ids + 1] = cooking end
  if fishing then ids[#ids + 1] = fishing end

  for _, id in ipairs(ids) do
    if id then
      local name, _, skill
      if GetProfessionInfo then
        name, _, skill = GetProfessionInfo(id)
      elseif GetSkillLineInfo then
        name, _, skill = GetSkillLineInfo(id)
      end
      if name and name ~= "" and skill and skill > 0 and not SECONDARY_NAMES[name] then
        out[#out + 1] = { name = name, skill = skill }
      end
    end
  end

  table.sort(out, function(a, b) return a.name < b.name end)
  return out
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