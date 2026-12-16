BE = BE or {}
BE.Popup = {}
local M = BE.Popup

local queue = {}
local frame

local function ensureFrame()
  if frame then return frame end
  frame = CreateFrame("Frame", "BEBLFGPopup", UIParent, "BackdropTemplate")
  frame:SetSize(360, 220)
  frame:SetPoint("CENTER")
  frame:SetBackdrop({
    bgFile = "Interface\\Buttons\\WHITE8X8",
    edgeFile = "Interface\\Tooltips\\UI-Tooltip-Border",
    tile = true,
    tileSize = 16,
    edgeSize = 16,
    insets = { left = 4, right = 4, top = 4, bottom = 4 },
  })
  frame:SetBackdropColor(0.10, 0.07, 0.03, 0.95)
  frame:SetBackdropBorderColor(0.79, 0.59, 0.10, 1)
  frame:Hide()

  local crest = frame:CreateTexture(nil, "ARTWORK")
  crest:SetTexture("Interface\\AddOns\\BladesEdge\\Textures\\crest.tga")
  crest:SetSize(40, 40)
  crest:SetPoint("TOPLEFT", 12, -10)

  frame.title = frame:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  frame.title:SetPoint("TOPLEFT", crest, "TOPRIGHT", 8, -4)
  frame.title:SetTextColor(0.79, 0.59, 0.10)

  frame.body = frame:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  frame.body:SetPoint("TOPLEFT", 16, -58)
  frame.body:SetWidth(328)
  frame.body:SetJustifyH("LEFT")

  local function mkBtn(text, anchor, x, y, handler)
    local b = CreateFrame("Button", nil, frame, "UIPanelButtonTemplate")
    b:SetSize(110, 22)
    b:SetPoint(anchor, x, y)
    b:SetText(text)
    b:SetScript("OnClick", handler)
    return b
  end

  frame.data = nil

  mkBtn("Interested", "BOTTOMLEFT", 16, 14, function()
    local d = frame.data
    if d then BE.LFG:SendInterest(d.id, d.matchChar.name, d.poster) end
    frame:Hide()
    M:ShowNext()
  end)

  mkBtn("Snooze 30m", "BOTTOMLEFT", 132, 14, function()
    local name = UnitName("player")
    if name then BladesEdgeDB.lfg.snoozeUntil[name] = time() + 30 * 60 end
    frame:Hide()
    M:ShowNext()
  end)

  mkBtn("Decline", "BOTTOMLEFT", 248, 14, function()
    frame:Hide()
    M:ShowNext()
  end)

  mkBtn("Backup", "BOTTOMLEFT", 132, 42, function()
    local d = frame.data
    if d then BE.LFG:SendBackup(d.id, d.matchChar.name) end
    frame:Hide()
    M:ShowNext()
  end)

  return frame
end

function M:Show(payload)
  local f = ensureFrame()
  f.data = payload
  local needs = payload.needs
  local needParts = {}
  if (needs.tank or 0) > 0 then needParts[#needParts + 1] = "tank" end
  if (needs.healer or 0) > 0 then needParts[#needParts + 1] = "healer" end
  if (needs.dps or 0) > 0 then needParts[#needParts + 1] = "dps" end
  f.title:SetText("Blades Edge LFG")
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
  if BE.LFG:ShouldHoldPopup() then return end
  if #queue > 0 and (not frame or not frame:IsShown()) then
    self:ShowNext()
  end
end