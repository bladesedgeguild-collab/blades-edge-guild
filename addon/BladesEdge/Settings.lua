BE = BE or {}
BE.Settings = {}
local M = BE.Settings

local firstRunFrame
local membersOnlyFrame

local OPT_IN_TEXT =
  "Are you okay with the Blades Edge addon sharing your character names, levels, classes, and professions with Blades Edge guild officers?"

function M:ShowMembersOnly()
  if not BE.Guild.guildReady or BE.Guild.inBladesEdge then return end
  local rec = BE:GetCharRecord()
  if rec.nonMemberNotified then return end
  rec.nonMemberNotified = true

  if not membersOnlyFrame then
    membersOnlyFrame = BE.UI:CreateGuildFrame("BEMembersOnly", 420, 360)
    local body = BE.UI:CreateBodyText(membersOnlyFrame, 380)
    body:SetPoint("TOPLEFT", 20, membersOnlyFrame.beContentTop - 8)
    body:SetText(
      "This addon is for members of the Blades Edge guild only. It will not send or store guild data while you are not in Blades Edge."
    )
    local ok = BE.UI:CreateGoldButton(membersOnlyFrame, "OK", 100)
    ok:SetPoint("BOTTOM", 0, 18)
    ok:SetScript("OnClick", function() membersOnlyFrame:Hide() end)
  end
  membersOnlyFrame:Show()
end

function M:ShowFirstRun()
  if not BE.Guild.inBladesEdge then
    self:ShowMembersOnly()
    return
  end
  if BladesEdgeDB.firstRunComplete then return end

  if not firstRunFrame then
    firstRunFrame = BE.UI:CreateGuildFrame("BEFirstRun", 440, 480)
    BE.UI:CreateFrameHeading(firstRunFrame, "Welcome")
    local body = BE.UI:CreateBodyText(firstRunFrame, 400)
    body:SetPoint("TOPLEFT", 20, firstRunFrame.beContentTop - 24)
    body:SetText(OPT_IN_TEXT)

    local yes = BE.UI:CreateGoldButton(firstRunFrame, "Yes", 110)
    yes:SetPoint("BOTTOMRIGHT", firstRunFrame, "BOTTOM", -8, 20)
    yes:SetScript("OnClick", function()
      BladesEdgeDB.settings.shareEnabled = true
      BladesEdgeDB.firstRunComplete = true
      firstRunFrame:Hide()
      BE.Characters:RefreshCurrent()
      BE.Relay:BroadcastClaims()
      BE:Print("Sharing enabled. Change anytime under Options → AddOns → Blades Edge.")
    end)

    local no = BE.UI:CreateGoldButton(firstRunFrame, "No", 110)
    no:SetPoint("BOTTOMLEFT", firstRunFrame, "BOTTOM", 8, 20)
    no:SetScript("OnClick", function()
      BladesEdgeDB.settings.shareEnabled = false
      BladesEdgeDB.firstRunComplete = true
      firstRunFrame:Hide()
      BE:Print("Sharing left off. You can enable it under Options → AddOns → Blades Edge.")
    end)

    local opts = BE.UI:CreateGoldButton(firstRunFrame, "Settings", 110)
    opts:SetPoint("BOTTOM", 0, 20)
    opts:SetScript("OnClick", function()
      BladesEdgeDB.firstRunComplete = true
      firstRunFrame:Hide()
      BE.Options:Open()
    end)
  end
  firstRunFrame:Show()
end

function M:PrintHelp()
  BE:Print("Commands:")
  BE:Print("  /be — Blades Edge Guildie Group Finder (hub)")
  BE:Print("  /be options — Options → AddOns → Blades Edge")
  BE:Print("  /be help — command list")
  BE:Print("  /be lfg — Guildie Dungeon Group Finder")
  BE:Print("  /be quest — Guildie Quest Group Finder")
  BE:Print("  /be chars — list your tracked characters")
  BE:Print("  /be prof — print professions on this character")
  if BE:IsOfficer() then
    BE:Print("  /be officer — officer panel")
    BE:Print("  /be mail — guild mailer")
  end
end

SLASH_BLADESEDGE1 = "/be"
SLASH_BLADESEDGE2 = "/bladesedge"
SlashCmdList["BLADESEDGE"] = function(msg)
  msg = (msg or ""):gsub("^%s+", ""):gsub("%s+$", ""):lower()
  if msg == "" or msg == "hub" then
    BE.Hub:Open("home")
  elseif msg == "settings" or msg == "config" or msg == "options" then
    BE.Options:Open()
  elseif msg == "help" or msg == "?" then
    M:PrintHelp()
  elseif msg == "officer" then
    BE.Officer:TogglePanel()
  elseif msg == "mail" or msg == "mailer" then
    BE.Mailer:Toggle()
  elseif msg == "lfg" or msg == "dungeon" or msg == "dungeons" then
    BE.Hub:Open("dungeon")
  elseif msg == "quest" or msg == "quests" then
    BE.Hub:Open("quest")
  elseif msg == "prof" or msg == "profs" or msg == "professions" then
    BE.Professions:PrintForPlayer()
  elseif msg == "chars" then
    local list = BE.Characters:ListForMatching()
    if #list == 0 then
      BE:Print("No characters tracked yet — log in on each alt while in Blades Edge.")
      return
    end
    BE:Print("Characters on this PC:")
    for _, c in ipairs(list) do
      BE:Print(("  %s%s — lvl %d %s (%s)"):format(
        c.name,
        c.isMain and " [main]" or "",
        c.level or 0,
        c.class or "?",
        BE.Professions:FormatList(c.professions)
      ))
    end
  else
    BE:Print('Unknown command. Try |cFFC9961A/be help|r.')
  end
end