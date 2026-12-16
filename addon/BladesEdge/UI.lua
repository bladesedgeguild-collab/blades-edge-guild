BE = BE or {}
BE.UI = {}
local U = BE.UI

local TEX = "Interface\\AddOns\\BladesEdge\\Textures\\"
local BG = { 26 / 255, 18 / 255, 8 / 255, 0.96 }
local BG2 = { 0.12, 0.08, 0.04, 1 }
local GOLD = BE_COLOR_GOLD
local INK = BE_COLOR_INK
local MUTED = { 0.54, 0.48, 0.35 }

local BACKDROP = {
  bgFile = "Interface\\Buttons\\WHITE8X8",
  edgeFile = "Interface\\Tooltips\\UI-Tooltip-Border",
  tile = true,
  tileSize = 16,
  edgeSize = 18,
  insets = { left = 5, right = 5, top = 5, bottom = 5 },
}

function U:ApplyPanelBackdrop(frame)
  frame:SetBackdrop(BACKDROP)
  frame:SetBackdropColor(unpack(BG))
  frame:SetBackdropBorderColor(GOLD[1], GOLD[2], GOLD[3], 1)
end

function U:CreateGuildFrame(name, width, height, titleText)
  local f = CreateFrame("Frame", name, UIParent, "BackdropTemplate")
  f:SetSize(width, height)
  f:SetPoint("CENTER")
  f:SetFrameStrata("DIALOG")
  self:ApplyPanelBackdrop(f)

  local banner = f:CreateTexture(nil, "ARTWORK", nil, 0)
  banner:SetTexture(TEX .. "banner.tga")
  banner:SetPoint("TOPLEFT", 8, -8)
  banner:SetPoint("TOPRIGHT", -8, -8)
  banner:SetHeight(72)
  banner:SetTexCoord(0, 1, 0, 1)

  local scene = f:CreateTexture(nil, "BACKGROUND", nil, -1)
  scene:SetTexture(TEX .. "header_scene_512x128.tga")
  scene:SetAlpha(0.22)
  scene:SetPoint("TOPLEFT", 10, -78)
  scene:SetPoint("TOPRIGHT", -10, -78)
  scene:SetHeight(40)

  local crest = f:CreateTexture(nil, "OVERLAY")
  crest:SetTexture(TEX .. "crest_64.tga")
  crest:SetSize(48, 48)
  crest:SetPoint("TOPLEFT", 18, -18)

  local title = f:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  title:SetPoint("TOPLEFT", crest, "TOPRIGHT", 8, -6)
  title:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  title:SetText(titleText or "Blades Edge")

  local close = CreateFrame("Button", nil, f, "UIPanelCloseButton")
  close:SetPoint("TOPRIGHT", -2, -2)
  close:SetScript("OnClick", function() f:Hide() end)

  f.beTitle = title
  f.beBanner = banner
  f.beCrest = crest
  f:Hide()
  return f
end

function U:CreateBodyText(parent, width)
  local t = parent:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  t:SetWidth(width)
  t:SetJustifyH("LEFT")
  t:SetTextColor(INK[1], INK[2], INK[3])
  t:SetPoint("TOPLEFT", 20, -100)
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