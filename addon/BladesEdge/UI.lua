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

-- Thick beveled gold/bronze chrome (DialogBox / Professions-style outer frame).
local FRAME_BACKDROP = {
  bgFile = "Interface\\Buttons\\WHITE8X8",
  edgeFile = "Interface\\DialogFrame\\UI-DialogBox-Border",
  tile = true,
  tileSize = 32,
  edgeSize = 32,
  insets = { left = 11, right = 12, top = 12, bottom = 11 },
}

-- Kept for reference; CreateSoftInset uses BACKDROP (Tooltip border) instead -
-- WHITE8X8-as-edgeFile can be flaky on Classic-based clients.

-- Classic/Forever CreateTexture sublevel range is [-8, 7]. Never pass 8+.
local function createTex(parent, layer, sublevel)
  if sublevel ~= nil then
    return parent:CreateTexture(nil, layer, nil, sublevel)
  end
  return parent:CreateTexture(nil, layer)
end

local function logoPixelAspect()
  local h = BE_HEADER_LOGO
  local cw = (h.u1 - h.u0) * h.canvasW
  local ch = (h.v1 - h.v0) * h.canvasH
  return cw / ch
end

function U:HeaderLogoAspect()
  return logoPixelAspect()
end

-- Width/height that preserve the TGA UV content aspect (never squash).
function U:HeaderLogoSize(width)
  local w = width or 252
  return w, w / logoPixelAspect()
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

  local logo = createTex(parent, "ARTWORK", 1)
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

function U:ApplyFrameChrome(frame)
  frame:SetBackdrop(FRAME_BACKDROP)
  -- Warm dark interior matching Professions / Image 2.
  frame:SetBackdropColor(0.11, 0.08, 0.05, 0.96)
  -- DialogBox edge art is silver by default - tint warm bronze/gold.
  frame:SetBackdropBorderColor(0.85, 0.68, 0.36, 1)
end

function U:CreateSoftInset(parent, w, h)
  local p = CreateFrame("Frame", nil, parent, "BackdropTemplate")
  if w and h then p:SetSize(w, h) end
  -- Use the same tooltip-border inset style as CreateInsetPanel (proven on Forever).
  -- Avoid exotic WHITE8X8 edgeFile configs that can misbehave on Classic clients.
  p:SetBackdrop(BACKDROP)
  p:SetBackdropColor(0.055, 0.038, 0.018, 0.92)
  p:SetBackdropBorderColor(0.45, 0.36, 0.18, 0.55)
  return p
end

-- Solid-color fill that works whether SetColorTexture exists or not.
function U:SetSolidColor(texture, r, g, b, a)
  if not texture then return end
  a = a or 1
  if texture.SetColorTexture then
    texture:SetColorTexture(r, g, b, a)
  else
    texture:SetTexture(r, g, b, a)
  end
end

-- Circular crest medallion as a built-in top-left corner flourish.
-- Art is baked into crest_medallion.tga (circular alpha + antique bronze bezel)
-- so we never depend on CreateMaskTexture / SetPortraitToTexture / TrackingBorder.
function U:AttachCornerMedallion(parent)
  local iconSize = 84
  -- Sublevel 7 is the maximum legal value on Classic-based clients.
  local icon = createTex(parent, "OVERLAY", 7)
  icon:SetTexture(TEX .. "crest_medallion.tga")
  icon:SetSize(iconSize, iconSize)
  -- CENTER on TOPLEFT (14, -14): bottom-right of the 84x84 circle lands at
  -- (+56, -56) inside the corner margin, balanced on the frame chrome.
  icon:SetPoint("CENTER", parent, "TOPLEFT", 14, -14)

  parent.beMedallion = icon
  parent.beMedallionRing = nil
  return icon
end

-- Safe HookScript: Classic errors if the handler slot was never SetScript'd.
function U:HookScript(frame, scriptType, handler)
  if not frame or not scriptType or not handler then return end
  if not frame:GetScript(scriptType) then
    frame:SetScript(scriptType, function() end)
  end
  frame:HookScript(scriptType, handler)
end

-- Show the UIPanelScrollFrame scrollbar only when content overflows.
function U:UpdateScrollBarVisibility(scrollFrame)
  if not scrollFrame then return end
  local child = scrollFrame.GetScrollChild and scrollFrame:GetScrollChild()
  local viewH = (scrollFrame.GetHeight and scrollFrame:GetHeight()) or 0
  local childH = (child and child.GetHeight and child:GetHeight()) or 0
  local need = childH > (viewH + 2)

  local sb = scrollFrame.ScrollBar
  if not sb then
    local name = scrollFrame.GetName and scrollFrame:GetName()
    if name and _G then
      sb = _G[name .. "ScrollBar"]
    end
  end
  if not sb and scrollFrame.GetChildren then
    local children = { scrollFrame:GetChildren() }
    for i = 1, #children do
      local c = children[i]
      if c and c.GetObjectType and c:GetObjectType() == "Slider" then
        sb = c
        break
      end
    end
  end
  if sb then
    if need then
      if sb.Show then sb:Show() end
    else
      if sb.Hide then sb:Hide() end
      if scrollFrame.SetVerticalScroll then
        scrollFrame:SetVerticalScroll(0)
      end
    end
  end
  return need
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
  if opts.flatChrome then
    self:ApplyPanelBackdrop(f)
  else
    self:ApplyFrameChrome(f)
  end

  if opts.noLogoHeader then
    f.beContentTop = -(opts.titleBarHeight or 32)
  else
    local _, contentTop = self:ApplyLogoHeader(f)
    f.beContentTop = contentTop
  end

  local close = CreateFrame("Button", nil, f, "UIPanelCloseButton")
  close:SetPoint("TOPRIGHT", -5, -5)
  close:SetScript("OnClick", function() f:Hide() end)
  f.beClose = close

  if opts.draggable then
    self:MakeDraggable(f, name)
  end

  f:Hide()
  return f
end

function U:CreateTitleBar(parent, titleText, opts)
  opts = opts or {}
  local bar = CreateFrame("Frame", nil, parent)
  -- dragInsetLeft keeps the drag hit-rect clear of Back / medallion controls.
  local left = opts.dragInsetLeft or 14
  bar:SetPoint("TOPLEFT", left, -10)
  bar:SetPoint("TOPRIGHT", -40, -10)
  bar:SetHeight(24)
  bar:EnableMouse(true)
  bar:RegisterForDrag("LeftButton")
  bar:SetScript("OnDragStart", function()
    if parent:IsMovable() then parent:StartMoving() end
  end)
  bar:SetScript("OnDragStop", function()
    parent:StopMovingOrSizing()
    clampFrameToScreen(parent)
  end)

  if opts.smallCrest then
    local crest = parent:CreateTexture(nil, "ARTWORK")
    crest:SetTexture(TEX .. "crest_32.tga")
    crest:SetSize(28, 28)
    crest:SetPoint("TOPLEFT", 10, -6)
    bar.crest = crest
  else
    -- Default: large circular medallion overlapping the top-left corner.
    self:AttachCornerMedallion(parent)
  end

  local title = bar:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  -- Sit below the DialogBox bevel so the title isn't clipped by edge art.
  title:SetPoint("CENTER", parent, "TOP", 0, -28)
  title:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  title:SetText(titleText or "")
  bar.title = title
  return bar
end

-- Gold/bronze inner trim lines + corner rivet accents for polished panel chrome.
function U:AttachPanelTrims(parent, inset)
  inset = inset or 7
  local function line(r, g, b, a)
    local t = createTex(parent, "OVERLAY", 1)
    self:SetSolidColor(t, r, g, b, a)
    return t
  end
  local goldA = 0.42
  local top = line(GOLD[1], GOLD[2], GOLD[3], goldA)
  top:SetHeight(1)
  top:SetPoint("TOPLEFT", inset + 6, -inset)
  top:SetPoint("TOPRIGHT", -(inset + 6), -inset)
  local bot = line(GOLD[1], GOLD[2], GOLD[3], goldA * 0.85)
  bot:SetHeight(1)
  bot:SetPoint("BOTTOMLEFT", inset + 6, inset)
  bot:SetPoint("BOTTOMRIGHT", -(inset + 6), inset)
  local left = line(GOLD[1], GOLD[2], GOLD[3], goldA * 0.75)
  left:SetWidth(1)
  left:SetPoint("TOPLEFT", inset, -(inset + 6))
  left:SetPoint("BOTTOMLEFT", inset, inset + 6)
  local right = line(GOLD[1], GOLD[2], GOLD[3], goldA * 0.75)
  right:SetWidth(1)
  right:SetPoint("TOPRIGHT", -inset, -(inset + 6))
  right:SetPoint("BOTTOMRIGHT", -inset, inset + 6)

  -- Small corner rivets / bracket dots.
  local rivetSize = 3
  local rivets = {
    { "TOPLEFT", inset + 2, -inset - 2 },
    { "TOPRIGHT", -(inset + 2), -inset - 2 },
    { "BOTTOMLEFT", inset + 2, inset + 2 },
    { "BOTTOMRIGHT", -(inset + 2), inset + 2 },
  }
  for _, r in ipairs(rivets) do
    local d = createTex(parent, "OVERLAY", 2)
    self:SetSolidColor(d, 0.92, 0.78, 0.42, 0.7)
    d:SetSize(rivetSize, rivetSize)
    d:SetPoint(r[1], parent, r[1], r[2], r[3])
  end
end

-- Larger primary CTA (Request) - gold/bronze guild-styled commit button.
function U:CreatePrimaryButton(parent, text, width, height)
  local b = CreateFrame("Button", nil, parent, "BackdropTemplate")
  b:SetSize(width or 240, height or 44)
  self:ApplyPanelBackdrop(b)
  b:SetBackdropColor(0.36, 0.24, 0.08, 1)
  b:SetBackdropBorderColor(0.96, 0.78, 0.30, 1)

  -- Inner gold border trim so tall Request buttons still read as a primary CTA.
  local inset = 5
  local top = createTex(b, "OVERLAY", 1)
  self:SetSolidColor(top, 0.92, 0.78, 0.36, 0.70)
  top:SetHeight(1)
  top:SetPoint("TOPLEFT", inset + 4, -inset)
  top:SetPoint("TOPRIGHT", -(inset + 4), -inset)
  local bot = createTex(b, "OVERLAY", 1)
  self:SetSolidColor(bot, 0.92, 0.78, 0.36, 0.55)
  bot:SetHeight(1)
  bot:SetPoint("BOTTOMLEFT", inset + 4, inset)
  bot:SetPoint("BOTTOMRIGHT", -(inset + 4), inset)
  local left = createTex(b, "OVERLAY", 1)
  self:SetSolidColor(left, 0.92, 0.78, 0.36, 0.60)
  left:SetWidth(1)
  left:SetPoint("TOPLEFT", inset, -(inset + 4))
  left:SetPoint("BOTTOMLEFT", inset, inset + 4)
  local right = createTex(b, "OVERLAY", 1)
  self:SetSolidColor(right, 0.92, 0.78, 0.36, 0.60)
  right:SetWidth(1)
  right:SetPoint("TOPRIGHT", -inset, -(inset + 4))
  right:SetPoint("BOTTOMRIGHT", -inset, inset + 4)

  local label = b:CreateFontString(nil, "OVERLAY", "GameFontNormalHuge")
  label:SetPoint("CENTER", 0, 1)
  label:SetText(text)
  -- Bold, larger cream/gold title for the tall Request CTA (~18-20pt).
  local fontPath, fontSize, fontFlags = label:GetFont()
  if fontPath and fontSize then
    local target = math.max(fontSize, 18)
    label:SetFont(fontPath, target, fontFlags)
  end
  label:SetTextColor(0.96, 0.88, 0.62)
  b:SetFontString(label)
  b.beLabel = label
  b:SetScript("OnEnter", function(self)
    self:SetBackdropBorderColor(1, 0.90, 0.45, 1)
    self:SetBackdropColor(0.48, 0.32, 0.10, 1)
  end)
  b:SetScript("OnLeave", function(self)
    self:SetBackdropBorderColor(0.96, 0.78, 0.30, 1)
    self:SetBackdropColor(0.36, 0.24, 0.08, 1)
  end)
  b:SetScript("OnMouseDown", function(self)
    if self.beLabel then self.beLabel:SetPoint("CENTER", 1, -1) end
  end)
  b:SetScript("OnMouseUp", function(self)
    if self.beLabel then self.beLabel:SetPoint("CENTER", 0, 1) end
  end)
  return b
end

-- Multi-line notes EditBox inside a framed inset. Always SetAutoFocus(false).
-- Escape / Enter clear focus; Shift+Enter inserts a newline.
function U:CreateNotesBox(parent, width, height, placeholder)
  local holder = self:CreateSoftInset(parent, width, height or 72)
  holder:SetBackdropColor(0.10, 0.07, 0.03, 0.95)
  holder:SetBackdropBorderColor(0.55, 0.42, 0.20, 0.75)

  local box = CreateFrame("EditBox", nil, holder)
  box:SetMultiLine(true)
  box:SetAutoFocus(false)
  box:SetMaxLetters(180)
  box:SetFontObject(GameFontHighlight)
  box:SetTextInsets(4, 4, 2, 2)
  box:SetPoint("TOPLEFT", 8, -6)
  box:SetPoint("BOTTOMRIGHT", -8, 6)
  box:SetScript("OnEscapePressed", function(self) self:ClearFocus() end)
  box:SetScript("OnEnterPressed", function(self)
    if IsShiftKeyDown and IsShiftKeyDown() then
      self:Insert("\n")
    else
      self:ClearFocus()
    end
  end)

  local hint = holder:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  hint:SetPoint("TOPLEFT", 12, -10)
  hint:SetPoint("TOPRIGHT", -12, -10)
  hint:SetJustifyH("LEFT")
  hint:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
  hint:SetText(placeholder or "Add notes...")

  local function syncHint()
    local has = (box:GetText() or "") ~= ""
    if has or box:HasFocus() then
      hint:Hide()
    else
      hint:Show()
    end
  end
  box:SetScript("OnEditFocusGained", syncHint)
  box:SetScript("OnEditFocusLost", syncHint)
  box:SetScript("OnTextChanged", function(self)
    syncHint()
    if holder.beOnTextChanged then holder.beOnTextChanged(self) end
  end)
  syncHint()

  holder.edit = box
  holder.hint = hint
  return holder, box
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
  self:SetSolidColor(t, color[1], color[2], color[3], 1)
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
    -- Prefer a real button-fill shift when set (Screen #1 mode cards).
    if self.beBtnBgHover then
      local h = self.beBtnBgHover
      self:SetBackdropColor(h[1], h[2], h[3], h[4] or 1)
    elseif self.beWarm then
      self.beWarm:SetAlpha(0.14)
    end
    if self.beHint then
      self.beHint:SetTextColor(borderBright[1], borderBright[2], borderBright[3])
    end
  end)
  frame:SetScript("OnLeave", function(self)
    local c = self.beBorder or GOLD
    self:SetBackdropBorderColor(c[1], c[2], c[3], c[4] or 1)
    if self.beBtnBg then
      local b = self.beBtnBg
      self:SetBackdropColor(b[1], b[2], b[3], b[4] or 1)
    elseif self.beWarm then
      self.beWarm:SetAlpha(0)
    end
    if self.beHint then
      local hc = self.beHintColor or GOLD
      self.beHint:SetTextColor(hc[1], hc[2], hc[3])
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

function U:CreateGoldButton(parent, text, width, height)
  local b = CreateFrame("Button", nil, parent, "BackdropTemplate")
  b:SetSize(width or 110, height or 26)
  self:ApplyPanelBackdrop(b)
  b:SetBackdropColor(BG2[1], BG2[2], BG2[3], 1)
  local label = b:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  label:SetPoint("CENTER")
  label:SetText(text)
  label:SetTextColor(INK[1], INK[2], INK[3])
  -- Compact corner buttons read better slightly smaller.
  if height and height <= 22 then
    local fontPath, fontSize, fontFlags = label:GetFont()
    if fontPath and fontSize then
      label:SetFont(fontPath, math.max(10, fontSize - 1), fontFlags)
    end
  end
  b:SetFontString(label)
  b.beLabel = label
  b:SetScript("OnEnter", function(self)
    self:SetBackdropBorderColor(1, 0.85, 0.35, 1)
    self:SetBackdropColor(0.20, 0.14, 0.07, 1)
  end)
  b:SetScript("OnLeave", function(self)
    self:SetBackdropBorderColor(GOLD[1], GOLD[2], GOLD[3], 1)
    self:SetBackdropColor(BG2[1], BG2[2], BG2[3], 1)
  end)
  return b
end

-- Circular crest medallion for the minimap button. Never draw WHITE8X8 (or any
-- solid color fill) here: that reads in-game as an opaque gold square over the art.
function U:StyleMinimapButton(button)
  if not button then return end
  button:SetSize(32, 32)
  if button.icon then
    button.icon:SetTexture(TEX .. "crest_medallion.tga")
    button.icon:SetSize(21, 21)
    button.icon:ClearAllPoints()
    button.icon:SetPoint("CENTER", 0, 0)
    button.icon:SetTexCoord(0, 1, 0, 1)
    button.icon:SetVertexColor(1, 1, 1, 1)
  end
end

-- Two stacked labels for the tall dungeon Request CTA.
-- Top: "Launch Group". Bottom: "REQUEST" (ALL CAPS, bold/outline, +5px).
function U:SetPrimaryButtonTwoLine(button, topText, bottomText)
  if not button then return end
  if button.beLabel then
    button.beLabel:SetText("")
    button.beLabel:Hide()
  end
  local fontPath, fontSize, fontFlags = "Fonts\\FRIZQT__.TTF", 18, nil
  if button.beLabel and button.beLabel.GetFont then
    local p, s, f = button.beLabel:GetFont()
    if p then fontPath = p end
    if s then fontSize = s end
    fontFlags = f
  end
  local topSize = math.max(fontSize or 18, 16)
  local botSize = topSize + 5

  local top = button.beLineTop
  if not top then
    top = button:CreateFontString(nil, "OVERLAY", "GameFontNormalHuge")
    button.beLineTop = top
  end
  top:ClearAllPoints()
  top:SetPoint("CENTER", 0, 10)
  top:SetFont(fontPath, topSize, fontFlags)
  top:SetText(topText or "")
  top:SetTextColor(0.96, 0.88, 0.62)
  top:Show()

  local bot = button.beLineBot
  if not bot then
    bot = button:CreateFontString(nil, "OVERLAY", "GameFontNormalHuge")
    button.beLineBot = bot
  end
  bot:ClearAllPoints()
  bot:SetPoint("TOP", top, "BOTTOM", 0, -2)
  -- Outline reads as bold on FRIZQT in Forever 1.60.1.
  bot:SetFont(fontPath, botSize, "OUTLINE")
  bot:SetText(bottomText or "")
  bot:SetTextColor(1, 0.92, 0.55)
  bot:Show()

  button:SetScript("OnMouseDown", function(self)
    if self.beLineTop then self.beLineTop:SetPoint("CENTER", 1, 9) end
    if self.beLineBot and self.beLineTop then
      self.beLineBot:SetPoint("TOP", self.beLineTop, "BOTTOM", 1, -3)
    end
  end)
  button:SetScript("OnMouseUp", function(self)
    if self.beLineTop then self.beLineTop:SetPoint("CENTER", 0, 10) end
    if self.beLineBot and self.beLineTop then
      self.beLineBot:SetPoint("TOP", self.beLineTop, "BOTTOM", 0, -2)
    end
  end)
end