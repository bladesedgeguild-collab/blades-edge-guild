BE = BE or {}
BE.Popup = {}
local M = BE.Popup

local queue = {}
local frame
local snoozeBtn

local function ensureFrame()
  if frame then return frame end
  frame = BE.UI:CreateGuildFrame("BEBLFGPopup", 400, 400)
  BE.UI:CreateFrameHeading(frame, "Dungeon match")

  frame.body = BE.UI:CreateBodyText(frame, 360)
  frame.body:SetPoint("TOPLEFT", 20, frame.beContentTop - 22)

  local function mkBtn(text, anchor, x, y, handler)
    local b = BE.UI:CreateGoldButton(frame, text, 100)
    b:SetPoint(anchor, x, y)
    b:SetScript("OnClick", handler)
    return b
  end

  frame.data = nil

  mkBtn("Interested", "BOTTOMLEFT", 18, 16, function()
    local d = frame.data
    if d then BE.LFG:SendInterest(d.id, d.matchChar.name, d.poster) end
    frame:Hide()
    M:ShowNext()
  end)

  snoozeBtn = mkBtn("Snooze", "BOTTOMLEFT", 130, 16, function()
    local name = UnitName("player")
    local mins = BladesEdgeDB.settings.snoozeMinutes or 30
    if name then BladesEdgeDB.lfg.snoozeUntil[name] = time() + mins * 60 end
    BE:Print(("LFG popups snoozed for %d minutes."):format(mins))
    frame:Hide()
    M:ShowNext()
  end)

  mkBtn("Decline", "BOTTOMLEFT", 242, 16, function()
    frame:Hide()
    M:ShowNext()
  end)

  mkBtn("Backup", "BOTTOMLEFT", 130, 46, function()
    local d = frame.data
    if d then BE.LFG:SendBackup(d.id, d.matchChar.name) end
    frame:Hide()
    M:ShowNext()
  end)

  return frame
end

function M:Show(payload)
  if not BE:IsActive() then return end
  local f = ensureFrame()
  f.data = payload
  local needs = payload.needs
  local needParts = {}
  if (needs.tank or 0) > 0 then needParts[#needParts + 1] = "tank" end
  if (needs.healer or 0) > 0 then needParts[#needParts + 1] = "healer" end
  if (needs.dps or 0) > 0 then needParts[#needParts + 1] = "dps" end
  f.body:SetText(
    ("%s is looking for %s (needs %s).\n\nYour alt %s (lvl %d) fits as %s."):format(
      payload.poster,
      payload.dungeon.name,
      table.concat(needParts, ", "),
      payload.matchChar.name,
      payload.matchChar.level or 0,
      payload.role or "?"
    )
  )
  if snoozeBtn then
    local mins = BladesEdgeDB.settings.snoozeMinutes or 30
    snoozeBtn:SetText(("Snooze %dm"):format(mins))
  end
  local st = BladesEdgeDB.settings
  if st.popupSoundEnabled ~= false and PlaySound then
    pcall(PlaySound, 567) -- UI tape measure / light tick
  end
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
  if not BE:IsActive() then return end
  if BE.LFG:ShouldHoldPopup() then return end
  if #queue > 0 and (not frame or not frame:IsShown()) then
    self:ShowNext()
  end
end