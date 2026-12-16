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

BE.On("ADDON_LOADED", function(_, name)
  if name ~= "BladesEdge" then return end
  BE:InitDB()
  BE:RegisterComms()
  BE.Minimap:Init()
end)

BE.On("PLAYER_LOGIN", function()
  BE.Characters:RefreshCurrent()
  C_Timer.After(2, function()
    BE.Settings:ShowFirstRun()
    BE.Roster:MaybeSnapshot()
    BE.Relay:OnLoginDelayed()
  end)
end)

BE.On("PLAYER_LEVEL_UP", function()
  BE.Characters:RefreshCurrent()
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

-- Popup queue drain (low frequency; not an OnUpdate loop).
C_Timer.NewTicker(5, function()
  BE.Popup:OnUpdateTick()
end)