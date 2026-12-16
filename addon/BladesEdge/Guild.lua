BE = BE or {}
BE.Guild = {}
local M = BE.Guild

---@type table<string, boolean>
M.rosterNames = {}
M.guildReady = false
M.inBladesEdge = false

local function normalizeName(name)
  if not name then return nil end
  return Ambiguate(name, "none")
end

function M:GetGuildName()
  if not IsInGuild() then return nil end
  return GetGuildInfo("player")
end

function M:IsBladesEdge()
  if not self.guildReady then return false end
  return self.inBladesEdge
end

function M:SyncSavedGuildFlags()
  BladesEdgeDB.guildMember = self.inBladesEdge and true or false
  BladesEdgeDB.guildName = self:GetGuildName() or ""
end

function M:ClearCachedRelayData()
  if not BladesEdgeDB.relay then return end
  BladesEdgeDB.relay.claims = {}
  BladesEdgeDB.relay.lastSeen = {}
  BladesEdgeDB.rosterSnapshot = nil
end

function M:RefreshRoster()
  self.rosterNames = {}
  if not self.inBladesEdge or not IsInGuild() then return end
  GuildRoster()
  local n = GetNumGuildMembers()
  for i = 1, n do
    local name = GetGuildRosterInfo(i)
    local plain = normalizeName(name)
    if plain then
      self.rosterNames[plain:lower()] = true
    end
  end
end

function M:IsCurrentGuildMember(sender)
  if not sender or not self.inBladesEdge then return false end
  local plain = normalizeName(sender)
  if not plain then return false end
  local player = UnitName("player")
  if player and plain:lower() == player:lower() then return true end
  if not next(self.rosterNames) then
    self:RefreshRoster()
  end
  return self.rosterNames[plain:lower()] == true
end

function M:Update()
  local wasBlades = self.inBladesEdge
  if not IsInGuild() then
    self.guildReady = true
    self.inBladesEdge = false
    self.rosterNames = {}
    self:SyncSavedGuildFlags()
    self:ClearCachedRelayData()
    return
  end

  local guildName = GetGuildInfo("player")
  if guildName == nil or guildName == "" then
    self.guildReady = false
    return
  end

  self.guildReady = true
  self.inBladesEdge = guildName == BE_GUILD_NAME
  self:SyncSavedGuildFlags()

  if self.inBladesEdge then
    self:RefreshRoster()
    if not wasBlades then
      BE.Characters:RefreshCurrent()
      if not BladesEdgeDB.firstRunComplete then
        BE.Settings:ShowFirstRun()
      end
    end
  else
    self.rosterNames = {}
    self:ClearCachedRelayData()
  end
end

function M:WhenReady(fn, attempt)
  attempt = attempt or 0
  if self.guildReady then
    fn()
    return
  end
  if attempt > 30 then return end
  C_Timer.After(1, function()
    M:Update()
    M:WhenReady(fn, attempt + 1)
  end)
end

function M:OnLogin()
  self:Update()
  self:WhenReady(function()
    if M.inBladesEdge then
      BE.Characters:RefreshCurrent()
      C_Timer.After(1, function()
        BE.Settings:ShowFirstRun()
        BE.Roster:MaybeSnapshot()
        BE.Relay:OnLoginDelayed()
      end)
    else
      BE.Settings:ShowMembersOnly()
    end
  end)
end