BE = BE or {}
BE.UI = {}
local U = BE.UI

local TEX = "Interface\\AddOns\\BladesEdge\\Textures\\"
local BG = { 26 / 255, 18 / 255, 8 / 255, 0.96 }
local BG2 = { 0.12, 0.08, 0.04, 1 }
local GOLD = BE_COLOR_GOLD
local INK = BE_COLOR_INK
local MUTED = { 0.54, 0.48, 0.35 }

local HEADER_INSET_X = 8
local HEADER_INSET_TOP = 8
local HEADER_PAD_BELOW = 10

local BACKDROP = {
  bgFile = "Interface\\Buttons\\WHITE8X8",
  edgeFile = "Interface\\Tooltips\\UI-Tooltip-Border",
  tile = true,
  tileSize = 16,
  edgeSize = 18,
  insets = { left = 5, right = 5, top = 5, bottom = 5 },
}

local function logoPixelAspect()
  local h = BE_HEADER_LOGO
  local cw = (h.u1 - h.u0) * h.canvasW
  local ch = (h.v1 - h.v0) * h.canvasH
  return cw / ch
end

function U:LogoHeaderHeight(frameWidth, insetX)
  insetX = insetX or HEADER_INSET_X
  local innerW = frameWidth - insetX * 2
  return innerW / logoPixelAspect()
end

function U:ApplyLogoHeader(parent, insetX, insetTop)
  insetX = insetX or HEADER_INSET_X
  insetTop = insetTop or HEADER_INSET_TOP
  local h = BE_HEADER_LOGO
  local logoH = self:LogoHeaderHeight(parent:GetWidth(), insetX)

  local logo = parent:CreateTexture(nil, "ARTWORK", nil, 1)
  logo:SetTexture(TEX .. h.file)
  logo:SetTexCoord(h.u0, h.v0, h.u1, h.v1)
  logo:SetHeight(logoH)
  logo:SetPoint("TOPLEFT", parent, "TOPLEFT", insetX, -insetTop)
  logo:SetPoint("TOPRIGHT", parent, "TOPRIGHT", -insetX, -insetTop)

  local contentTop = -(insetTop + logoH + HEADER_PAD_BELOW)
  return logo, contentTop
end

function U:ApplyPanelBackdrop(frame)
  frame:SetBackdrop(BACKDROP)
  frame:SetBackdropColor(unpack(BG))
  frame:SetBackdropBorderColor(GOLD[1], GOLD[2], GOLD[3], 1)
end

function U:CreateGuildFrame(name, width, height)
  local f = CreateFrame("Frame", name, UIParent, "BackdropTemplate")
  f:SetSize(width, height)
  f:SetPoint("CENTER")
  f:SetFrameStrata("DIALOG")
  self:ApplyPanelBackdrop(f)

  local _, contentTop = self:ApplyLogoHeader(f)
  f.beContentTop = contentTop

  local close = CreateFrame("Button", nil, f, "UIPanelCloseButton")
  close:SetPoint("TOPRIGHT", -2, -2)
  close:SetScript("OnClick", function() f:Hide() end)

  f:Hide()
  return f
end

function U:CreateFrameHeading(parent, text, yOffset)
  yOffset = yOffset or 0
  local t = parent:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  t:SetPoint("TOP", parent, "TOP", 0, (parent.beContentTop or -100) + yOffset)
  t:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  t:SetText(text)
  return t
end

function U:CreateBodyText(parent, width)
  local t = parent:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  t:SetWidth(width)
  t:SetJustifyH("LEFT")
  t:SetTextColor(INK[1], INK[2], INK[3])
  t:SetPoint("TOPLEFT", 20, parent.beContentTop or -100)
  return t
end

function U:CreateMutedText(parent, width)
  local t = parent:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  t:SetWidth(width)
  t:SetJustifyH("LEFT")
  t:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
  return t
end

function U:CreateGoldButton(parent, text, width)
  local b = CreateFrame("Button", nil, parent, "BackdropTemplate")
  b:SetSize(width or 110, 26)
  self:ApplyPanelBackdrop(b)
  b:SetBackdropColor(BG2[1], BG2[2], BG2[3], 1)
  local label = b:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  label:SetPoint("CENTER")
  label:SetText(text)
  label:SetTextColor(INK[1], INK[2], INK[3])
  b:SetScript("OnEnter", function(self)
    self:SetBackdropBorderColor(1, 0.85, 0.35, 1)
  end)
  b:SetScript("OnLeave", function(self)
    self:SetBackdropBorderColor(GOLD[1], GOLD[2], GOLD[3], 1)
  end)
  return b
end

function U:StyleMinimapButton(button)
  local ring = button:CreateTexture(nil, "OVERLAY")
  ring:SetTexture("Interface\\Buttons\\WHITE8X8")
  ring:SetVertexColor(GOLD[1], GOLD[2], GOLD[3], 0.85)
  ring:SetSize(34, 34)
  ring:SetPoint("CENTER")
  button:SetSize(34, 34)
end