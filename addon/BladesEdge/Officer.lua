BE = BE or {}
BE.Officer = {}
local M = BE.Officer

local panel
local CONTENT_W = 468
local PAD = 8

local function addSection(scrollChild, cursorY, title, lines)
  local head = scrollChild:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  head:SetWidth(CONTENT_W)
  head:SetJustifyH("LEFT")
  head:SetPoint("TOPLEFT", 0, cursorY)
  head:SetTextColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3])
  head:SetText(title)
  cursorY = cursorY - math.max(18, head:GetStringHeight()) - 6

  for _, line in ipairs(lines) do
    local t = scrollChild:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    t:SetWidth(CONTENT_W - 12)
    t:SetJustifyH("LEFT")
    t:SetPoint("TOPLEFT", 12, cursorY)
    t:SetTextColor(unpack(BE_COLOR_INK))
    t:SetText(line)
    cursorY = cursorY - math.max(14, t:GetStringHeight()) - 4
  end
  return cursorY - PAD
end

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

  local mailBtn = BE.UI:CreateGoldButton(panel, "Guild Mailer", 130)
  mailBtn:SetPoint("TOPRIGHT", -36, panel.beContentTop - 4)
  mailBtn:SetScript("OnClick", function()
    BE.Mailer:Toggle()
  end)

  local scroll = CreateFrame("ScrollFrame", nil, panel, "UIPanelScrollFrameTemplate")
  scroll:SetPoint("TOPLEFT", 14, panel.beContentTop - 34)
  scroll:SetPoint("BOTTOMRIGHT", -32, 14)
  local child = CreateFrame("Frame", nil, scroll)
  child:SetWidth(CONTENT_W)
  scroll:SetScrollChild(child)

  panel.scroll = scroll
  panel.child = child

  panel:SetScript("OnShow", function()
    M:RefreshContent()
  end)
end

function M:RefreshContent()
  if not panel or not panel.child then return end
  local child = panel.child
  if child.body then child.body:Hide() end
  local body = CreateFrame("Frame", nil, child)
  body:SetWidth(CONTENT_W)
  body:SetPoint("TOPLEFT", 0, 0)
  child.body = body

  local cursorY = 0
  local relayLines = {}
  local byAccount = {}
  for name, info in pairs(BladesEdgeDB.relay.claims or {}) do
    local key = info.accountKey or "?"
    byAccount[key] = byAccount[key] or {}
    table.insert(byAccount[key], { name = name, info = info })
  end
  if not next(byAccount) then
    relayLines[#relayLines + 1] = "No alt groups heard via relay yet."
  else
    for acct, rows in pairs(byAccount) do
      table.sort(rows, function(a, b) return a.name < b.name end)
      local names = {}
      for _, row in ipairs(rows) do
        local prof = BE.Professions:FormatList(row.info.professions)
        names[#names + 1] = ("%s (%s)"):format(row.name, prof)
      end
      relayLines[#relayLines + 1] = ("%s -> %s"):format(acct, table.concat(names, ", "))
    end
  end
  cursorY = addSection(body, cursorY, "Alt groups heard via relay (unverified)", relayLines)

  local charLines = {}
  for _, c in ipairs(BE.Characters:ListForMatching()) do
    charLines[#charLines + 1] = ("  %s%s lvl %d — %s"):format(
      c.name,
      c.isMain and " (main)" or "",
      c.level or 0,
      BE.Professions:FormatList(c.professions)
    )
  end
  if #charLines == 0 then charLines[1] = "No characters tracked on this PC yet." end
  cursorY = addSection(body, cursorY, "Your characters on this PC", charLines)

  local seenLines = {}
  for name, when in pairs(BladesEdgeDB.relay.lastSeen or {}) do
    seenLines[#seenLines + 1] = ("  %s — %s"):format(name, when)
  end
  table.sort(seenLines)
  if #seenLines == 0 then seenLines[1] = "Nobody yet." end
  cursorY = addSection(body, cursorY, "Last seen with addon", seenLines)

  cursorY = addSection(body, cursorY, "Website", {
    "Unclaimed site characters are shown on bladesedgeguild.com/officers.",
  })

  body:SetHeight(math.max(200, -cursorY + 16))
  child:SetHeight(body:GetHeight())
end
