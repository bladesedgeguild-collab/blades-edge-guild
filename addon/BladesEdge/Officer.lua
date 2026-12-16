BE = BE or {}
BE.Officer = {}
local M = BE.Officer

local panel

function M:TogglePanel()
  if not BE:IsOfficer() then
    BE:Print("Officer tools require a guild officer rank.")
    return
  end
  if panel and panel:IsShown() then
    panel:Hide()
    return
  end
  self:BuildPanel()
  panel:Show()
end

function M:BuildPanel()
  if panel then return end
  panel = BE.UI:CreateGuildFrame("BEOfficerPanel", 540, 520)
  BE.UI:CreateFrameHeading(panel, "Officer view (addon data)")

  local scroll = CreateFrame("ScrollFrame", nil, panel, "UIPanelScrollFrameTemplate")
  scroll:SetPoint("TOPLEFT", 14, panel.beContentTop - 6)
  scroll:SetPoint("BOTTOMRIGHT", -32, 14)
  local child = CreateFrame("Frame", nil, scroll)
  child:SetSize(480, 900)
  scroll:SetScrollChild(child)

  panel.text = child:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  panel.text:SetPoint("TOPLEFT", 0, 0)
  panel.text:SetWidth(480)
  panel.text:SetJustifyH("LEFT")
  panel.text:SetTextColor(unpack(BE_COLOR_INK))

  panel:SetScript("OnShow", function()
    panel.text:SetText(M:BuildText())
  end)
end

function M:BuildText()
  local lines = {}
  lines[#lines + 1] = "|cFFC9961AAlt groups heard via relay (unverified):|r"
  local byAccount = {}
  for name, info in pairs(BladesEdgeDB.relay.claims or {}) do
    local key = info.accountKey or "?"
    byAccount[key] = byAccount[key] or {}
    table.insert(byAccount[key], { name = name, info = info })
  end
  for acct, rows in pairs(byAccount) do
    table.sort(rows, function(a, b) return a.name < b.name end)
    local names = {}
    for _, row in ipairs(rows) do
      local prof = BE.Professions:FormatList(row.info.professions)
      names[#names + 1] = ("%s (%s)"):format(row.name, prof)
    end
    lines[#lines + 1] = ("  %s → %s"):format(acct, table.concat(names, ", "))
  end
  lines[#lines + 1] = ""
  lines[#lines + 1] = "|cFFC9961AYour characters on this PC:|r"
  for _, c in ipairs(BE.Characters:ListForMatching()) do
    lines[#lines + 1] = ("  %s%s lvl %d — %s"):format(
      c.name,
      c.isMain and " (main)" or "",
      c.level or 0,
      BE.Professions:FormatList(c.professions)
    )
  end
  lines[#lines + 1] = ""
  lines[#lines + 1] = "|cFFC9961ALast seen with addon:|r"
  for name, when in pairs(BladesEdgeDB.relay.lastSeen or {}) do
    lines[#lines + 1] = ("  %s — %s"):format(name, when)
  end
  lines[#lines + 1] = ""
  lines[#lines + 1] = "Unclaimed site characters are shown on bladesedgeguild.com/officers."
  return table.concat(lines, "\n")
end