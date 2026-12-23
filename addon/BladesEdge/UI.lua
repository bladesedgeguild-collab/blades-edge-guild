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
  logo:SetTexCoord(h.u0, h.u1, h.v0, h.v1)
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

local function clampFrameToScreen(frame)
  if not frame or not frame.GetRect then return end
  local left, bottom, width, height = frame:GetRect()
  if not left or not width then return end
  local screenW = GetScreenWidth() * UIParent:GetEffectiveScale()
  local screenH = GetScreenHeight() * UIParent:GetEffectiveScale()
  local pad = 8
  local right = left + width
  local top = bottom + height
  local newLeft, newBottom = left, bottom
  if left < pad then newLeft = pad end
  if right > screenW - pad then newLeft = screenW - width - pad end
  if bottom < pad then newBottom = pad end
  if top > screenH - pad then newBottom = screenH - height - pad end
  if newLeft ~= left or newBottom ~= bottom then
    frame:ClearAllPoints()
    frame:SetPoint("BOTTOMLEFT", UIParent, "BOTTOMLEFT", newLeft, newBottom)
  end
end

function U:MakeDraggable(frame, globalName)
  frame:SetMovable(true)
  frame:EnableMouse(true)
  frame:RegisterForDrag("LeftButton")
  frame:SetScript("OnDragStart", function(self) self:StartMoving() end)
  frame:SetScript("OnDragStop", function(self)
    self:StopMovingOrSizing()
    clampFrameToScreen(self)
  end)
  if globalName and UISpecialFrames then
    local found = false
    for i = 1, #UISpecialFrames do
      if UISpecialFrames[i] == globalName then found = true break end
    end
    if not found then
      table.insert(UISpecialFrames, globalName)
    end
  end
end

function U:CreateGuildFrame(name, width, height, opts)
  opts = opts or {}
  local f = CreateFrame("Frame", name, UIParent, "BackdropTemplate")
  f:SetSize(width, height)
  f:SetPoint("CENTER")
  f:SetFrameStrata("DIALOG")
  self:ApplyPanelBackdrop(f)

  if opts.noLogoHeader then
    f.beContentTop = -(opts.titleBarHeight or 32)
  else
    local _, contentTop = self:ApplyLogoHeader(f)
    f.beContentTop = contentTop
  end

  local close = CreateFrame("Button", nil, f, "UIPanelCloseButton")
  close:SetPoint("TOPRIGHT", -2, -2)
  close:SetScript("OnClick", function() f:Hide() end)
  f.beClose = close

  if opts.draggable then
    self:MakeDraggable(f, name)
  end

  f:Hide()
  return f
end

function U:CreateTitleBar(parent, titleText)
  local bar = CreateFrame("Frame", nil, parent)
  bar:SetPoint("TOPLEFT", 8, -6)
  bar:SetPoint("TOPRIGHT", -36, -6)
  bar:SetHeight(24)
  bar:EnableMouse(true)
  bar:RegisterForDrag("LeftButton")
  bar:SetScript("OnDragStart", function()
    if parent:IsMovable() then parent:StartMoving() end
  end)
  bar:SetScript("OnDragStop", function()
    parent:StopMovingOrSizing()
  end)

  local crest = parent:CreateTexture(nil, "ARTWORK")
  crest:SetTexture(TEX .. "crest_32.tga")
  crest:SetSize(28, 28)
  crest:SetPoint("TOPLEFT", 10, -6)
  bar.crest = crest

  local title = bar:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  title:SetPoint("CENTER", parent, "TOP", 0, -18)
  title:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  title:SetText(titleText or "")
  bar.title = title
  return bar
end

function U:ConfigureEditBox(box, onEnterPressed)
  box:SetAutoFocus(false)
  box:ClearFocus()
  box:SetScript("OnEscapePressed", function(self) self:ClearFocus() end)
  if onEnterPressed then
    box:SetScript("OnEnterPressed", onEnterPressed)
  else
    box:SetScript("OnEnterPressed", function(self) self:ClearFocus() end)
  end
end

function U:ClearEditFocusWithin(root)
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

function U:CreateInsetPanel(parent, w, h)
  local p = CreateFrame("Frame", nil, parent, "BackdropTemplate")
  if w and h then p:SetSize(w, h) end
  self:ApplyCardBackdrop(p)
  return p
end

local CARD_BG = { 0.133, 0.102, 0.047, 0.96 }

function U:ApplyCardBackdrop(frame, borderR, borderG, borderB, borderA)
  frame:SetBackdrop(BACKDROP)
  frame:SetBackdropColor(unpack(CARD_BG))
  frame:SetBackdropBorderColor(borderR or GOLD[1], borderG or GOLD[2], borderB or GOLD[3], borderA or 1)
end

function U:CreateAccentStripe(parent, color, height)
  height = height or 4
  local t = parent:CreateTexture(nil, "ARTWORK")
  t:SetColorTexture(color[1], color[2], color[3], 1)
  t:SetPoint("TOPLEFT", 1, -1)
  t:SetPoint("TOPRIGHT", -1, -1)
  t:SetHeight(height)
  return t
end

function U:CreateFramedIcon(parent, texturePath, size)
  size = size or 48
  local holder = CreateFrame("Frame", nil, parent, "BackdropTemplate")
  holder:SetSize(size + 8, size + 8)
  self:ApplyPanelBackdrop(holder)
  holder:SetBackdropColor(0.08, 0.06, 0.03, 0.9)
  local tex = holder:CreateTexture(nil, "ARTWORK")
  tex:SetTexture(texturePath)
  tex:SetSize(size, size)
  tex:SetPoint("CENTER")
  return holder, tex
end

function U:WireCardHover(frame, borderBright)
  borderBright = borderBright or { 0.96, 0.78, 0.30, 1 }
  frame:SetScript("OnEnter", function(self)
    self:SetBackdropBorderColor(borderBright[1], borderBright[2], borderBright[3], 1)
    if self.beWarm then
      self.beWarm:SetAlpha(0.12)
    end
  end)
  frame:SetScript("OnLeave", function(self)
    local c = self.beBorder or GOLD
    self:SetBackdropBorderColor(c[1], c[2], c[3], c[4] or 1)
    if self.beWarm then
      self.beWarm:SetAlpha(0)
    end
  end)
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
  b:SetFontString(label)
  b.beLabel = label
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