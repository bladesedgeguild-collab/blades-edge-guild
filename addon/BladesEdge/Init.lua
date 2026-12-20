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
  C_Timer.After(0, function()
    BE.Options:EnsurePanel()
  end)
end)

BE.On("PLAYER_LOGIN", function()
  BE.Guild:OnLogin()
  if BE.Mailer and BE.Mailer.HookEvents then
    BE.Mailer:HookEvents()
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