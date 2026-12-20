BE = BE or {}
BE.Popup = {}
local M = BE.Popup

local queue = {}
local frame
local snoozeBtn
local snoozeHint

local function timingAccent(timing)
  if timing == BE_TIMING_SOON then
    return BE_COLOR_SOON, "Looking Soon"
  end
  return BE_COLOR_READY, "Ready Now"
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
  frame = BE.UI:CreateGuildFrame("BEBLFGPopup", 420, 420)
  frame.beAccent = frame:CreateTexture(nil, "BACKGROUND")
  frame.beAccent:SetColorTexture(0.1, 1, 0.43, 0.12)
  frame.beAccent:SetPoint("TOPLEFT", 8, frame.beContentTop + 4)
  frame.beAccent:SetPoint("TOPRIGHT", -8, frame.beContentTop + 4)
  frame.beAccent:SetHeight(64)

  frame.heading = BE.UI:CreateFrameHeading(frame, "Guild group")

  frame.body = BE.UI:CreateBodyText(frame, 380)
  frame.body:ClearAllPoints()
  frame.body:SetPoint("TOPLEFT", 20, frame.beContentTop - 28)

  frame.timingBadge = frame:CreateFontString(nil, "OVERLAY", "GameFontNormalSmall")
  frame.timingBadge:SetPoint("TOPLEFT", frame.body, "BOTTOMLEFT", 0, -8)
  frame.timingBadge:SetJustifyH("LEFT")

  local function mkBtn(text, anchor, x, y, handler)
    local b = BE.UI:CreateGoldButton(frame, text, 108)
    b:SetPoint(anchor, x, y)
    b:SetScript("OnClick", handler)
    return b
  end

  frame.data = nil

  mkBtn("Interested", "BOTTOMLEFT", 18, 16, function()
    local d = frame.data
    if d then
      BE.LFG:SendInterest(d.id, d.matchChar.name, d.poster, d.post or d)
    end
    frame:Hide()
    M:ShowNext()
  end)

  snoozeBtn = mkBtn("Snooze (30m)", "BOTTOMLEFT", 134, 16, function()
    local name = UnitName("player")
    local mins = BladesEdgeDB.settings.snoozeMinutes or 30
    if name then BladesEdgeDB.lfg.snoozeUntil[name] = time() + mins * 60 end
    BE:Print(("Group popups snoozed for %d minutes."):format(mins))
    frame:Hide()
    M:ShowNext()
  end)

  mkBtn("Decline", "BOTTOMLEFT", 250, 16, function()
    frame:Hide()
    M:ShowNext()
  end)

  snoozeHint = frame:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  snoozeHint:SetPoint("TOPLEFT", snoozeBtn, "TOPRIGHT", 6, -2)
  snoozeHint:SetWidth(120)
  snoozeHint:SetJustifyH("LEFT")
  snoozeHint:SetTextColor(0.5, 0.45, 0.32)
  snoozeHint:SetText("Change snooze in\nOptions.")

  return frame
end

function M:Show(payload)
  if not BE:IsActive() or BE:PopupsPaused() then return end
  local f = ensureFrame()
  f.data = payload
  local timing = payload.timing or BE_TIMING_NOW
  local accent, timingName = timingAccent(timing)
  f.beAccent:SetColorTexture(accent[1], accent[2], accent[3], 0.14)

  local title = "Dungeon match"
  local body
  if payload.kind == "quest" or (payload.post and payload.post.kind == "quest") then
    title = "Quest group"
    local post = payload.post or payload
    local target = (post.questName and post.questName ~= "") and post.questName or (post.zone or "questing")
    if timing == BE_TIMING_SOON then
      body = ("%s is looking to run %s soon in %s.\n\nLet them know if you're interested so you can coordinate a time."):format(
        payload.poster,
        target,
        post.zone or "?"
      )
    else
      body = ("%s is ready for %s in %s right now.\n\nInterested?"):format(payload.poster, target, post.zone or "?")
    end
  else
    local dungeon = payload.dungeon
    local dname = dungeon and dungeon.name or "a dungeon"
    local recMin = dungeon and dungeon.recMin or "?"
    local recMax = dungeon and dungeon.recMax or "?"
    local pLvl = payload.posterLevel or 0
    local pClass = BE.LFG:ClassLabel(payload.posterClass or "?")
    local pRole = (payload.posterRole or "dps"):upper()
    local fitRole = (payload.role or "dps"):upper()
  local rangeStr = ("(%s-%s)"):format(tostring(recMin), tostring(recMax))

    if payload.isAltMatch then
      title = "Your Alt Can Help!"
      body = ("You have an alt, %s (Lv %d %s), that can help %s as %s in %s %s!"):format(
        payload.matchChar and payload.matchChar.name or "?",
        payload.matchChar and payload.matchChar.level or 0,
        BE.LFG:ClassLabel(payload.matchChar and payload.matchChar.class),
        payload.poster,
        fitRole,
        dname,
        rangeStr
      )
    else
      title = "Dungeon Group Forming!"
      body = ("[%s] (Lv %d %s) wants to run %s %s as %s.\n\nYou're right in range and can join as %s!"):format(
        payload.poster,
        pLvl,
        pClass,
        dname,
        rangeStr,
        pRole,
        fitRole
      )
    end
  end

  f.heading:SetText(title)
  f.body:SetText(body)
  f.timingBadge:SetTextColor(accent[1], accent[2], accent[3])
  f.timingBadge:SetText(("[%s]"):format(timingName))

  if snoozeBtn then
    local mins = BladesEdgeDB.settings.snoozeMinutes or 30
    snoozeBtn:SetText(("Snooze (%dm)"):format(mins))
  end

  self:PlayPopupSound()
  f:Show()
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
  if not BE:IsActive() or BE:PopupsPaused() then return end
  if BE.LFG:ShouldHoldPopup() then return end
  if #queue > 0 and (not frame or not frame:IsShown()) then
    self:ShowNext()
  end
end