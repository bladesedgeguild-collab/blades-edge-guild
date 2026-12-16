BE = BE or {}
BE.Minimap = {}
local M = BE.Minimap

local button

function M:Init()
  if button then return end
  button = CreateFrame("Button", "BEBMinimapButton", Minimap)
  BE.UI:StyleMinimapButton(button)
  button:SetFrameStrata("MEDIUM")
  button:SetHighlightTexture("Interface\\Minimap\\UI-Minimap-ZoomButton-Highlight")

  local icon = button:CreateTexture(nil, "ARTWORK")
  icon:SetTexture("Interface\\AddOns\\BladesEdge\\Textures\\crest_32.tga")
  icon:SetSize(22, 22)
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
    GameTooltip:SetText("|cFFC9961ABlades Edge|r")
    GameTooltip:AddLine("Click: settings", 1, 1, 1)
    GameTooltip:AddLine("Shift+click: officer view", 0.8, 0.8, 0.8)
    GameTooltip:Show()
  end)
  button:SetScript("OnLeave", function() GameTooltip:Hide() end)

  button:SetPoint("TOPLEFT", Minimap, "TOPLEFT", 8, -8)
  self:ApplyVisibility()
end

function M:ApplyVisibility()
  if not button then return end
  if BladesEdgeDB.settings and BladesEdgeDB.settings.minimapButton == false then
    button:Hide()
  else
    button:Show()
  end
end