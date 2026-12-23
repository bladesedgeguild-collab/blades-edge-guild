BE = BE or {}
BE.Popup = {}
local M = BE.Popup

local queue = {}
local frame
local hideTimer
local POPUP_W = 280
local POPUP_H = 168
local AUTO_HIDE_SECONDS = 50
local MARGIN = 16

local function cancelHideTimer()
  if hideTimer then
    hideTimer:Cancel()
    hideTimer = nil
  end
end

function M:GetSoundKit()
  local st = BladesEdgeDB.settings
  local idx = st.popupSoundIndex or 1
  local sounds = {}
  for _, entry in ipairs(BE_POPUP_SOUNDS or {}) do
    if entry.kit then sounds[#sounds + 1] = entry end
  end
  if #sounds == 0 then return nil end
  if idx < 1 then idx = 1 end
  if idx > #sounds then idx = #sounds end
  return sounds[idx].kit
end

function M:PlayPopupSound()
  local st = BladesEdgeDB.settings
  if st.popupSoundEnabled == false or not PlaySound then return end
  local kit = self:GetSoundKit()
  if kit then pcall(PlaySound, kit) end
end

function M:PreviewSoundAt(index)
  local sounds = {}
  for _, entry in ipairs(BE_POPUP_SOUNDS or {}) do
    if entry.kit then sounds[#sounds + 1] = entry end
  end
  if #sounds == 0 or not PlaySound then return end
  if index < 1 then index = 1 end
  if index > #sounds then index = #sounds end
  pcall(PlaySound, sounds[index].kit)
end

function M:ListSounds()
  local sounds = {}
  for _, entry in ipairs(BE_POPUP_SOUNDS or {}) do
    if entry.kit then sounds[#sounds + 1] = entry end
  end
  return sounds
end

local function ensureFrame()
  if frame then return frame end

  -- Compact top-left alert — never steals keyboard / never modal.
  frame = CreateFrame("Frame", "BEBLFGPopup", UIParent, "BackdropTemplate")
  frame:SetSize(POPUP_W, POPUP_H)
  frame:SetPoint("TOPLEFT", UIParent, "TOPLEFT", MARGIN, -MARGIN)
  frame:SetFrameStrata("DIALOG")
  frame:SetFrameLevel(200)
  frame:EnableKeyboard(false)
  frame:EnableMouse(true)
  frame:SetMovable(false)
  BE.UI:ApplyPanelBackdrop(frame)

  -- Do not register as UISpecialFrames (Escape must not trap on this).
  frame:SetScript("OnKeyDown", nil)
  if frame.SetPropagateKeyboardInput then
    frame:SetPropagateKeyboardInput(true)
  end

  local crest = frame:CreateTexture(nil, "ARTWORK")
  crest:SetTexture("Interface\\AddOns\\BladesEdge\\Textures\\crest_32.tga")
  crest:SetSize(22, 22)
  crest:SetPoint("TOPLEFT", 10, -10)

  frame.heading = frame:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  frame.heading:SetPoint("TOPLEFT", crest, "TOPRIGHT", 6, -2)
  frame.heading:SetPoint("TOPRIGHT", -10, -10)
  frame.heading:SetJustifyH("LEFT")
  frame.heading:SetTextColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3])
  frame.heading:SetText("Guildie request")

  frame.body = frame:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  frame.body:SetPoint("TOPLEFT", 12, -38)
  frame.body:SetPoint("TOPRIGHT", -12, -38)
  frame.body:SetJustifyH("LEFT")
  frame.body:SetTextColor(unpack(BE_COLOR_INK))
  frame.body:SetText("")

  frame.altLine = frame:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  frame.altLine:SetPoint("TOPLEFT", frame.body, "BOTTOMLEFT", 0, -6)
  frame.altLine:SetPoint("TOPRIGHT", frame.body, "BOTTOMRIGHT", 0, -6)
  frame.altLine:SetJustifyH("LEFT")
  frame.altLine:SetTextColor(BE_COLOR_READY[1], BE_COLOR_READY[2], BE_COLOR_READY[3])
  frame.altLine:SetText("")

  local accept = BE.UI:CreateGoldButton(frame, "I'm In!", 110)
  accept:SetPoint("BOTTOMLEFT", 12, 12)
  accept:SetScript("OnClick", function()
    local d = frame.data
    cancelHideTimer()
    if d then
      local charName = (d.matchChar and d.matchChar.name) or (UnitName("player") or "?")
      BE.LFG:SendInterest(d.id, charName, d.poster, d.post or d)
    end
    frame:Hide()
    M:ShowNext()
  end)

  local dismiss = BE.UI:CreateGoldButton(frame, "Not Now", 110)
  dismiss:SetPoint("BOTTOMRIGHT", -12, 12)
  dismiss:SetScript("OnClick", function()
    local d = frame.data
    cancelHideTimer()
    if d and d.id then
      BE.LFG:MarkDismissed(d.id)
    end
    frame:Hide()
    M:ShowNext()
  end)

  frame.data = nil
  frame:Hide()
  return frame
end

local function scheduleAutoHide()
  cancelHideTimer()
  hideTimer = C_Timer.NewTimer(AUTO_HIDE_SECONDS, function()
    if frame and frame:IsShown() then
      local d = frame.data
      if d and d.id then
        BE.LFG:MarkDismissed(d.id)
      end
      frame:Hide()
      M:ShowNext()
    end
  end)
end

function M:Show(payload)
  if not BE:IsActive() then return end
  if BE.LFG:AlertsSilenced(payload and payload.kind) then return end
  if payload and payload.id and BE.LFG:WasDismissed(payload.id) then return end

  local f = ensureFrame()
  f.data = payload

  local title = "Guildie request"
  local body = ""
  local alt = ""

  if payload.kind == "quest" then
    title = "Quest group request"
    local goal = payload.goal or payload.questName or "questing"
    local range = ""
    if payload.minLevel and payload.maxLevel then
      range = (" (%d–%d)"):format(payload.minLevel, payload.maxLevel)
    end
    body = ("%s wants help with %s in %s%s."):format(
      payload.poster or "?",
      goal,
      payload.zone or "?",
      range
    )
  else
    title = "Dungeon group request"
    local names = payload.dungeonNames
    local dname
    if names and #names > 0 then
      dname = names[1]
      if #names > 1 then dname = dname .. (" +%d"):format(#names - 1) end
    else
      dname = payload.dungeon and payload.dungeon.name or "a dungeon"
    end
    local roles = ""
    if payload.roles and #payload.roles > 0 then
      roles = " as " .. table.concat(payload.roles, "/"):upper()
    end
    body = ("%s (Lv %d) is looking for %s%s."):format(
      payload.poster or "?",
      payload.posterLevel or 0,
      dname,
      roles
    )
  end

  if payload.isAltMatch and payload.matchChar then
    alt = ("Matches your alt: %s (%d)"):format(
      payload.matchChar.name or "?",
      payload.matchChar.level or 0
    )
  elseif payload.note and payload.note ~= "" then
    alt = payload.note
  end

  f.heading:SetText(title)
  f.body:SetText(body)
  f.altLine:SetText(alt or "")

  -- Keep height compact; grow slightly if text is long.
  local extra = math.max(0, (f.body:GetStringHeight() or 0) - 36)
  f:SetHeight(POPUP_H + math.min(40, extra))

  self:PlayPopupSound()
  f:ClearAllPoints()
  f:SetPoint("TOPLEFT", UIParent, "TOPLEFT", MARGIN, -MARGIN)
  f:Show()
  scheduleAutoHide()
end

function M:Queue(payload)
  queue[#queue + 1] = payload
end

function M:ShowNext()
  if #queue == 0 then return end
  local nextPayload = table.remove(queue, 1)
  self:Show(nextPayload)
end

function M:OnUpdateTick()
  if not BE:IsActive() then return end
  if BE.LFG:ShouldHoldPopup() then return end
  if #queue > 0 and (not frame or not frame:IsShown()) then
    self:ShowNext()
  end
end
