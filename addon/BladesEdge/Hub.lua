BE = BE or {}
BE.Hub = {}
local M = BE.Hub

local FRAME_W = 560
local FRAME_H = 540
local INNER_W = 512
local PAD = 10

local frame
local view -- home | dungeon | quest
local content
local scroll
local postsArea
local postsCursorY

local dungeonState = { dungeonId = nil, role = "dps", timing = BE_TIMING_NOW, note = "" }
local questState = { mode = "casual", zone = "", questName = "", timing = BE_TIMING_NOW, note = "" }

local function currentZone()
  if GetRealZoneText and GetRealZoneText() ~= "" then return GetRealZoneText() end
  return GetZoneText and GetZoneText() or ""
end

local function setView(v)
  view = v
  M:Rebuild()
end

local function accentButton(parent, text, width, accent, onClick)
  local b = BE.UI:CreateGoldButton(parent, text, width)
  b:SetScript("OnClick", onClick)
  b:SetScript("OnEnter", function(self)
    self:SetBackdropBorderColor(accent[1], accent[2], accent[3], 1)
  end)
  return b
end

local function addLabel(parent, text, cursorY, color)
  local t = parent:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  t:SetWidth(INNER_W)
  t:SetJustifyH("LEFT")
  t:SetPoint("TOPLEFT", 0, cursorY)
  t:SetTextColor(unpack(color or BE_COLOR_INK))
  t:SetText(text)
  return cursorY - math.max(14, t:GetStringHeight()) - 4
end

local function addMuted(parent, text, cursorY)
  local t = parent:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  t:SetWidth(INNER_W)
  t:SetJustifyH("LEFT")
  t:SetPoint("TOPLEFT", 0, cursorY)
  t:SetTextColor(0.55, 0.48, 0.35)
  t:SetText(text)
  return cursorY - math.max(12, t:GetStringHeight()) - 6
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

function M:BuildPostsSection(parent, startY)
  postsArea = CreateFrame("Frame", nil, parent)
  postsArea:SetWidth(INNER_W)
  postsArea:SetPoint("TOPLEFT", 0, startY)
  postsCursorY = 0
  self:RefreshPosts()
end

function M:RefreshPosts()
  if not postsArea then return end
  if postsArea.body then
    postsArea.body:Hide()
    postsArea.body = nil
  end
  local body = CreateFrame("Frame", nil, postsArea)
  body:SetWidth(INNER_W)
  body:SetPoint("TOPLEFT", 0, 0)
  postsArea.body = body
  postsCursorY = 0

  local heading = body:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  heading:SetWidth(INNER_W)
  heading:SetJustifyH("LEFT")
  heading:SetPoint("TOPLEFT", 0, postsCursorY)
  heading:SetTextColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3])
  heading:SetText("Active Guild Posts")
  postsCursorY = postsCursorY - 22

  local posts = BE.LFG:ListActivePosts()
  if #posts == 0 then
    postsCursorY = addMuted(body, "No active posts yet — be the first to find a group.", postsCursorY)
  else
    for _, post in ipairs(posts) do
      postsCursorY = self:BuildPostRow(body, post, postsCursorY)
    end
  end
  body:SetHeight(math.max(20, -postsCursorY))
  postsArea:SetHeight(body:GetHeight())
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
      M:RefreshPosts()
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
  cursorY = addLabel(content, "Guildie Group Finder", cursorY, BE_COLOR_GOLD)

  local tileRow = CreateFrame("Frame", nil, content)
  tileRow:SetSize(INNER_W, 52)
  tileRow:SetPoint("TOPLEFT", 0, cursorY)

  local half = (INNER_W - PAD) / 2
  local dBtn = BE.UI:CreateGoldButton(tileRow, "Find a Group for a Dungeon", half)
  dBtn:SetPoint("TOPLEFT", 0, 0)
  dBtn:SetScript("OnClick", function() setView("dungeon") end)

  local qBtn = BE.UI:CreateGoldButton(tileRow, "Find a Group for a Quest", half)
  qBtn:SetPoint("TOPRIGHT", 0, 0)
  qBtn:SetScript("OnClick", function() setView("quest") end)

  cursorY = cursorY - 52 - PAD
  M:BuildPostsSection(content, cursorY)
  cursorY = cursorY - (postsArea and postsArea:GetHeight() or 80) - PAD
  return cursorY
end

function M:BuildDungeonFlow(cursorY)
  cursorY = addLabel(content, "Dungeon group", cursorY, BE_COLOR_GOLD)
  cursorY = addMuted(content, "Pick any Alliance dungeon — ones at your level are listed first.", cursorY)

  local level = UnitLevel("player") or 1
  local listH = 160
  local listFrame = CreateFrame("Frame", nil, content)
  listFrame:SetSize(INNER_W, listH)
  listFrame:SetPoint("TOPLEFT", 0, cursorY)

  local listScroll = CreateFrame("ScrollFrame", nil, listFrame, "UIPanelScrollFrameTemplate")
  listScroll:SetPoint("TOPLEFT", 0, 0)
  listScroll:SetPoint("BOTTOMRIGHT", -24, 0)
  local listChild = CreateFrame("Frame", nil, listScroll)
  listChild:SetWidth(INNER_W - 28)
  local ly = 0
  dungeonState.dungeonId = dungeonState.dungeonId or (BE.LFG:SortedDungeons()[1] and BE.LFG:SortedDungeons()[1].id)
  for _, d in ipairs(BE.LFG:SortedDungeons()) do
    local row = CreateFrame("Button", nil, listChild)
    row:SetSize(INNER_W - 28, 22)
    row:SetPoint("TOPLEFT", 0, ly)
    local hl = d.id == dungeonState.dungeonId
    local fit = BE_LevelFit.isYourLevelDungeon(d, level)
    local tint = fit and "|cFF1AFF6E" or "|cFF8A7A5A"
    local label = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    label:SetPoint("LEFT", 4, 0)
    label:SetWidth(INNER_W - 40)
    label:SetJustifyH("LEFT")
    label:SetText(tint .. d.name .. "|r  (" .. (d.recMin or "?") .. "–" .. (d.recMax or "?") .. ")")
    if hl then
      row:SetBackdrop({ bgFile = "Interface\\Buttons\\WHITE8X8" })
      row:SetBackdropColor(0.2, 0.16, 0.08, 0.85)
    end
    row:SetScript("OnClick", function()
      dungeonState.dungeonId = d.id
      M:Rebuild()
    end)
    ly = ly - 24
  end
  listChild:SetHeight(math.max(listH, -ly))
  listScroll:SetScrollChild(listChild)
  cursorY = cursorY - listH - PAD

  cursorY = addLabel(content, "Your role", cursorY)
  local roleRow = CreateFrame("Frame", nil, content)
  roleRow:SetSize(INNER_W, 28)
  roleRow:SetPoint("TOPLEFT", 0, cursorY)
  local roles = { "tank", "healer", "dps" }
  local rw = 100
  for i, r in ipairs(roles) do
    local rb = BE.UI:CreateGoldButton(roleRow, r:upper(), rw)
    rb:SetPoint("TOPLEFT", (i - 1) * (rw + 8), 0)
    if dungeonState.role == r then
      rb:SetBackdropBorderColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3], 1)
    end
    rb:SetScript("OnClick", function()
      dungeonState.role = r
      M:Rebuild()
    end)
  end
  cursorY = cursorY - 36

  cursorY = addLabel(content, "Timing", cursorY)
  local timeRow = CreateFrame("Frame", nil, content)
  timeRow:SetSize(INNER_W, 30)
  timeRow:SetPoint("TOPLEFT", 0, cursorY)
  local nowBtn = accentButton(timeRow, "Ready Now", (INNER_W - PAD) / 2, BE_COLOR_READY, function()
    dungeonState.timing = BE_TIMING_NOW
    M:Rebuild()
  end)
  nowBtn:SetPoint("TOPLEFT", 0, 0)
  local soonBtn = accentButton(timeRow, "Looking Soon", (INNER_W - PAD) / 2, BE_COLOR_SOON, function()
    dungeonState.timing = BE_TIMING_SOON
    M:Rebuild()
  end)
  soonBtn:SetPoint("TOPRIGHT", 0, 0)
  cursorY = cursorY - 40

  cursorY = addLabel(content, "Note (optional)", cursorY)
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

  local btnRow = CreateFrame("Frame", nil, content)
  btnRow:SetSize(INNER_W, 28)
  btnRow:SetPoint("TOPLEFT", 0, cursorY)
  local back = BE.UI:CreateGoldButton(btnRow, "Back", 100)
  back:SetPoint("TOPLEFT", 0, 0)
  back:SetScript("OnClick", function() setView("home") end)
  local post = BE.UI:CreateGoldButton(btnRow, "Post to Guild", 140)
  post:SetPoint("TOPRIGHT", 0, 0)
  post:SetScript("OnClick", function()
    BE.LFG:PostDungeon(dungeonState.dungeonId, dungeonState.role, dungeonState.timing, dungeonState.note)
    setView("home")
  end)
  cursorY = cursorY - 40
  return cursorY
end

function M:BuildQuestFlow(cursorY)
  cursorY = addLabel(content, "Quest group", cursorY, BE_COLOR_GOLD)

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
  cursorY = addLabel(content, ("Zone (you are lvl %d)"):format(UnitLevel("player") or 1), cursorY)
  local zoneBox = CreateFrame("EditBox", nil, content, "InputBoxTemplate")
  configureEditBox(zoneBox)
  zoneBox:SetSize(INNER_W - 16, 24)
  zoneBox:SetPoint("TOPLEFT", 0, cursorY)
  zoneBox:SetText(questState.zone)
  zoneBox:SetScript("OnTextChanged", function(self) questState.zone = self:GetText() or "" end)
  cursorY = cursorY - 32

  cursorY = addLabel(content, "Quest name or note (optional)", cursorY)
  local questBox = CreateFrame("EditBox", nil, content, "InputBoxTemplate")
  configureEditBox(questBox)
  questBox:SetSize(INNER_W - 16, 24)
  questBox:SetPoint("TOPLEFT", 0, cursorY)
  questBox:SetText(questState.questName or "")
  questBox:SetScript("OnTextChanged", function(self) questState.questName = self:GetText() or "" end)
  cursorY = cursorY - 32

  cursorY = addLabel(content, "Timing", cursorY)
  local timeRow = CreateFrame("Frame", nil, content)
  timeRow:SetSize(INNER_W, 30)
  timeRow:SetPoint("TOPLEFT", 0, cursorY)
  accentButton(timeRow, "Ready Now", (INNER_W - PAD) / 2, BE_COLOR_READY, function()
    questState.timing = BE_TIMING_NOW
    M:Rebuild()
  end):SetPoint("TOPLEFT", 0, 0)
  accentButton(timeRow, "Looking Soon", (INNER_W - PAD) / 2, BE_COLOR_SOON, function()
    questState.timing = BE_TIMING_SOON
    M:Rebuild()
  end):SetPoint("TOPRIGHT", 0, 0)
  cursorY = cursorY - 40

  local noteBox = CreateFrame("EditBox", nil, content, "InputBoxTemplate")
  configureEditBox(noteBox)
  noteBox:SetSize(INNER_W - 16, 24)
  noteBox:SetPoint("TOPLEFT", 0, cursorY - 18)
  noteBox:SetMaxLetters(80)
  noteBox:SetText(questState.note or "")
  noteBox:SetScript("OnTextChanged", function(self) questState.note = self:GetText() or "" end)
  cursorY = cursorY - 50

  local btnRow = CreateFrame("Frame", nil, content)
  btnRow:SetSize(INNER_W, 28)
  btnRow:SetPoint("TOPLEFT", 0, cursorY)
  local backBtn = BE.UI:CreateGoldButton(btnRow, "Back", 100)
  backBtn:SetPoint("TOPLEFT", 0, 0)
  backBtn:SetScript("OnClick", function() setView("home") end)
  local post = BE.UI:CreateGoldButton(btnRow, "Post to Guild", 140)
  post:SetPoint("TOPRIGHT", 0, 0)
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

  local cursorY = 0
  local function wrap(fn)
    local old = content
    content = body
    local y = fn(0)
    content = old
    return y
  end
  if view == "dungeon" then
    cursorY = wrap(function(y) return M:BuildDungeonFlow(y) end)
  elseif view == "quest" then
    cursorY = wrap(function(y) return M:BuildQuestFlow(y) end)
  else
    cursorY = wrap(function(y) return M:BuildHome(y) end)
  end
  body:SetHeight(math.max(320, -cursorY + 24))
  content:SetHeight(body:GetHeight())
end

function M:Refresh()
  if frame and frame:IsShown() then
    self:Rebuild()
  end
end

function M:EnsureFrame()
  if frame then return end
  frame = BE.UI:CreateGuildFrame("BEHub", FRAME_W, FRAME_H)
  BE.UI:CreateFrameHeading(frame, "Blades Edge Hub")

  local eventsStrip = CreateFrame("Frame", nil, frame)
  eventsStrip:SetPoint("TOPLEFT", 16, frame.beContentTop - 4)
  eventsStrip:SetPoint("TOPRIGHT", -16, frame.beContentTop - 4)
  eventsStrip:SetHeight(36)
  local evTitle = eventsStrip:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  evTitle:SetPoint("TOPLEFT", 0, 0)
  evTitle:SetTextColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3])
  evTitle:SetText("Upcoming Guild Events")
  local evBody = eventsStrip:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  evBody:SetPoint("TOPLEFT", evTitle, "BOTTOMLEFT", 0, -2)
  evBody:SetWidth(FRAME_W - 48)
  evBody:SetJustifyH("LEFT")
  evBody:SetTextColor(0.55, 0.48, 0.35)
  evBody:SetText(
    "Guild events from bladesedgeguild.com will appear here once event sync is wired up. Meanwhile, see bladesedgeguild.com/events."
  )

  scroll = CreateFrame("ScrollFrame", nil, frame, "UIPanelScrollFrameTemplate")
  scroll:SetPoint("TOPLEFT", 14, frame.beContentTop - 44)
  scroll:SetPoint("BOTTOMRIGHT", -30, 44)

  content = CreateFrame("Frame", nil, scroll)
  content:SetWidth(INNER_W)
  content:SetHeight(400)
  scroll:SetScrollChild(content)

  local opts = BE.UI:CreateGoldButton(frame, "Options", 100)
  opts:SetPoint("BOTTOMLEFT", 16, 14)
  opts:SetScript("OnClick", function() BE.Options:Open() end)

  frame:HookScript("OnHide", function() clearEditFocusWithin(frame) end)

  view = "home"
end

function M:Open(startView)
  if not BE:IsActive() then
    BE:Print("The Blades Edge Hub is for guild members only.")
    return
  end
  self:EnsureFrame()
  view = startView or "home"
  if view == "lfg" or view == "dungeon" then view = "dungeon" end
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