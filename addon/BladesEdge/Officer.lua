BE = BE or {}
BE.Officer = {}
local M = BE.Officer

local panel

function M:TogglePanel()
  if not BE:IsOfficer() then
    print("|cffc9961aBlades Edge|r — officer tools require guild officer rank.")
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
  panel = CreateFrame("Frame", "BEOfficerPanel", UIParent, "BasicFrameTemplateWithInset")
  panel:SetSize(520, 420)
  panel:SetPoint("CENTER")
  panel.title = panel:CreateFontString(nil, "OVERLAY")
  panel.title:SetFontObject("GameFontHighlight")
  panel.title:SetPoint("TOP", 0, -5)
  panel.title:SetText("Blades Edge — Officer View (addon data)")

  local scroll = CreateFrame("ScrollFrame", nil, panel, "UIPanelScrollFrameTemplate")
  scroll:SetPoint("TOPLEFT", 12, -30)
  scroll:SetPoint("BOTTOMRIGHT", -30, 12)
  local child = CreateFrame("Frame", nil, scroll)
  child:SetSize(460, 800)
  scroll:SetScrollChild(child)

  panel.text = child:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  panel.text:SetPoint("TOPLEFT", 0, 0)
  panel.text:SetWidth(460)
  panel.text:SetJustifyH("LEFT")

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
    table.insert(byAccount[key], name)
  end
  for acct, names in pairs(byAccount) do
    table.sort(names)
    lines[#lines + 1] = ("  %s → %s"):format(acct, table.concat(names, ", "))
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