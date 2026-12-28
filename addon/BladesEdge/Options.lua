BE = BE or {}
BE.Options = {}
local M = BE.Options

local category
local panel
local content
local scroll
local built = false

local LAYOUT_LEFT = 16
local PAD = 10
local SECTION_GAP = 20
local CONTENT_WIDTH = 520

local SHARE_LABEL = "Share character data with guild officers"
local SHARE_TIP =
  "Shares character names, levels, classes, and professions with Blades Edge officers through the in-game addon relay."

local contentCursorY
local charSection
local lowerSection
local lowerCursorY
local placingInLower = false

local function s()
  return BladesEdgeDB.settings
end

local function configureEditBox(box, onEnterPressed)
  box:SetAutoFocus(false)
  box:ClearFocus()
  box:SetScript("OnEscapePressed", function(self) self:ClearFocus() end)
  if onEnterPressed then
    box:SetScript("OnEnterPressed", onEnterPressed)
  else
    box:SetScript("OnEnterPressed", function(self) self:ClearFocus() end)
  end
end

local function clearEditFocusWithin(root)
  local focus = GetCurrentKeyBoardFocus and GetCurrentKeyBoardFocus()
  if not focus then return end
  local p = focus
  while p do
    if p == root then
      focus:ClearFocus()
      return
    end
    p = p:GetParent()
  end
end

local function layoutParent()
  return placingInLower and lowerSection or content
end

local function attachWidget(widget, leftPad, gapBefore, minHeight)
  leftPad = leftPad or LAYOUT_LEFT
  gapBefore = gapBefore or PAD
  minHeight = minHeight or 0
  local parent = layoutParent()
  local cy = placingInLower and lowerCursorY or contentCursorY
  local blockH = widget:GetHeight()
  if not blockH or blockH == 0 then
    blockH = math.max(minHeight, 1)
    widget:SetHeight(blockH)
  else
    blockH = math.max(minHeight, blockH)
    widget:SetHeight(blockH)
  end
  widget:SetPoint("TOPLEFT", parent, "TOPLEFT", leftPad, cy - gapBefore)
  local nextY = cy - gapBefore - blockH
  if placingInLower then
    lowerCursorY = nextY
  else
    contentCursorY = nextY
  end
end

function M:UpdateContentHeight()
  if not content then return end
  local charTop = content.beCharSectionTopY or 0
  local charH = charSection and charSection:GetHeight() or 0
  local lowerH = lowerSection and math.max(0, -lowerCursorY) or 0
  content:SetHeight(math.max(640, charTop + charH + SECTION_GAP + lowerH + 48))
end

local function updateContentWidth()
  if not scroll or not content then return end
  local w = scroll:GetWidth()
  if w and w > 0 then
    content:SetWidth(math.max(CONTENT_WIDTH + 32, w - 4))
  end
end

local sliderSeq = 0

local function wireTooltip(widget, title, body)
  widget:SetScript("OnEnter", function()
    GameTooltip:SetOwner(widget, "ANCHOR_RIGHT")
    GameTooltip:SetText(title, 1, 1, 1)
    GameTooltip:AddLine(body, 0.9, 0.85, 0.7, true)
    GameTooltip:Show()
  end)
  widget:SetScript("OnLeave", function() GameTooltip:Hide() end)
end

local function addHeading(text, firstSection)
  local block = CreateFrame("Frame", nil, layoutParent())
  block:SetWidth(CONTENT_WIDTH)
  local t = block:CreateFontString(nil, "ARTWORK", "GameFontNormalLarge")
  t:SetPoint("TOPLEFT", 0, 0)
  t:SetTextColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3])
  t:SetText(text)
  local th = math.max(20, t:GetStringHeight())
  block:SetHeight(th + 2)
  attachWidget(block, LAYOUT_LEFT, firstSection and 0 or SECTION_GAP, 20)
end

local function addMutedLines(lines, width)
  width = width or CONTENT_WIDTH - 8
  local block = CreateFrame("Frame", nil, layoutParent())
  block:SetWidth(width)
  local y = 0
  for _, line in ipairs(lines) do
    local t = block:CreateFontString(nil, "ARTWORK", "GameFontHighlightSmall")
    t:SetWidth(width)
    t:SetJustifyH("LEFT")
    t:SetTextColor(0.55, 0.48, 0.35)
    t:SetText(line)
    t:SetPoint("TOPLEFT", 0, y)
    y = y - math.max(12, t:GetStringHeight()) - 4
  end
  block:SetHeight(math.max(12, math.abs(y)))
  attachWidget(block, LAYOUT_LEFT + 4, PAD, 12)
  return block
end

local function hideSliderLowHigh(slider)
  local name = slider:GetName()
  if not name then return end
  local low = _G[name .. "Low"]
  local high = _G[name .. "High"]
  if low then low:Hide() end
  if high then high:Hide() end
end

local function addCheck(label, tooltip, getter, setter, loud, disabled)
  local block = CreateFrame("Frame", nil, layoutParent())
  block:SetWidth(CONTENT_WIDTH)
  local cb = CreateFrame("CheckButton", nil, block, "UICheckButtonTemplate")
  cb:SetPoint("TOPLEFT", 4, 0)
  cb:SetChecked(getter())
  if disabled then
    cb:Disable()
    cb:SetAlpha(0.55)
  end
  cb:SetScript("OnClick", function(self)
    if disabled then return end
    local v = self:GetChecked()
    setter(v)
    if loud then BE:Print(label .. (v and " enabled." or " disabled.")) end
  end)
  local t = block:CreateFontString(nil, "ARTWORK", "GameFontHighlight")
  t:SetPoint("LEFT", cb, "RIGHT", 4, 0)
  t:SetWidth(CONTENT_WIDTH - 40)
  t:SetJustifyH("LEFT")
  t:SetTextColor(unpack(BE_COLOR_INK))
  if disabled then t:SetAlpha(0.55) end
  t:SetText(label)
  block:SetHeight(math.max(28, cb:GetHeight()))
  wireTooltip(cb, label, tooltip)
  wireTooltip(t, label, tooltip)
  attachWidget(block, LAYOUT_LEFT, PAD, 28)
  return cb
end

local function addSlider(label, tooltip, minV, maxV, step, getter, setter, disabled)
  local block = CreateFrame("Frame", nil, layoutParent())
  block:SetWidth(CONTENT_WIDTH)
  local title = block:CreateFontString(nil, "ARTWORK", "GameFontHighlight")
  title:SetPoint("TOPLEFT", 4, 0)
  title:SetTextColor(unpack(BE_COLOR_INK))
  if disabled then title:SetAlpha(0.55) end
  title:SetText(label)
  local val = block:CreateFontString(nil, "ARTWORK", "GameFontHighlightSmall")
  val:SetPoint("LEFT", title, "RIGHT", 8, 0)
  val:SetTextColor(0.6, 0.55, 0.4)
  val:SetText(tostring(getter()))
  sliderSeq = sliderSeq + 1
  local slName = "BladesEdgeOptSlider" .. sliderSeq
  local sl = CreateFrame("Slider", slName, block, "OptionsSliderTemplate")
  sl:SetPoint("TOPLEFT", title, "BOTTOMLEFT", 0, -8)
  sl:SetWidth(300)
  sl:SetHeight(16)
  sl:SetMinMaxValues(minV, maxV)
  sl:SetValueStep(step)
  sl:SetObeyStepOnDrag(true)
  sl:SetValue(getter())
  hideSliderLowHigh(sl)
  if disabled then
    sl:Disable()
    sl:SetAlpha(0.55)
  end
  sl:SetScript("OnValueChanged", function(_, value)
    if disabled then return end
    value = math.floor(value / step + 0.5) * step
    setter(value)
    val:SetText(tostring(value))
  end)
  block:SetHeight(52)
  wireTooltip(sl, label, tooltip)
  attachWidget(block, LAYOUT_LEFT, PAD, 52)
end

local function addGoldButton(label, width, onClick, gapBefore)
  local btn = BE.UI:CreateGoldButton(layoutParent(), label, width)
  attachWidget(btn, LAYOUT_LEFT + 8, gapBefore or PAD, 26)
  btn:SetScript("OnClick", onClick)
  return btn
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
  if not charSection then return end
  if content.beCharRows then
    for _, row in ipairs(content.beCharRows) do row:Hide() end
  end
  content.beCharRows = {}

  local y = 0
  for _, c in ipairs(allCharacters()) do
    local row = CreateFrame("Frame", nil, charSection)
    row:SetWidth(CONTENT_WIDTH)
    local mark = c.hidden and " (hidden)" or (c.isMain and " (main)" or "")
    local profText = BE.Professions:FormatList(c.professions)
    local hasProf = profText ~= "-"
    local title = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    title:SetPoint("TOPLEFT", 0, 0)
    title:SetWidth(CONTENT_WIDTH - 148)
    title:SetJustifyH("LEFT")
    title:SetTextColor(unpack(BE_COLOR_INK))
    if hasProf then
      title:SetText(("%s - lvl %d %s%s"):format(c.name, c.level or 0, c.class or "?", mark))
      local prof = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
      prof:SetPoint("TOPLEFT", title, "BOTTOMLEFT", 0, -2)
      prof:SetWidth(CONTENT_WIDTH - 148)
      prof:SetJustifyH("LEFT")
      prof:SetTextColor(0.55, 0.48, 0.35)
      prof:SetText(profText)
      row:SetHeight(math.max(24, title:GetStringHeight() + prof:GetStringHeight() + 6))
    else
      title:SetText(("%s - lvl %d %s%s"):format(c.name, c.level or 0, c.class or "?", mark))
      row:SetHeight(math.max(24, title:GetStringHeight() + 4))
    end
    local mainBtn = BE.UI:CreateGoldButton(row, "Main", 64)
    mainBtn:SetPoint("TOPRIGHT", -72, 0)
    mainBtn:SetScript("OnClick", function()
      BE.Characters:SetMain(c.name)
      BE:Print(c.name .. " marked as your main.")
      M:RefreshCharacterRows()
    end)
    local hideBtn = BE.UI:CreateGoldButton(row, c.hidden and "Show" or "Hide", 64)
    hideBtn:SetPoint("TOPRIGHT", 0, 0)
    hideBtn:SetScript("OnClick", function()
      local wasHidden = c.hidden
      BE.Characters:ToggleHidden(c.name)
      BE:Print(c.name .. (wasHidden and " shown for LFG." or " hidden from LFG."))
      M:RefreshCharacterRows()
    end)
    row:SetPoint("TOPLEFT", charSection, "TOPLEFT", 0, y)
    y = y - row:GetHeight() - 6
    content.beCharRows[#content.beCharRows + 1] = row
  end

  charSection:SetHeight(math.max(28, -y))
  M:UpdateContentHeight()
end

local function buildOfficerSnapshotSection()
  addHeading("Officers only (companion uploader)")
  addMutedLines({
    "Only officers running the Blades Edge companion app on their PC need these.",
    "If you don't have the companion installed, you can ignore this section.",
  })
  addCheck(
    "Include periodic guild roster snapshots",
    "Captures a light guild roster at most every few days for the website uploader.",
    function() return s().rosterSnapshotEnabled end,
    function(v) s().rosterSnapshotEnabled = v and true or false end,
    true,
    false
  )
  addSlider(
    "Snapshot interval (days)",
    "Minimum days between optional roster snapshots.",
    1, 7, 1,
    function() return s().rosterSnapshotDays or 2 end,
    function(v) s().rosterSnapshotDays = v end,
    false
  )
end

local function buildControls()
  local _, headerContentTop = BE.UI:ApplyLogoHeader(content, 8, 8)
  content.beContentTop = headerContentTop

  contentCursorY = headerContentTop - 22

  local sub = content:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  sub:SetWidth(CONTENT_WIDTH)
  sub:SetJustifyH("LEFT")
  sub:SetTextColor(0.55, 0.48, 0.35)
  sub:SetText("Guild addon - LFG, alt awareness, officer sharing")
  local subH = math.max(12, sub:GetStringHeight())
  sub:SetPoint("TOPLEFT", content, "TOPLEFT", LAYOUT_LEFT + 4, contentCursorY - 6)
  contentCursorY = contentCursorY - 6 - subH

  addHeading("Sharing", true)
  addCheck(SHARE_LABEL, SHARE_TIP, function() return s().shareEnabled end, function(v)
    s().shareEnabled = v and true or false
    if v and BE:IsActive() then
      BE.Characters:RefreshCurrent()
      BE.Relay:BroadcastClaims()
    end
  end, true)
  addMutedLines({
    "Sharing happens automatically between addon users in game; no companion app needed.",
  })

  addHeading("Dungeon & quest popups")
  addCheck(
    "Silence All Requests",
    "Master mute - no dungeon or quest alert pop-ups.",
    function() return s().silenceAllAlerts == true end,
    function(v) s().silenceAllAlerts = v and true or false end,
    true
  )
  addCheck(
    "Silence Dungeon Requests",
    "Mute dungeon group-finder alert pop-ups only.",
    function() return s().silenceDungeonAlerts == true end,
    function(v) s().silenceDungeonAlerts = v and true or false end,
    true
  )
  addCheck(
    "Silence Quest Requests",
    "Mute quest group-finder alert pop-ups only.",
    function() return s().silenceQuestAlerts == true end,
    function(v) s().silenceQuestAlerts = v and true or false end,
    true
  )
  addCheck(
    "Pause dungeon & quest popups",
    "Temporary break from all group popups (same as Silence All).",
    function() return s().pausePopups == true end,
    function(v) s().pausePopups = v and true or false end,
    true
  )
  addMutedLines({
    "Alerts are ON by default. Silence options keep the addon installed without spammy pop-ups.",
  })
  addCheck(
    "Match on any alt on this account",
    "Any alt on this WoW account may be offered for dungeon matches.",
    function() return s().openOnAnyAlt end,
    function(v) s().openOnAnyAlt = v and true or false end,
    false
  )
  addCheck(
    "Play sound on match popup",
    "Plays a short interface sound when a group match popup appears.",
    function() return s().popupSoundEnabled ~= false end,
    function(v) s().popupSoundEnabled = v and true or false end,
    false
  )

  do
    local block = CreateFrame("Frame", nil, layoutParent())
    block:SetWidth(CONTENT_WIDTH)
    local title = block:CreateFontString(nil, "ARTWORK", "GameFontHighlight")
    title:SetPoint("TOPLEFT", 4, 0)
    title:SetTextColor(unpack(BE_COLOR_INK))
    title:SetText("Popup sound")
    local sounds = BE.Popup:ListSounds()
    local label = block:CreateFontString(nil, "ARTWORK", "GameFontHighlightSmall")
    label:SetPoint("TOPLEFT", title, "BOTTOMLEFT", 0, -8)
    label:SetWidth(220)
    label:SetJustifyH("LEFT")
    label:SetTextColor(0.6, 0.55, 0.4)
    local function refreshLabel()
      local idx = s().popupSoundIndex or 1
      if idx < 1 then idx = 1 end
      if idx > #sounds then idx = #sounds end
      label:SetText(sounds[idx] and sounds[idx].label or "Default")
    end
    refreshLabel()
    local prev = BE.UI:CreateGoldButton(block, "<", 28)
    prev:SetPoint("TOPLEFT", label, "TOPRIGHT", 8, 4)
    prev:SetScript("OnClick", function()
      local idx = (s().popupSoundIndex or 1) - 1
      if idx < 1 then idx = #sounds end
      s().popupSoundIndex = idx
      refreshLabel()
    end)
    local nextBtn = BE.UI:CreateGoldButton(block, ">", 28)
    nextBtn:SetPoint("LEFT", prev, "RIGHT", 4, 0)
    nextBtn:SetScript("OnClick", function()
      local idx = (s().popupSoundIndex or 1) + 1
      if idx > #sounds then idx = 1 end
      s().popupSoundIndex = idx
      refreshLabel()
    end)
    local playBtn = BE.UI:CreateGoldButton(block, "Play", 56)
    playBtn:SetPoint("LEFT", nextBtn, "RIGHT", 8, 0)
    playBtn:SetScript("OnClick", function()
      BE.Popup:PreviewSoundAt(s().popupSoundIndex or 1)
    end)
    block:SetHeight(52)
    attachWidget(block, LAYOUT_LEFT, PAD, 52)
  end
  addCheck(
    "Hold popups during combat",
    "Queue group match popups until you leave combat.",
    function() return s().popupHoldInCombat ~= false end,
    function(v) s().popupHoldInCombat = v and true or false end,
    false
  )
  addCheck(
    "Hold popups in instances",
    "Queue group match popups while inside an instance.",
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
  addMutedLines({
    "Mark your main and hide alts you do not want offered for dungeon matches.",
    "To pull alts from another WoW account, whisper-sync while both characters are online with this addon.",
  })

  do
    local block = CreateFrame("Frame", nil, layoutParent())
    block:SetWidth(CONTENT_WIDTH)
    local title = block:CreateFontString(nil, "ARTWORK", "GameFontHighlight")
    title:SetPoint("TOPLEFT", 4, 0)
    title:SetTextColor(unpack(BE_COLOR_INK))
    title:SetText("Sync another account")
    local edit = CreateFrame("EditBox", nil, block, "InputBoxTemplate")
    configureEditBox(edit, function(self)
      BE.Characters:RequestSyncFrom(self:GetText())
      self:ClearFocus()
    end)
    edit:SetSize(200, 24)
    edit:SetPoint("TOPLEFT", title, "BOTTOMLEFT", 0, -8)
    edit:SetMaxLetters(24)
    if block.beSyncEdit then block.beSyncEdit = edit end
    M.syncNameEdit = edit
    local syncBtn = BE.UI:CreateGoldButton(block, "Sync Alts", 100)
    syncBtn:SetPoint("LEFT", edit, "RIGHT", 10, 0)
    syncBtn:SetScript("OnClick", function()
      BE.Characters:RequestSyncFrom(edit:GetText())
    end)
    block:SetHeight(48)
    attachWidget(block, LAYOUT_LEFT, PAD, 48)
  end

  local charAnchorY = contentCursorY - PAD
  content.beCharSectionTopY = math.abs(charAnchorY)
  charSection = CreateFrame("Frame", nil, content)
  charSection:SetWidth(CONTENT_WIDTH)
  charSection:SetPoint("TOPLEFT", content, "TOPLEFT", LAYOUT_LEFT + 4, charAnchorY)
  charSection:SetHeight(28)
  M:RefreshCharacterRows()

  placingInLower = true
  lowerSection = CreateFrame("Frame", nil, content)
  lowerSection:SetWidth(CONTENT_WIDTH + 16)
  lowerSection:SetPoint("TOPLEFT", charSection, "BOTTOMLEFT", -(LAYOUT_LEFT + 4), -SECTION_GAP)
  lowerCursorY = 0

  addHeading("Interface")
  addGoldButton("Open Blades Edge Hub", 170, function() BE.Hub:Open("home") end, PAD)

  if BE:IsOfficer() then
    addHeading("Officers")
    local offBtn = addGoldButton("Open officer panel", 160, function() BE.Officer:TogglePanel() end)
    wireTooltip(offBtn, "Officer panel", "Read-only view of addon-relayed alt groups on this PC.")
    buildOfficerSnapshotSection()
  end

  addHeading("Data")
  local resetBtn = addGoldButton("Reset addon data...", 160, function() M:ConfirmReset() end)
  wireTooltip(resetBtn, "Reset addon data", "Clears relay cache, snapshots, and LFG snoozes on this PC.")

  lowerSection:SetHeight(math.max(1, -lowerCursorY + 8))
  M:UpdateContentHeight()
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

  scroll = CreateFrame("ScrollFrame", "BladesEdgeOptionsScroll", panel, "UIPanelScrollFrameTemplate")
  scroll:SetPoint("TOPLEFT", 8, -6)
  scroll:SetPoint("BOTTOMRIGHT", -8, 8)
  local scrollBar = scroll.ScrollBar or (scroll:GetName() and _G[scroll:GetName() .. "ScrollBar"])
  if scrollBar then
    scrollBar:ClearAllPoints()
    scrollBar:SetPoint("TOPLEFT", scroll, "TOPRIGHT", 4, -16)
    scrollBar:SetPoint("BOTTOMLEFT", scroll, "BOTTOMRIGHT", 4, 16)
  end

  content = CreateFrame("Frame", nil, scroll)
  content:SetWidth(CONTENT_WIDTH + 32)
  content:SetHeight(800)
  scroll:SetScrollChild(content)

  buildControls()
  updateContentWidth()

  panel:SetScript("OnShow", function()
    updateContentWidth()
    M:UpdateContentHeight()
  end)
  panel:HookScript("OnHide", function() clearEditFocusWithin(panel) end)
  scroll:SetScript("OnSizeChanged", function()
    updateContentWidth()
  end)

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
  updateContentWidth()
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