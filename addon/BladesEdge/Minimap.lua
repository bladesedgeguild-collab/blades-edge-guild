BE = BE or {}
BE.Minimap = {}
local M = BE.Minimap

local button

function M:Init()
  if button then return end
  button = CreateFrame("Button", "BEBMinimapButton", Minimap)
  button:SetSize(32, 32)
  button:SetFrameStrata("MEDIUM")
  button:SetHighlightTexture("Interface\\Minimap\\UI-Minimap-ZoomButton-Highlight")

  local icon = button:CreateTexture(nil, "BACKGROUND")
  icon:SetTexture("Interface\\AddOns\\BladesEdge\\Textures\\crest.tga")
  icon:SetSize(20, 20)
  icon:SetPoint("CENTER")

  button:SetScript("OnClick", function()
    if IsShiftKeyDown() then
      BE.Officer:TogglePanel()
    else
      BE.Settings:TogglePanel()
    end
  end)
  button:SetScript("OnEnter", function(self)
    GameTooltip:SetOwner(self, "ANCHOR_LEFT")
    GameTooltip:SetText("Blades Edge")
    GameTooltip:AddLine("Click: settings", 1, 1, 1)
    GameTooltip:AddLine("Shift+click: officer view", 0.8, 0.8, 0.8)
    GameTooltip:Show()
  end)
  button:SetScript("OnLeave", function() GameTooltip:Hide() end)

  if LibDBIcon then
    -- LibDBIcon optional; minimap frame alone is enough for test build.
  end
  button:SetPoint("TOPLEFT", Minimap, "TOPLEFT", 8, -8)
end