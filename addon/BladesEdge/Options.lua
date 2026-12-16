BE = BE or {}
BE.Options = {}
local M = BE.Options

local category
local panel
local content
local contentHeight = 0
local built = false

local SHARE_LABEL = "Share character data with guild officers"
local SHARE_TIP =
  "Shares character names, levels, classes, and professions with Blades Edge officers through the in-game addon relay."

local function s()
  return BladesEdgeDB.settings
end

local function nextY(amount)
  contentHeight = contentHeight - amount
  return contentHeight
end

local function addHeading(text)
  local y = nextY(24)
  local t = content:CreateFontString(nil, "ARTWORK", "GameFontNormalLarge")
  t:SetPoint("TOPLEFT", 16, y)
  t:SetTextColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3])
  t:SetText(text)
end

local function wireTooltip(widget, title, body)
  widget:SetScript("OnEnter", function()
    GameTooltip:SetOwner(widget, "ANCHOR_RIGHT")
    GameTooltip:SetText(title, 1, 1, 1)
    GameTooltip:AddLine(body, 0.9, 0.85, 0.7, true)
    GameTooltip:Show()
  end)
  widget:SetScript("OnLeave", function() GameTooltip:Hide() end)
end

local function addCheck(label, tooltip, getter, setter, loud)
  local y = nextY(28)
  local cb = CreateFrame("CheckButton", nil, content, "UICheckButtonTemplate")
  cb:SetPoint("TOPLEFT", 20, y)
  cb:SetChecked(getter())
  cb:SetScript("OnClick", function(self)
    local v = self:GetChecked()
    setter(v)
    if loud then BE:Print(label .. (v and " enabled." or " disabled.")) end
  end)
  local t = content:CreateFontString(nil, "ARTWORK", "GameFontHighlight")
  t:SetPoint("LEFT", cb, "RIGHT", 4, 0)
  t:SetWidth(520)
  t:SetJustifyH("LEFT")
  t:SetTextColor(unpack(BE_COLOR_INK))
  t:SetText(label)
  wireTooltip(cb, label, tooltip)
  wireTooltip(t, label, tooltip)
  return cb
end

local function addSlider(label, tooltip, minV, maxV, step, getter, setter)
  local y = nextY(44)
  local t = content:CreateFontString(nil, "ARTWORK", "GameFontHighlight")
  t:SetPoint("TOPLEFT", 24, y)
  t:SetTextColor(unpack(BE_COLOR_INK))
  t:SetText(label)
  local val = content:CreateFontString(nil, "ARTWORK", "GameFontHighlightSmall")
  val:SetPoint("LEFT", t, "RIGHT", 8, 0)
  val:SetTextColor(0.6, 0.55, 0.4)
  local sl = CreateFrame("Slider", nil, content, "OptionsSliderTemplate")
  sl:SetPoint("TOPLEFT", t, "BOTTOMLEFT", 0, -6)
  sl:SetWidth(280)
  sl:SetMinMaxValues(minV, maxV)
  sl:SetValueStep(step)
  sl:SetObeyStepOnDrag(true)
  sl:SetValue(getter())
  sl:SetScript("OnValueChanged", function(_, value)
    value = math.floor(value / step + 0.5) * step
    setter(value)
    val:SetText(tostring(value))
  end)
  val:SetText(tostring(getter()))
  wireTooltip(sl, label, tooltip)
end

local function allCharacters()
  local list = {}
  for _, rec in pairs(BladesEdgeDB.characters) do
    if type(rec) == "table" and rec.name then list[#list + 1] = rec end
  end
  table.sort(list, function(a, b) return a.name < b.name end)
  return list
end

function M:RefreshCharacterRows()
  if not content or not content.beCharAnchorY then return end
  if content.beCharRows then
    for _, row in ipairs(content.beCharRows) do row:Hide() end
  end
  content.beCharRows = {}
  local y = content.beCharAnchorY
  for _, c in ipairs(allCharacters()) do
    y = y - 26
    local row = CreateFrame("Frame", nil, content)
    row:SetSize(520, 24)
    row:SetPoint("TOPLEFT", 20, y)
    local label = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    label:SetPoint("LEFT", 0, 0)
    label:SetTextColor(unpack(BE_COLOR_INK))
    local mark = c.hidden and " (hidden)" or (c.isMain and " (main)" or "")
    label:SetText(("%s — lvl %d %s%s"):format(c.name, c.level or 0, c.class or "?", mark))
    local mainBtn = BE.UI:CreateGoldButton(row, "Main", 64)
    mainBtn:SetPoint("RIGHT", -72, 0)
    mainBtn:SetScript("OnClick", function()
      BE.Characters:SetMain(c.name)
      BE:Print(c.name .. " marked as your main.")
      M:RefreshCharacterRows()
    end)
    local hideBtn = BE.UI:CreateGoldButton(row, c.hidden and "Show" or "Hide", 64)
    hideBtn:SetPoint("RIGHT", 0, 0)
    hideBtn:SetScript("OnClick", function()
      local wasHidden = c.hidden
      BE.Characters:ToggleHidden(c.name)
      BE:Print(c.name .. (wasHidden and " shown for LFG." or " hidden from LFG."))
      M:RefreshCharacterRows()
    end)
    content.beCharRows[#content.beCharRows + 1] = row
  end
  content:SetHeight(math.max(720, math.abs(y) + 320))
end

local function buildControls()
  contentHeight = -88

  local banner = content:CreateTexture(nil, "ARTWORK")
  banner:SetTexture("Interface\\AddOns\\BladesEdge\\Textures\\banner.tga")
  banner:SetHeight(64)
  banner:SetPoint("TOPLEFT", 8, -8)
  banner:SetPoint("TOPRIGHT", -8, -8)

  local crest = content:CreateTexture(nil, "OVERLAY")
  crest:SetTexture("Interface\\AddOns\\BladesEdge\\Textures\\crest_64.tga")
  crest:SetSize(40, 40)
  crest:SetPoint("TOPLEFT", 20, -16)

  local title = content:CreateFontString(nil, "OVERLAY", "GameFontNormalHuge")
  title:SetPoint("LEFT", crest, "RIGHT", 8, 0)
  title:SetTextColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3])
  title:SetText("Blades Edge")

  local sub = content:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  sub:SetPoint("TOPLEFT", title, "BOTTOMLEFT", 0, -4)
  sub:SetTextColor(0.55, 0.48, 0.35)
  sub:SetText("Guild addon — LFG, alt awareness, officer sharing")

  addHeading("Sharing")
  addCheck(SHARE_LABEL, SHARE_TIP, function() return s().shareEnabled end, function(v)
    s().shareEnabled = v and true or false
    if v and BE:IsActive() then
      BE.Characters:RefreshCurrent()
      BE.Relay:BroadcastClaims()
    end
  end, true)

  addHeading("Guild roster snapshot")
  addCheck(
    "Include periodic guild roster snapshots",
    "Captures a light guild roster at most every few days for officers.",
    function() return s().rosterSnapshotEnabled end,
    function(v) s().rosterSnapshotEnabled = v and true or false end,
    true
  )
  addSlider(
    "Snapshot interval (days)",
    "Minimum days between optional roster snapshots.",
    1, 7, 1,
    function() return s().rosterSnapshotDays or 2 end,
    function(v) s().rosterSnapshotDays = v end
  )

  addHeading("Dungeon LFG")
  addCheck(
    "Open for dungeons",
    "Guildies running this addon can match your alts to their dungeon posts.",
    function() return s().openForDungeons end,
    function(v) s().openForDungeons = v and true or false end,
    true
  )
  addCheck(
    "Match on any alt on this account",
    "Any alt on this WoW account may be offered for dungeon matches.",
    function() return s().openOnAnyAlt end,
    function(v) s().openOnAnyAlt = v and true or false end,
    false
  )
  local postBtn = BE.UI:CreateGoldButton(content, "Post LFG…", 130)
  postBtn:SetPoint("TOPLEFT", 24, nextY(36))
  postBtn:SetScript("OnClick", function() BE.LFG:ShowPostDialog() end)

  addHeading("LFG popup")
  addCheck(
    "Play sound on match popup",
    "Plays a short interface sound when a dungeon match popup appears.",
    function() return s().popupSoundEnabled ~= false end,
    function(v) s().popupSoundEnabled = v and true or false end,
    false
  )
  addCheck(
    "Hold popups during combat",
    "Queue dungeon match popups until you leave combat.",
    function() return s().popupHoldInCombat ~= false end,
    function(v) s().popupHoldInCombat = v and true or false end,
    false
  )
  addCheck(
    "Hold popups in instances",
    "Queue dungeon match popups while inside an instance.",
    function() return s().popupHoldInInstances ~= false end,
    function(v) s().popupHoldInInstances = v and true or false end,
    false
  )
  addSlider(
    "Snooze duration (minutes)",
    "How long Snooze suppresses new popups on this character.",
    15, 120, 15,
    function() return s().snoozeMinutes or 30 end,
    function(v) s().snoozeMinutes = v end
  )

  addHeading("My characters")
  local hint = content:CreateFontString(nil, "ARTWORK", "GameFontHighlightSmall")
  hint:SetPoint("TOPLEFT", 24, nextY(8))
  hint:SetWidth(520)
  hint:SetJustifyH("LEFT")
  hint:SetTextColor(0.55, 0.48, 0.35)
  hint:SetText("Mark your main and hide alts you do not want offered for dungeon matches.")
  content.beCharAnchorY = nextY(22)
  M:RefreshCharacterRows()

  contentHeight = -math.max(420, math.abs(content.beCharAnchorY) + 26 * #allCharacters())

  addHeading("Interface")
  addCheck(
    "Show minimap button",
    "Show or hide the Blades Edge crest button near the minimap.",
    function() return s().minimapButton ~= false end,
    function(v)
      s().minimapButton = v and true or false
      BE.Minimap:ApplyVisibility()
    end,
    true
  )

  if BE:IsOfficer() then
    addHeading("Officers")
    local offBtn = BE.UI:CreateGoldButton(content, "Open officer panel", 160)
    offBtn:SetPoint("TOPLEFT", 24, nextY(36))
    offBtn:SetScript("OnClick", function() BE.Officer:TogglePanel() end)
    wireTooltip(offBtn, "Officer panel", "Read-only view of addon-relayed alt groups on this PC.")
  end

  addHeading("Data")
  local resetBtn = BE.UI:CreateGoldButton(content, "Reset addon data…", 160)
  resetBtn:SetPoint("TOPLEFT", 24, nextY(36))
  resetBtn:SetScript("OnClick", function() M:ConfirmReset() end)
  wireTooltip(resetBtn, "Reset addon data", "Clears relay cache, snapshots, and LFG snoozes on this PC.")
end

function M:ConfirmReset()
  StaticPopup_Show("BE_RESET_DATA")
end

StaticPopupDialogs["BE_RESET_DATA"] = {
  text = "Clear relay cache, roster snapshots, and LFG snoozes for Blades Edge on this PC?",
  button1 = "Reset",
  button2 = "Cancel",
  OnAccept = function()
    BE:ResetLocalData()
    BE:Print("Local addon data cleared.")
    M:RefreshCharacterRows()
  end,
  timeout = 0,
  whileDead = true,
  hideOnEscape = true,
  preferredIndex = 3,
}

function BE:ResetLocalData()
  BladesEdgeDB.relay = { claims = {}, roster = {}, lastSeen = {}, officerRoster = {} }
  BladesEdgeDB.rosterSnapshot = nil
  BladesEdgeDB.lfg = { snoozeUntil = {}, backups = {} }
end

function M:EnsurePanel()
  if built then return end
  built = true

  panel = CreateFrame("Frame", "BladesEdgeOptionsPanel")
  panel.name = "Blades Edge"

  local border = CreateFrame("Frame", nil, panel, "BackdropTemplate")
  border:SetAllPoints()
  BE.UI:ApplyPanelBackdrop(border)
  border:SetBackdropColor(26 / 255, 18 / 255, 8 / 255, 0.85)

  local scroll = CreateFrame("ScrollFrame", nil, panel, "UIPanelScrollFrameTemplate")
  scroll:SetPoint("TOPLEFT", 12, -8)
  scroll:SetPoint("BOTTOMRIGHT", -28, 12)

  content = CreateFrame("Frame", nil, scroll)
  content:SetSize(560, 800)
  scroll:SetScrollChild(content)

  buildControls()

  if Settings and Settings.RegisterCanvasLayoutCategory then
    category = Settings.RegisterCanvasLayoutCategory(panel, "Blades Edge")
    Settings.RegisterAddOnCategory(category)
    M.openMode = "settings"
  elseif InterfaceOptions_AddCategory then
    InterfaceOptions_AddCategory(panel)
    M.openMode = "interface"
  else
    M.openMode = "fallback"
  end
end

function M:Open()
  self:EnsurePanel()
  if M.openMode == "settings" and Settings and Settings.OpenToCategory and category then
    Settings.OpenToCategory(category:GetID())
  elseif M.openMode == "interface" and InterfaceOptionsFrame_Show then
    InterfaceOptionsFrame_Show()
    if InterfaceOptionsFrame_OpenToCategory then InterfaceOptionsFrame_OpenToCategory(panel) end
  else
    panel:SetParent(UIParent)
    panel:SetSize(620, 520)
    panel:ClearAllPoints()
    panel:SetPoint("CENTER")
    panel:Show()
  end
end