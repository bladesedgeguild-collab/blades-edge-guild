BE = BE or {}
local BE = BE

local DEFAULTS = {
  version = 1,
  account = "",
  clientBuild = "",
  guildMember = false,
  guildName = "",
  nonMemberNotified = false,
  firstRunComplete = false,
  settings = {
    shareEnabled = false,
    rosterSnapshotEnabled = true,
    rosterSnapshotDays = 2,
    lastRosterSnapshot = 0,
    pausePopups = false,
    silenceDungeonAlerts = false,
    silenceQuestAlerts = false,
    silenceAllAlerts = false,
    openOnAnyAlt = true,
    popupSoundEnabled = true,
    popupSoundIndex = 1,
    popupHoldInCombat = true,
    popupHoldInInstances = true,
    snoozeMinutes = 30,
  },
  characters = {},
  rosterSnapshot = nil,
  relay = {
    claims = {},
    roster = {},
    lastSeen = {},
    officerRoster = {},
  },
  lfg = {
    snoozeUntil = {},
    backups = {},
  },
  mailer = {
    subject = "",
    body = "",
    queue = {},
    sent = {},
    skipped = {},
  },
  -- v0.5.9: 5 o'clock, floating 10px outside the minimap rim.
  minimapAngle = -60,
  minimapPosVersion = 0,
}

function BE:InitDB()
  if type(BladesEdgeDB) ~= "table" then
    BladesEdgeDB = {}
  end
  for k, v in pairs(DEFAULTS) do
    if BladesEdgeDB[k] == nil then
      if type(v) == "table" then
        BladesEdgeDB[k] = CopyTable(v)
      else
        BladesEdgeDB[k] = v
      end
    end
  end
  if not BladesEdgeDB.relay then BladesEdgeDB.relay = CopyTable(DEFAULTS.relay) end
  if not BladesEdgeDB.settings then BladesEdgeDB.settings = CopyTable(DEFAULTS.settings) end
  if not BladesEdgeDB.characters then BladesEdgeDB.characters = {} end
  if not BladesEdgeDB.lfg then BladesEdgeDB.lfg = CopyTable(DEFAULTS.lfg) end
  if not BladesEdgeDB.mailer then BladesEdgeDB.mailer = CopyTable(DEFAULTS.mailer) end
  if type(BladesEdgeDB.mailer.sent) ~= "table" then BladesEdgeDB.mailer.sent = {} end
  if type(BladesEdgeDB.mailer.skipped) ~= "table" then BladesEdgeDB.mailer.skipped = {} end
  if type(BladesEdgeDB.mailer.queue) ~= "table" then BladesEdgeDB.mailer.queue = {} end
  for k, v in pairs(DEFAULTS.settings) do
    if BladesEdgeDB.settings[k] == nil then
      BladesEdgeDB.settings[k] = v
    end
  end
  if BladesEdgeDB.settings.pausePopups == nil then
    BladesEdgeDB.settings.pausePopups = false
  end
  if BladesEdgeDB.settings.popupSoundIndex == nil then
    BladesEdgeDB.settings.popupSoundIndex = 1
  end
  -- One-time move from the old inside-rim default (and any unsaved 220 deg)
  -- to 5 o'clock floating outside. Players can still drag afterward.
  if (BladesEdgeDB.minimapPosVersion or 0) < 2 then
    BladesEdgeDB.minimapAngle = -60
    BladesEdgeDB.minimapPosVersion = 2
  end
  if type(BladesEdgeDB.minimapAngle) ~= "number" then
    BladesEdgeDB.minimapAngle = -60
  end
  BladesEdgeDB.clientBuild = GetBuildInfo and GetBuildInfo() or BladesEdgeDB.clientBuild
end

function BE:PopupsPaused()
  return BladesEdgeDB.settings.pausePopups == true
end

function BE:GetAccountKey()
  if BladesEdgeDB.account and BladesEdgeDB.account ~= "" then
    return BladesEdgeDB.account
  end
  local realm = GetRealmName and GetRealmName() or "Unknown"
  return ("realm:%s"):format(realm)
end

function BE:SetAccountKey(key)
  BladesEdgeDB.account = key
end

function BE:GetCharRecord(name)
  name = name or UnitName("player")
  if not name then return nil end
  if not BladesEdgeDB.characters[name] then
    BladesEdgeDB.characters[name] = { name = name }
  end
  return BladesEdgeDB.characters[name]
end

function BE:Settings()
  return BladesEdgeDB.settings
end

function BE:IsShareEnabled()
  return BladesEdgeDB.settings.shareEnabled == true
end

function BE:IsActive()
  return BE.Guild and BE.Guild.guildReady and BE.Guild.inBladesEdge
end

function BE:CanShare()
  return self:IsActive() and self:IsShareEnabled()
end

function BE:IsOfficer()
  if not self:IsActive() then return false end
  if not IsInGuild() then return false end
  if IsGuildLeader and IsGuildLeader() then return true end
  if CanEditOfficerNote and CanEditOfficerNote() then return true end
  local _, _, rankIndex = GetGuildInfo("player")
  return rankIndex ~= nil and rankIndex <= 1
end