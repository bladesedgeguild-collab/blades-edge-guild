local M = {}
BE_LevelFit = M

local LEVEL_FIT_MARGIN = 5

function M.grayMobLevel(level)
  local L = math.floor(level or 1)
  if L <= 5 then return 0 end
  if L <= 39 then return L - math.floor(L / 10) - 5 end
  if L <= 59 then return L - math.floor(L / 5) - 1 end
  return L - 9
end

function M.levelFit(dungeon, level, cap)
  cap = cap or 60
  local lvl = level or 1
  if lvl < dungeon.minLevel then return "locked" end
  if lvl < dungeon.recMin then return "underleveled" end
  if lvl <= dungeon.recMax + LEVEL_FIT_MARGIN then return "active" end
  if lvl >= cap then return "no-xp" end
  return "outleveled"
end

-- Plain ASCII status pills for hub dungeon cards (matches website labels).
function M.levelFitLabel(status, dungeon)
  if status == "locked" then
    return ("REQUIRES LEVEL %d"):format(dungeon.minLevel or 1)
  end
  if status == "underleveled" then
    return ("BELOW RECOMMENDED - DOOR OPENS AT %d"):format(dungeon.minLevel or 1)
  end
  if status == "no-xp" then
    return "NO XP (LOOT / QUESTS / ATTUNE)"
  end
  return nil
end

function M.dungeonMobsMostlyGray(dungeon, level)
  return dungeon.recMin <= M.grayMobLevel(level)
end

-- Matches site lib/level-fit isYourLevelDungeon (gray rule from lfg tests).
function M.isYourLevelDungeon(dungeon, level, cap)
  return M.levelFit(dungeon, level, cap) == "active" and not M.dungeonMobsMostlyGray(dungeon, level)
end

local CLASS_ROLES = {
  WARRIOR = { "tank", "dps" },
  PALADIN = { "tank", "healer", "dps" },
  DRUID = { "tank", "healer", "dps" },
  PRIEST = { "healer", "dps" },
  SHAMAN = { "healer", "dps" },
  HUNTER = { "dps" },
  ROGUE = { "dps" },
  MAGE = { "dps" },
  WARLOCK = { "dps" },
}

function M.classRoles(classFile)
  classFile = (classFile or ""):upper()
  return CLASS_ROLES[classFile] or { "dps" }
end

function M.characterFitsRequest(char, dungeon, needs)
  if not M.isYourLevelDungeon(dungeon, char.level or 1) then return false end
  if char.hidden then return false end
  local roles = M.classRoles(char.class)
  for _, role in ipairs(roles) do
    if (needs[role] or 0) > 0 then return true, role end
  end
  return false
end

-- Hub dungeon picker: best | grayed | underleveled | locked
function M.hubSection(dungeon, level, cap)
  local fit = M.levelFit(dungeon, level, cap)
  if fit == "locked" then return "locked" end
  if fit == "underleveled" then return "underleveled" end
  if M.isYourLevelDungeon(dungeon, level, cap) then return "best" end
  return "grayed"
end

function M.countBestDungeons(level, cap)
  local n = 0
  for _, d in ipairs(BE_DUNGEONS or {}) do
    if d.availableNow and M.isYourLevelDungeon(d, level, cap) then
      n = n + 1
    end
  end
  return n
end

function M.classCanPlayRole(classFile, role)
  role = (role or ""):lower()
  for _, r in ipairs(M.classRoles(classFile)) do
    if r == role then return true end
  end
  return false
end