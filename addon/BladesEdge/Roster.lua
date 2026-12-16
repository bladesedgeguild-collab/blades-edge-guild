BE = BE or {}
BE.Roster = {}
local M = BE.Roster

local function daysSince(ts)
  if not ts or ts == 0 then return 999 end
  return (time() - ts) / 86400
end

function M:MaybeSnapshot()
  local s = BE:Settings()
  if not BE:CanShare() or not s.rosterSnapshotEnabled then return end
  if not IsInGuild() then return end
  local interval = s.rosterSnapshotDays or 2
  if daysSince(s.lastRosterSnapshot) < interval then return end
  self:Capture()
  s.lastRosterSnapshot = time()
end

function M:Capture()
  if not IsInGuild() then return end
  GuildRoster()
  local entries = {}
  local n = GetNumGuildMembers()
  for i = 1, n do
    local name, rank, rankIndex, level, class, _, _, isOnline, _, _, classFile = GetGuildRosterInfo(i)
    if name then
      local lastOnline = "unknown"
      if isOnline then
        lastOnline = "online"
      elseif GetGuildRosterLastOnline then
        local y, mo, d, h = GetGuildRosterLastOnline(i)
        if y then lastOnline = ("%d-%02d-%02d"):format(y, mo, d) end
      end
      entries[#entries + 1] = {
        name = Ambiguate(name, "none"),
        class = classFile or class,
        level = level,
        rankName = rank,
        rankIndex = rankIndex,
        lastOnline = lastOnline,
      }
    end
  end
  BladesEdgeDB.rosterSnapshot = {
    capturedAt = date("!%Y-%m-%dT%H:%M:%SZ"),
    guildName = BE_GUILD_NAME,
    bladesEdgeGuild = true,
    entries = entries,
  }
end