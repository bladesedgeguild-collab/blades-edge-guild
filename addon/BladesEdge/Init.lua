BE = BE or {}
local eventFrame = CreateFrame("Frame")
local events = {}

local function onEvent(self, event, ...)
  if events[event] then
    for _, fn in ipairs(events[event]) do
      fn(event, ...)
    end
  end
end

eventFrame:SetScript("OnEvent", onEvent)

function BE.On(event, fn)
  if not events[event] then
    events[event] = {}
    eventFrame:RegisterEvent(event)
  end
  table.insert(events[event], fn)
end

local minimapButton

local function ensureMinimapButton()
  if minimapButton or not Minimap then return end
  local btn = CreateFrame("Button", "BEMinimapButton", Minimap)
  btn:SetSize(32, 32)
  btn:SetFrameStrata("MEDIUM")
  btn:SetFrameLevel(8)
  btn:SetHighlightTexture("Interface\\Minimap\\UI-Minimap-ZoomButton-Highlight")

  -- Circular medallion (transparent corners). crest_32.tga is an opaque square.
  local icon = btn:CreateTexture(nil, "BACKGROUND")
  icon:SetTexture("Interface\\AddOns\\BladesEdge\\Textures\\crest_medallion.tga")
  icon:SetSize(21, 21)
  icon:SetPoint("CENTER")
  btn.icon = icon

  local border = btn:CreateTexture(nil, "OVERLAY")
  border:SetTexture("Interface\\Minimap\\MiniMap-TrackingBorder")
  border:SetSize(54, 54)
  border:SetPoint("TOPLEFT")

  BE.UI:StyleMinimapButton(btn)

  -- 5 o'clock: 0 deg = 3 o'clock, positive CCW, so -60 deg.
  -- cos(-60) = +0.5 (right), sin(-60) = -0.866 (down).
  local DEFAULT_ANGLE = -60
  local FLOAT_OUTSIDE = 10
  local angle = DEFAULT_ANGLE
  if BladesEdgeDB and type(BladesEdgeDB.minimapAngle) == "number" then
    angle = BladesEdgeDB.minimapAngle
  end

  local function orbitRadius()
    local mmR = ((Minimap.GetWidth and Minimap:GetWidth()) or 140) / 2
    local btnR = ((btn.GetWidth and btn:GetWidth()) or 32) / 2
    -- Inner edge of the button sits FLOAT_OUTSIDE px beyond the minimap rim.
    return mmR + FLOAT_OUTSIDE + btnR
  end

  local function updatePosition()
    local rad = math.rad(angle)
    local dist = orbitRadius()
    btn:ClearAllPoints()
    btn:SetPoint("CENTER", Minimap, "CENTER", math.cos(rad) * dist, math.sin(rad) * dist)
  end
  updatePosition()

  btn:RegisterForClicks("LeftButtonUp", "RightButtonUp")
  btn:RegisterForDrag("LeftButton")
  btn:SetScript("OnDragStart", function(self)
    self:SetScript("OnUpdate", function()
      local mx, my = Minimap:GetCenter()
      local cx, cy = GetCursorPosition()
      local scale = Minimap:GetEffectiveScale()
      cx, cy = cx / scale, cy / scale
      angle = math.deg(math.atan2(cy - my, cx - mx))
      updatePosition()
    end)
  end)
  btn:SetScript("OnDragStop", function(self)
    self:SetScript("OnUpdate", nil)
    if BladesEdgeDB then
      BladesEdgeDB.minimapAngle = angle
      BladesEdgeDB.minimapPosVersion = 2
    end
  end)
  btn:SetScript("OnClick", function(_, button)
    if not BE:IsActive() then
      BE:Print("Blades Edge LFG Tool is for guild members only.")
      return
    end
    if button == "RightButton" and IsShiftKeyDown() and BE:IsOfficer() then
      BE.Officer:TogglePanel()
    elseif button == "RightButton" then
      BE.Options:Open()
    else
      BE.Hub:Toggle()
    end
  end)
  btn:SetScript("OnEnter", function(self)
    GameTooltip:SetOwner(self, "ANCHOR_LEFT")
    GameTooltip:SetText("Blades Edge LFG Tool", 1, 0.82, 0)
    GameTooltip:AddLine("Left-click: open hub", 0.9, 0.85, 0.7, true)
    GameTooltip:AddLine("Right-click: options", 0.9, 0.85, 0.7, true)
    if BE:IsOfficer() then
      GameTooltip:AddLine("Shift+Right-click: officer tools", 0.9, 0.85, 0.7, true)
    end
    GameTooltip:Show()
  end)
  btn:SetScript("OnLeave", function() GameTooltip:Hide() end)

  minimapButton = btn
end

BE.On("ADDON_LOADED", function(_, name)
  if name ~= "BladesEdge" then return end
  BE:InitDB()
  BE:RegisterComms()
  C_Timer.After(0, function()
    BE.Options:EnsurePanel()
    ensureMinimapButton()
  end)
end)

BE.On("PLAYER_LOGIN", function()
  BE.Guild:OnLogin()
  if BE.Mailer and BE.Mailer.HookEvents then
    BE.Mailer:HookEvents()
  end
  ensureMinimapButton()
end)

BE.On("PLAYER_ENTERING_WORLD", function()
  if BE:IsActive() then
    BE.Characters:RefreshCurrent()
  end
end)

BE.On("PLAYER_GUILD_UPDATE", function()
  BE.Guild:Update()
  if BE.Mailer and BE.Mailer.HookEvents then
    BE.Mailer:HookEvents()
  end
end)

BE.On("GUILD_ROSTER_UPDATE", function()
  BE.Guild:RefreshRoster()
  -- Re-evaluate Officer button visibility when ranks refresh.
  if BE.Hub and BE.Hub.RefreshHomeFooter then
    BE.Hub:RefreshHomeFooter()
  end
end)

BE.On("PLAYER_LEVEL_UP", function()
  if BE:IsActive() then
    BE.Characters:RefreshCurrent()
  end
end)

BE.On("SKILL_LINES_CHANGED", function()
  if BE:IsActive() then
    BE.Characters:RefreshCurrent()
  end
end)

BE.On("TRADE_SKILL_UPDATE", function()
  if BE:IsActive() then
    BE.Characters:RefreshCurrent()
  end
end)

BE.On("CHAT_MSG_ADDON", function(_, prefix, message, channel, sender)
  BE:OnAddonMessage(prefix, message, channel, Ambiguate(sender, "none"))
end)

BE.On("PLAYER_REGEN_ENABLED", function()
  BE.Popup:OnUpdateTick()
end)

BE.On("ZONE_CHANGED_NEW_AREA", function()
  BE.Popup:OnUpdateTick()
end)

C_Timer.NewTicker(5, function()
  BE.Popup:OnUpdateTick()
end)
