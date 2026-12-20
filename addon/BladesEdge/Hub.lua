BE = BE or {}
BE.Hub = {}
local M = BE.Hub

local FRAME_W = 740
local FRAME_H = 620
local INNER_W = 692
local PAD = 10
local HOME_CARD_W = 336
local HOME_CARD_H = 270
local HOME_GAP = 20
local DUNGEON_CARD_W = 330
local DUNGEON_CARD_H = 132
local DUNGEON_COL_GAP = 12

local COLOR_CARD_BLUE = { 0.247, 0.78, 0.92 }
local COLOR_CARD_AMBER = { 1, 0.486, 0.039 }
local COLOR_BEST = BE_COLOR_READY
local COLOR_MUTED_BORDER = { 0.35, 0.32, 0.26 }
local COLOR_GOLD_BRIGHT = { 0.96, 0.78, 0.30 }

local frame
local mainScroll
local content
local bottomBar
local postsArea

local view -- home | dungeon_pick | dungeon_post | quest
local dungeonState = {
  filter = "all",
  dungeonId = nil,
  role = "dps",
  timing = BE_TIMING_NOW,
  note = "",
}
local questState = { mode = "casual", zone = "", questName = "", timing = BE_TIMING_NOW, note = "" }

local function playerLevel()
  return UnitLevel("player") or 1
end

local function playerClassFile()
  local _, classFile = UnitClass("player")
  return classFile or "?"
end

local function playerClassLabel()
  local _, classFile = UnitClass("player")
  return BE.LFG:ClassLabel(classFile)
end

local function setView(v)
  view = v
  M:Rebuild()
end

local function configureEditBox(box, onEnterPressed)
  box:SetAutoFocus(false)
  box:ClearFocus()
  box:SetScript("OnEscapePressed", function(self) self:ClearFocus() end)
  if onEnterPressed then
    box:SetScript("OnEnterPressed", onEnterPressed)
  else
    box:SetScript("OnEnterPressed", function(self) self:ClearFocus() end)
  end
end

local function clearEditFocusWithin(root)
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

local function addMuted(parent, text, cursorY, width)
  width = width or INNER_W
  local t = parent:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  t:SetWidth(width)
  t:SetJustifyH("LEFT")
  t:SetPoint("TOPLEFT", 0, cursorY)
  t:SetTextColor(0.55, 0.48, 0.35)
  t:SetText(text)
  return cursorY - math.max(12, t:GetStringHeight()) - 6
end

local function addSectionTitle(parent, text, cursorY)
  local t = parent:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  t:SetWidth(INNER_W)
  t:SetJustifyH("LEFT")
  t:SetPoint("TOPLEFT", 0, cursorY)
  t:SetTextColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3])
  t:SetText(text)
  return cursorY - math.max(18, t:GetStringHeight()) - 8
end

local function accentButton(parent, text, width, accent, onClick)
  local b = BE.UI:CreateGoldButton(parent, text, width)
  b:SetScript("OnClick", onClick)
  b:SetScript("OnEnter", function(self)
    self:SetBackdropBorderColor(accent[1], accent[2], accent[3], 1)
  end)
  return b
end

local function defaultRoleForClass()
  local cf = playerClassFile()
  if BE_LevelFit.classCanPlayRole(cf, dungeonState.role) then
    return dungeonState.role
  end
  for _, r in ipairs(BE_LevelFit.classRoles(cf)) do
    return r
  end
  return "dps"
end

local function passDungeonFilter(d, section, level)
  local f = dungeonState.filter
  if f == "best" and section ~= "best" then return false end
  if f == "grayed" and section ~= "grayed" then return false end
  if f == "ek" and d.continent ~= "Eastern Kingdoms" then return false end
  if f == "kalimdor" and d.continent ~= "Kalimdor" then return false end
  if section == "locked" or section == "underleveled" then
    if f == "best" or f == "grayed" then return false end
  end
  return true
end

local function continentAccent(d)
  if d.continent == "Kalimdor" then return COLOR_CARD_AMBER end
  return COLOR_CARD_BLUE
end

function M:BuildHomeCard(parent, x, y, w, h, accent, icon, title, desc, statLines, cta, onClick)
  local card = CreateFrame("Button", nil, parent, "BackdropTemplate")
  card:SetSize(w, h)
  card:SetPoint("TOPLEFT", x, y)
  BE.UI:ApplyCardBackdrop(card, BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3], 1)
  card.beBorder = { BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3], 1 }
  BE.UI:CreateAccentStripe(card, accent, 4)
  card.beWarm = card:CreateTexture(nil, "BACKGROUND")
  card.beWarm:SetColorTexture(1, 0.85, 0.4, 0)
  card.beWarm:SetAllPoints()

  local iconHolder = select(1, BE.UI:CreateFramedIcon(card, icon, 56))
  iconHolder:SetPoint("TOPLEFT", 16, -18)

  local titleFs = card:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  titleFs:SetPoint("TOPLEFT", iconHolder, "TOPRIGHT", 12, -4)
  titleFs:SetWidth(w - iconHolder:GetWidth() - 36)
  titleFs:SetJustifyH("LEFT")
  titleFs:SetTextColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3])
  titleFs:SetText(title)

  local descFs = card:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  descFs:SetPoint("TOPLEFT", titleFs, "BOTTOMLEFT", 0, -6)
  descFs:SetWidth(w - 32)
  descFs:SetJustifyH("LEFT")
  descFs:SetTextColor(unpack(BE_COLOR_INK))
  descFs:SetText(desc)

  local statY = -118
  for _, line in ipairs(statLines) do
    local badge = card:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    badge:SetPoint("TOPLEFT", 16, statY)
    badge:SetTextColor(accent[1], accent[2], accent[3])
    badge:SetText(line)
    statY = statY - 16
  end

  local strip = CreateFrame("Frame", nil, card, "BackdropTemplate")
  strip:SetHeight(32)
  strip:SetPoint("BOTTOMLEFT", 1, 1)
  strip:SetPoint("BOTTOMRIGHT", -1, 1)
  strip:SetBackdrop({ bgFile = "Interface\\Buttons\\WHITE8X8" })
  strip:SetBackdropColor(0.1, 0.08, 0.04, 0.9)
  local ctaFs = strip:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  ctaFs:SetPoint("CENTER")
  ctaFs:SetTextColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3])
  ctaFs:SetText(cta)

  BE.UI:WireCardHover(card, COLOR_GOLD_BRIGHT)
  card:SetScript("OnClick", onClick)
  return card
end

function M:BuildDungeonGridCard(parent, x, y, d, section, level)
  local card = CreateFrame("Button", nil, parent, "BackdropTemplate")
  card:SetSize(DUNGEON_CARD_W, DUNGEON_CARD_H)
  card:SetPoint("TOPLEFT", x, y)

  local accent = continentAccent(d)
  BE.UI:CreateAccentStripe(card, accent, 4)

  local border = { BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3], 0.85 }
  local pillText, pillColor = "", BE_COLOR_INK
  if section == "best" then
    border = { COLOR_BEST[1], COLOR_BEST[2], COLOR_BEST[3], 1 }
    pillText = ("Best for Lv %d"):format(level)
    pillColor = COLOR_BEST
  elseif section == "grayed" then
    border = COLOR_MUTED_BORDER
    pillText = "Grayed XP (still runnable)"
    pillColor = { 0.55, 0.52, 0.45 }
  elseif section == "underleveled" then
    border = { COLOR_CARD_AMBER[1], COLOR_CARD_AMBER[2], COLOR_CARD_AMBER[3], 0.55 }
    pillText = ("Below recommended · door Lv %d"):format(d.minLevel or 0)
    pillColor = COLOR_CARD_AMBER
  else
    border = { 0.25, 0.22, 0.18, 0.6 }
    card:SetAlpha(0.82)
    pillText = ("Requires Lv %d"):format(d.minLevel or 0)
    pillColor = { 0.5, 0.45, 0.38 }
  end

  BE.UI:ApplyCardBackdrop(card, border[1], border[2], border[3], border[4] or 1)
  card.beBorder = border

  local loc = card:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  loc:SetPoint("TOPLEFT", 10, -10)
  loc:SetWidth(DUNGEON_CARD_W - 20)
  loc:SetJustifyH("LEFT")
  loc:SetTextColor(0.5, 0.45, 0.35)
  local continent = d.continent or "?"
  local zone = d.zone or ""
  loc:SetText(continent .. " · " .. zone)

  local nameFs = card:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  nameFs:SetPoint("TOPLEFT", loc, "BOTTOMLEFT", 0, -2)
  nameFs:SetWidth(DUNGEON_CARD_W - 24)
  nameFs:SetJustifyH("LEFT")
  nameFs:SetTextColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3])
  nameFs:SetText(d.name or "?")

  local lvlFs = card:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  lvlFs:SetPoint("TOPLEFT", nameFs, "BOTTOMLEFT", 0, -2)
  lvlFs:SetJustifyH("LEFT")
  lvlFs:SetTextColor(unpack(BE_COLOR_INK))
  local lvlLine = ("Level %d–%d"):format(d.recMin or 0, d.recMax or 0)
  if d.isNewInForever then
    lvlLine = lvlLine .. "  |cFFC9961ANew in Forever|r"
  end
  lvlFs:SetText(lvlLine)

  local pill = card:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  pill:SetPoint("TOPRIGHT", -8, -8)
  pill:SetTextColor(pillColor[1], pillColor[2], pillColor[3])
  pill:SetText(pillText)

  local summary = (d.summary or ""):sub(1, 72)
  if #(d.summary or "") > 72 then summary = summary .. "…" end
  local sumFs = card:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  sumFs:SetPoint("TOPLEFT", lvlFs, "BOTTOMLEFT", 0, -4)
  sumFs:SetWidth(DUNGEON_CARD_W - 20)
  sumFs:SetJustifyH("LEFT")
  sumFs:SetTextColor(0.62, 0.56, 0.42)
  sumFs:SetText(summary)

  local dur = d.durationMinutes and ("~%dm"):format(d.durationMinutes) or "~?"
  local foot = card:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  foot:SetPoint("BOTTOMLEFT", 10, 8)
  foot:SetTextColor(0.55, 0.48, 0.35)
  foot:SetText(("1 Tank · 1 Healer · 3 DPS · %s"):format(dur))

  local clickable = section ~= "locked"
  if clickable then
    BE.UI:WireCardHover(card, COLOR_GOLD_BRIGHT)
    card:SetScript("OnClick", function()
      dungeonState.dungeonId = d.id
      dungeonState.role = defaultRoleForClass()
      setView("dungeon_post")
    end)
  else
    card:EnableMouse(false)
  end
  return card
end

function M:RefreshPosts(parent, startY)
  if postsArea then postsArea:Hide() end
  postsArea = CreateFrame("Frame", nil, parent)
  postsArea:SetWidth(INNER_W)
  postsArea:SetPoint("TOPLEFT", 0, startY)

  local cursorY = 0
  cursorY = addSectionTitle(postsArea, "Active Guild Posts", 0)

  local posts = BE.LFG:ListActivePosts()
  if #posts == 0 then
    cursorY = addMuted(postsArea, "No active posts yet — be the first to find a group.", cursorY)
  else
    for _, post in ipairs(posts) do
      cursorY = self:BuildPostRow(postsArea, post, cursorY)
    end
  end
  postsArea:SetHeight(math.max(40, -cursorY + 8))
  return startY - postsArea:GetHeight() - PAD
end

function M:BuildPostRow(parent, post, cursorY)
  local row = CreateFrame("Frame", nil, parent)
  row:SetWidth(INNER_W)
  row:SetPoint("TOPLEFT", 0, cursorY)

  local accent = post.timing == BE_TIMING_SOON and BE_COLOR_SOON or BE_COLOR_READY
  local badge, summary = BE.LFG:FormatPostSummary(post)

  local badgeFs = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  badgeFs:SetPoint("TOPLEFT", 0, 0)
  badgeFs:SetTextColor(accent[1], accent[2], accent[3])
  badgeFs:SetText(badge)

  local line = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  line:SetWidth(INNER_W - 120)
  line:SetJustifyH("LEFT")
  line:SetPoint("TOPLEFT", badgeFs, "TOPRIGHT", 6, 0)
  line:SetTextColor(unpack(BE_COLOR_INK))
  local detail = ("%s  lvl %d %s"):format(summary, post.posterLevel or 0, post.class or "?")
  if post.note and post.note ~= "" then
    detail = detail .. " — " .. post.note
  end
  line:SetText(detail)

  local btn
  if post.isMine then
    btn = BE.UI:CreateGoldButton(row, "Turn Off", 88)
    btn:SetPoint("TOPRIGHT", 0, 0)
    btn:SetScript("OnClick", function()
      BE.LFG:CancelMine(post.id)
      M:Rebuild()
    end)
  else
    btn = BE.UI:CreateGoldButton(row, "Interested", 88)
    btn:SetPoint("TOPRIGHT", 0, 0)
    btn:SetScript("OnClick", function()
      local char = BE.Characters:ListForMatching()[1]
      local name = char and char.name or (UnitName("player") or "?")
      BE.LFG:SendInterest(post.id, name, post.poster, post)
    end)
  end

  local h = math.max(26, line:GetStringHeight() + 6)
  row:SetHeight(h)
  return cursorY - h - 8
end

function M:BuildHome(cursorY)
  local row = CreateFrame("Frame", nil, content)
  row:SetSize(INNER_W, HOME_CARD_H)
  row:SetPoint("TOPLEFT", 0, cursorY)

  local level = playerLevel()
  local bestN = BE_LevelFit.countBestDungeons(level)
  local dPosts = BE.LFG:CountActivePosts("dungeon")
  local qPosts = BE.LFG:CountActivePosts("quest")

  self:BuildHomeCard(
    row, 0, 0, HOME_CARD_W, HOME_CARD_H,
    COLOR_CARD_BLUE,
    "Interface\\Icons\\INV_Misc_Key_14",
    "Guildie Dungeon Group Finder",
    "Pick an Alliance dungeon and post your role to guildies on bladesedgeguild.com.",
    {
      ("%d dungeons best for Lv %d"):format(bestN, level),
      ("%d active dungeon posts"):format(dPosts),
    },
    "Choose a Dungeon ->",
    function() setView("dungeon_pick") end
  )

  self:BuildHomeCard(
    row, HOME_CARD_W + HOME_GAP, 0, HOME_CARD_W, HOME_CARD_H,
    COLOR_CARD_AMBER,
    "Interface\\Icons\\INV_Misc_Map_01",
    "Quest & World Group Finder",
    "Find buddies for elite quests, rares, or casual leveling in the open world.",
    {
      ("%d active quest posts"):format(qPosts),
    },
    "Find Quest Buddies ->",
    function() setView("quest") end
  )

  cursorY = cursorY - HOME_CARD_H - PAD - 4
  return M:RefreshPosts(content, cursorY)
end

function M:BuildFilterPill(parent, text, filterKey, x, y, selected)
  local w = math.max(72, #text * 7 + 20)
  local b = BE.UI:CreateGoldButton(parent, text, w)
  b:SetHeight(22)
  b:SetPoint("TOPLEFT", x, y)
  if selected then
    b:SetBackdropBorderColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3], 1)
    b:SetBackdropColor(0.18, 0.14, 0.07, 1)
  end
  b:SetScript("OnClick", function()
    dungeonState.filter = filterKey
    M:Rebuild()
  end)
  return w + 6
end

function M:BuildDungeonPicker(cursorY)
  local back = BE.UI:CreateGoldButton(content, "<- Back", 90)
  back:SetPoint("TOPLEFT", 0, cursorY)
  back:SetScript("OnClick", function() setView("home") end)

  local title = content:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  title:SetPoint("TOPLEFT", back, "TOPRIGHT", 10, -2)
  title:SetWidth(INNER_W - 100)
  title:SetJustifyH("LEFT")
  title:SetTextColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3])
  title:SetText(("Guildie Dungeon Group Finder — Lv %d %s"):format(playerLevel(), playerClassLabel()))

  cursorY = cursorY - 34
  local pillRow = CreateFrame("Frame", nil, content)
  pillRow:SetSize(INNER_W, 28)
  pillRow:SetPoint("TOPLEFT", 0, cursorY)
  local level = playerLevel()
  local px = 0
  px = px + M:BuildFilterPill(pillRow, "All", "all", px, 0, dungeonState.filter == "all")
  px = px + M:BuildFilterPill(pillRow, ("Best for Lv %d"):format(level), "best", px, 0, dungeonState.filter == "best")
  px = px + M:BuildFilterPill(pillRow, "Grayed XP", "grayed", px, 0, dungeonState.filter == "grayed")
  px = px + M:BuildFilterPill(pillRow, "Eastern Kingdoms", "ek", px, 0, dungeonState.filter == "ek")
  M:BuildFilterPill(pillRow, "Kalimdor", "kalimdor", px, 0, dungeonState.filter == "kalimdor")

  cursorY = cursorY - 36

  local sections = {
    best = {},
    grayed = {},
    underleveled = {},
    locked = {},
  }
  for _, d in ipairs(BE_DUNGEONS or {}) do
    if d.availableNow then
      local sec = BE_LevelFit.hubSection(d, level)
      sections[sec][#sections[sec] + 1] = d
    end
  end
  local function sortDungeons(list)
    table.sort(list, function(a, b) return (a.recMin or 0) < (b.recMin or 0) end)
  end
  sortDungeons(sections.best)
  sortDungeons(sections.grayed)
  sortDungeons(sections.underleveled)
  sortDungeons(sections.locked)

  local gridTop = cursorY
  local grid = CreateFrame("Frame", nil, content)
  grid:SetWidth(INNER_W)
  grid:SetPoint("TOPLEFT", 0, gridTop)
  local gy = 0

  local function renderSection(label, list, sectionKey)
    local any = false
    for _, d in ipairs(list) do
      if passDungeonFilter(d, sectionKey, level) then any = true break end
    end
    if not any then return end
    gy = gy - 4
    local head = grid:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
    head:SetPoint("TOPLEFT", 0, gy)
    head:SetWidth(INNER_W)
    head:SetJustifyH("LEFT")
    head:SetTextColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3])
    head:SetText(label)
    gy = gy - math.max(16, head:GetStringHeight()) - 8

    local col = 0
    local rowY = gy
    for _, d in ipairs(list) do
      if passDungeonFilter(d, sectionKey, level) then
        local x = col * (DUNGEON_CARD_W + DUNGEON_COL_GAP)
        M:BuildDungeonGridCard(grid, x, rowY, d, sectionKey, level)
        col = col + 1
        if col >= 2 then
          col = 0
          rowY = rowY - DUNGEON_CARD_H - DUNGEON_COL_GAP
        end
      end
    end
    if col > 0 then
      rowY = rowY - DUNGEON_CARD_H - DUNGEON_COL_GAP
    end
    gy = rowY
  end

  renderSection(("BEST DUNGEONS FOR YOUR LEVEL (Lv %d)"):format(level), sections.best, "best")
  renderSection("GRAYED-OUT XP (LOWER LEVEL — RUN FOR LOOT / QUESTS)", sections.grayed, "grayed")

  local highList = {}
  for _, d in ipairs(sections.underleveled) do highList[#highList + 1] = d end
  for _, d in ipairs(sections.locked) do highList[#highList + 1] = d end
  sortDungeons(highList)

  do
    local label = "HIGHER LEVEL / DOOR LOCKED"
    local any = false
    for _, d in ipairs(highList) do
      local sec = BE_LevelFit.hubSection(d, level)
      if passDungeonFilter(d, sec, level) then any = true break end
    end
    if any then
      gy = gy - 4
      local head = grid:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
      head:SetPoint("TOPLEFT", 0, gy)
      head:SetWidth(INNER_W)
      head:SetJustifyH("LEFT")
      head:SetTextColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3])
      head:SetText(label)
      gy = gy - math.max(16, head:GetStringHeight()) - 8
      local col, rowY = 0, gy
      for _, d in ipairs(highList) do
        local sec = BE_LevelFit.hubSection(d, level)
        if passDungeonFilter(d, sec, level) then
          local x = col * (DUNGEON_CARD_W + DUNGEON_COL_GAP)
          M:BuildDungeonGridCard(grid, x, rowY, d, sec, level)
          col = col + 1
          if col >= 2 then
            col = 0
            rowY = rowY - DUNGEON_CARD_H - DUNGEON_COL_GAP
          end
        end
      end
      if col > 0 then rowY = rowY - DUNGEON_CARD_H - DUNGEON_COL_GAP end
      gy = rowY
    end
  end

  grid:SetHeight(math.max(120, -gy + 16))
  return gridTop - grid:GetHeight() - PAD
end

function M:BuildDungeonPost(cursorY)
  local d = dungeonState.dungeonId and BE_DUNGEON_BY_ID[dungeonState.dungeonId]
  if not d then
    setView("dungeon_pick")
    return cursorY
  end

  local back = BE.UI:CreateGoldButton(content, "<- Back", 90)
  back:SetPoint("TOPLEFT", 0, cursorY)
  back:SetScript("OnClick", function() setView("dungeon_pick") end)

  local change = content:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  change:SetPoint("TOPRIGHT", 0, cursorY - 2)
  change:SetTextColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3])
  change:SetText("Change Dungeon")
  change:EnableMouse(true)
  change:SetScript("OnMouseUp", function() setView("dungeon_pick") end)

  cursorY = cursorY - 8
  M:BuildDungeonGridCard(content, 0, cursorY - DUNGEON_CARD_H, d, BE_LevelFit.hubSection(d, playerLevel()), playerLevel())
  cursorY = cursorY - DUNGEON_CARD_H - 20

  cursorY = addSectionTitle(content, "Step 2: Pick Your Role & Post", cursorY)

  local roleRow = CreateFrame("Frame", nil, content)
  roleRow:SetSize(INNER_W, 100)
  roleRow:SetPoint("TOPLEFT", 0, cursorY)

  local roles = {
    { key = "tank", label = "TANK", icon = "Interface\\Icons\\Ability_Defend" },
    { key = "healer", label = "HEALER", icon = "Interface\\Icons\\Spell_Holy_FlashHeal" },
    { key = "dps", label = "DPS", icon = "Interface\\Icons\\Ability_MeleeDamage" },
  }
  local rw = (INNER_W - 16) / 3
  dungeonState.role = defaultRoleForClass()
  for i, r in ipairs(roles) do
    local card = CreateFrame("Button", nil, roleRow, "BackdropTemplate")
    card:SetSize(rw - 6, 92)
    card:SetPoint("TOPLEFT", (i - 1) * rw, 0)
    BE.UI:ApplyCardBackdrop(card)
    local canPlay = BE_LevelFit.classCanPlayRole(playerClassFile(), r.key)
    if not canPlay then card:SetAlpha(0.45) end
    local ih = select(1, BE.UI:CreateFramedIcon(card, r.icon, 36))
    ih:SetPoint("TOP", 0, -8)
    local lab = card:CreateFontString(nil, "OVERLAY", "GameFontNormal")
    lab:SetPoint("BOTTOM", 0, 10)
    lab:SetTextColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3])
    lab:SetText(r.label)
    if dungeonState.role == r.key then
      card:SetBackdropBorderColor(COLOR_BEST[1], COLOR_BEST[2], COLOR_BEST[3], 1)
    end
    card:SetScript("OnClick", function()
      if not canPlay then return end
      dungeonState.role = r.key
      M:Rebuild()
    end)
  end
  cursorY = cursorY - 108

  cursorY = addSectionTitle(content, "Timing", cursorY)
  local timeRow = CreateFrame("Frame", nil, content)
  timeRow:SetSize(INNER_W, 30)
  timeRow:SetPoint("TOPLEFT", 0, cursorY)
  accentButton(timeRow, "Ready Now", (INNER_W - PAD) / 2, BE_COLOR_READY, function()
    dungeonState.timing = BE_TIMING_NOW
  end):SetPoint("TOPLEFT", 0, 0)
  accentButton(timeRow, "Looking Soon", (INNER_W - PAD) / 2, BE_COLOR_SOON, function()
    dungeonState.timing = BE_TIMING_SOON
  end):SetPoint("TOPRIGHT", 0, 0)
  cursorY = cursorY - 40

  cursorY = addSectionTitle(content, "Note (optional)", cursorY)
  local noteBox = CreateFrame("EditBox", nil, content, "InputBoxTemplate")
  configureEditBox(noteBox)
  noteBox:SetSize(INNER_W - 16, 24)
  noteBox:SetPoint("TOPLEFT", 0, cursorY)
  noteBox:SetMaxLetters(80)
  noteBox:SetText(dungeonState.note or "")
  noteBox:SetScript("OnTextChanged", function(self)
    dungeonState.note = self:GetText() or ""
  end)
  cursorY = cursorY - 36

  local post = BE.UI:CreateGoldButton(content, "Post to Guild", 180)
  post:SetPoint("TOPLEFT", 0, cursorY)
  post:SetScript("OnClick", function()
    BE.LFG:PostDungeon(dungeonState.dungeonId, dungeonState.role, dungeonState.timing, dungeonState.note)
    setView("home")
  end)
  cursorY = cursorY - 40
  return cursorY
end

local function currentZone()
  if GetRealZoneText and GetRealZoneText() ~= "" then return GetRealZoneText() end
  return GetZoneText and GetZoneText() or ""
end

function M:BuildQuestFlow(cursorY)
  local back = BE.UI:CreateGoldButton(content, "<- Back", 90)
  back:SetPoint("TOPLEFT", 0, cursorY)
  back:SetScript("OnClick", function() setView("home") end)
  cursorY = cursorY - 36

  cursorY = addSectionTitle(content, "Quest & World Group Finder", cursorY)

  local modeRow = CreateFrame("Frame", nil, content)
  modeRow:SetSize(INNER_W, 28)
  modeRow:SetPoint("TOPLEFT", 0, cursorY)
  local elite = BE.UI:CreateGoldButton(modeRow, "Elite / Rare Quest Help", (INNER_W - PAD) / 2)
  elite:SetPoint("TOPLEFT", 0, 0)
  elite:SetScript("OnClick", function()
    questState.mode = "elite"
    M:Rebuild()
  end)
  local casual = BE.UI:CreateGoldButton(modeRow, "Casual Questing", (INNER_W - PAD) / 2)
  casual:SetPoint("TOPRIGHT", 0, 0)
  casual:SetScript("OnClick", function()
    questState.mode = "casual"
    M:Rebuild()
  end)
  if questState.mode == "elite" then
    elite:SetBackdropBorderColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3], 1)
  else
    casual:SetBackdropBorderColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3], 1)
  end
  cursorY = cursorY - 36

  if questState.zone == "" then questState.zone = currentZone() end
  cursorY = addSectionTitle(content, ("Zone (you are lvl %d)"):format(playerLevel()), cursorY)
  local zoneBox = CreateFrame("EditBox", nil, content, "InputBoxTemplate")
  configureEditBox(zoneBox)
  zoneBox:SetSize(INNER_W - 16, 24)
  zoneBox:SetPoint("TOPLEFT", 0, cursorY)
  zoneBox:SetText(questState.zone)
  zoneBox:SetScript("OnTextChanged", function(self) questState.zone = self:GetText() or "" end)
  cursorY = cursorY - 32

  cursorY = addSectionTitle(content, "Quest name or note (optional)", cursorY)
  local questBox = CreateFrame("EditBox", nil, content, "InputBoxTemplate")
  configureEditBox(questBox)
  questBox:SetSize(INNER_W - 16, 24)
  questBox:SetPoint("TOPLEFT", 0, cursorY)
  questBox:SetText(questState.questName or "")
  questBox:SetScript("OnTextChanged", function(self) questState.questName = self:GetText() or "" end)
  cursorY = cursorY - 32

  cursorY = addSectionTitle(content, "Timing", cursorY)
  local timeRow = CreateFrame("Frame", nil, content)
  timeRow:SetSize(INNER_W, 30)
  timeRow:SetPoint("TOPLEFT", 0, cursorY)
  accentButton(timeRow, "Ready Now", (INNER_W - PAD) / 2, BE_COLOR_READY, function()
    questState.timing = BE_TIMING_NOW
  end):SetPoint("TOPLEFT", 0, 0)
  accentButton(timeRow, "Looking Soon", (INNER_W - PAD) / 2, BE_COLOR_SOON, function()
    questState.timing = BE_TIMING_SOON
  end):SetPoint("TOPRIGHT", 0, 0)
  cursorY = cursorY - 40

  local noteBox = CreateFrame("EditBox", nil, content, "InputBoxTemplate")
  configureEditBox(noteBox)
  noteBox:SetSize(INNER_W - 16, 24)
  noteBox:SetPoint("TOPLEFT", 0, cursorY)
  noteBox:SetMaxLetters(80)
  noteBox:SetText(questState.note or "")
  noteBox:SetScript("OnTextChanged", function(self) questState.note = self:GetText() or "" end)
  cursorY = cursorY - 40

  local post = BE.UI:CreateGoldButton(content, "Post to Guild", 160)
  post:SetPoint("TOPLEFT", 0, cursorY)
  post:SetScript("OnClick", function()
    BE.LFG:PostQuest(questState.mode, questState.zone, questState.questName, questState.timing, questState.note)
    setView("home")
  end)
  cursorY = cursorY - 40
  return cursorY
end

function M:Rebuild()
  if not content then return end
  if content.body then
    content.body:Hide()
    content.body = nil
  end
  local body = CreateFrame("Frame", nil, content)
  body:SetWidth(INNER_W)
  body:SetPoint("TOPLEFT", 0, 0)
  content.body = body

  local oldContent = content
  content = body
  local cursorY = 0
  if view == "dungeon_pick" then
    cursorY = M:BuildDungeonPicker(0)
  elseif view == "dungeon_post" then
    cursorY = M:BuildDungeonPost(0)
  elseif view == "quest" then
    cursorY = M:BuildQuestFlow(0)
  else
    cursorY = M:BuildHome(0)
  end
  content = oldContent

  body:SetHeight(math.max(400, -cursorY + 24))
  content:SetHeight(body:GetHeight())
end

function M:Refresh()
  if frame and frame:IsShown() then
    self:Rebuild()
    self:RefreshBottomBar()
  end
end

function M:RefreshBottomBar()
  if not bottomBar then return end
  if bottomBar.officerBtn then
    bottomBar.officerBtn:SetShown(BE:IsOfficer())
  end
end

function M:EnsureFrame()
  if frame then return end
  frame = BE.UI:CreateGuildFrame("BEHub", FRAME_W, FRAME_H, { draggable = true })

  mainScroll = CreateFrame("ScrollFrame", nil, frame, "UIPanelScrollFrameTemplate")
  mainScroll:SetPoint("TOPLEFT", 16, frame.beContentTop - 6)
  mainScroll:SetPoint("BOTTOMRIGHT", -34, 48)

  content = CreateFrame("Frame", nil, mainScroll)
  content:SetWidth(INNER_W)
  content:SetHeight(520)
  mainScroll:SetScrollChild(content)

  bottomBar = CreateFrame("Frame", nil, frame)
  bottomBar:SetPoint("BOTTOMLEFT", 12, 10)
  bottomBar:SetPoint("BOTTOMRIGHT", -12, 10)
  bottomBar:SetHeight(32)

  local opts = BE.UI:CreateGoldButton(bottomBar, "Options", 100)
  opts:SetPoint("BOTTOMLEFT", 4, 0)
  opts:SetScript("OnClick", function() BE.Options:Open() end)

  local off = BE.UI:CreateGoldButton(bottomBar, "Officer", 80)
  off:SetPoint("LEFT", opts, "RIGHT", 8, 0)
  off:SetScript("OnClick", function() BE.Officer:TogglePanel() end)
  bottomBar.officerBtn = off
  off:SetShown(BE:IsOfficer())

  frame:HookScript("OnHide", function()
    clearEditFocusWithin(frame)
  end)

  view = "home"
end

function M:Open(startView)
  if not BE:IsActive() then
    BE:Print("The Blades Edge Hub is for guild members only.")
    return
  end
  self:EnsureFrame()
  if startView == "lfg" or startView == "dungeon" then
    view = "dungeon_pick"
  elseif startView == "dungeon_post" then
    view = "dungeon_post"
  elseif startView == "quest" then
    view = "quest"
  else
    view = startView or "home"
  end
  self:RefreshBottomBar()
  self:Rebuild()
  frame:Show()
end

function M:Toggle()
  if frame and frame:IsShown() then
    frame:Hide()
  else
    self:Open("home")
  end
end