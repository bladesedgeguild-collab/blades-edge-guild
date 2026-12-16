BE = BE or {}
BE.Settings = {}
local M = BE.Settings

local panel

function M:ShowFirstRun()
  if BladesEdgeDB.firstRunComplete then return end
  StaticPopup_Show("BE_FIRST_RUN")
end

StaticPopupDialogs["BE_FIRST_RUN"] = {
  text = "Share your characters with Blades Edge officers and the guild site? This sends alt names, class, and level only when you upload via the companion tool. Nothing leaves your PC except through that uploader.",
  button1 = "Enable sharing",
  button2 = "Not now",
  button3 = "Open /be settings",
  OnAccept = function()
    BladesEdgeDB.settings.shareEnabled = true
    BladesEdgeDB.firstRunComplete = true
  end,
  OnCancel = function()
    BladesEdgeDB.settings.shareEnabled = false
    BladesEdgeDB.firstRunComplete = true
  end,
  OnAlt = function()
    BladesEdgeDB.firstRunComplete = true
    BE.Settings:TogglePanel()
  end,
  timeout = 0,
  whileDead = true,
  hideOnEscape = true,
  preferredIndex = 3,
}

function M:TogglePanel()
  if panel and panel:IsShown() then
    panel:Hide()
    return
  end
  self:BuildPanel()
  panel:Show()
end

function M:BuildPanel()
  if panel then
    panel:Show()
    return
  end
  panel = CreateFrame("Frame", "BESettingsPanel", UIParent, "BasicFrameTemplateWithInset")
  panel:SetSize(440, 360)
  panel:SetPoint("CENTER")
  panel.title = panel:CreateFontString(nil, "OVERLAY")
  panel.title:SetFontObject("GameFontHighlight")
  panel.title:SetPoint("TOP", 0, -5)
  panel.title:SetText("Blades Edge — /be settings")

  local y = -40
  local function addCheck(label, getter, setter)
    local cb = CreateFrame("CheckButton", nil, panel, "UICheckButtonTemplate")
    cb:SetPoint("TOPLEFT", 16, y)
    cb:SetChecked(getter())
    cb:SetScript("OnClick", function(self)
      setter(self:GetChecked())
    end)
    local t = panel:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
    t:SetPoint("LEFT", cb, "RIGHT", 4, 0)
    t:SetText(label)
    y = y - 28
    return cb
  end

  addCheck(
    "Share my characters with officers and the guild site (companion upload)",
    function() return BladesEdgeDB.settings.shareEnabled end,
    function(v) BladesEdgeDB.settings.shareEnabled = v and true or false end
  )
  addCheck(
    "Include light guild roster snapshots (at most every 2 days)",
    function() return BladesEdgeDB.settings.rosterSnapshotEnabled end,
    function(v) BladesEdgeDB.settings.rosterSnapshotEnabled = v and true or false end
  )
  addCheck(
    "Open for dungeons (matches find you first)",
    function() return BladesEdgeDB.settings.openForDungeons end,
    function(v) BladesEdgeDB.settings.openForDungeons = v and true or false end
  )
  addCheck(
    "Open for dungeons on any alt on this account",
    function() return BladesEdgeDB.settings.openOnAnyAlt end,
    function(v) BladesEdgeDB.settings.openOnAnyAlt = v and true or false end
  )

  local lfgBtn = CreateFrame("Button", nil, panel, "UIPanelButtonTemplate")
  lfgBtn:SetSize(160, 24)
  lfgBtn:SetPoint("TOPLEFT", 16, y - 10)
  lfgBtn:SetText("Post LFG…")
  lfgBtn:SetScript("OnClick", function() M:ShowLfgDialog() end)

  if BE:IsOfficer() then
    local offBtn = CreateFrame("Button", nil, panel, "UIPanelButtonTemplate")
    offBtn:SetSize(160, 24)
    offBtn:SetPoint("LEFT", lfgBtn, "RIGHT", 8, 0)
    offBtn:SetText("Officer view")
    offBtn:SetScript("OnClick", function() BE.Officer:TogglePanel() end)
  end
end

function M:ShowLfgDialog()
  if not BE_DUNGEONS or #BE_DUNGEONS == 0 then return end
  local d = BE_DUNGEONS[1]
  for _, cand in ipairs(BE_DUNGEONS) do
    if cand.availableNow and BE_LevelFit.isYourLevelDungeon(cand, UnitLevel("player") or 1) then
      d = cand
      break
    end
  end
  BE.LFG:Post(d.id, { tank = 1, healer = 1, dps = 0 }, "Posted from /be panel")
end

SLASH_BLADESEDGE1 = "/be"
SlashCmdList["BLADESEDGE"] = function(msg)
  msg = (msg or ""):gsub("^%s+", ""):gsub("%s+$", ""):lower()
  if msg == "officer" then
    BE.Officer:TogglePanel()
  elseif msg == "lfg" then
    M:ShowLfgDialog()
  elseif msg == "chars" then
    for _, c in ipairs(BE.Characters:ListForMatching()) do
      print(("- %s%s lvl %d %s"):format(
        c.name,
        c.isMain and " (main)" or "",
        c.level or 0,
        c.class or "?"
      ))
    end
  else
    M:TogglePanel()
  end
end