BE = BE or {}
BE.Hub = {}
local M = BE.Hub

-- Professions-window proportions (~700x580), centered & draggable.
local FRAME_W = 700
local FRAME_H = 580
local PAD = 12
local GOLD = BE_COLOR_GOLD
local INK = BE_COLOR_INK
local MUTED = { 0.54, 0.48, 0.35 }
local READY = BE_COLOR_READY
local BRIGHT = { 0.96, 0.78, 0.30 }

local homeFrame
local boardFrame
local boardMode = "dungeon" -- dungeon | quest

local dungeonForm = {
  roles = { tank = false, healer = false, dps = true, lead = false },
  selected = {},
  showAll = false,
  experience = 1,
  note = "",
}

local EXPERIENCE_OPTIONS = {
  "Any / Chill run",
  "First time running this",
  "Know it well - can lead",
}

local questForm = {
  zoneIndex = 1,
  minLevel = 1,
  maxLevel = 60,
  goal = "",
  note = "",
  zoneInitialized = false,
}

local ROLE_DEFS = {
  { key = "tank", label = "Tank", icon = "Interface\\Icons\\Ability_Defend" },
  { key = "healer", label = "Healer", icon = "Interface\\Icons\\Spell_Holy_FlashHeal" },
  { key = "dps", label = "DPS", icon = "Interface\\Icons\\Ability_MeleeDamage" },
  { key = "lead", label = "Can Lead", icon = "Interface\\Icons\\Ability_TownWatch" },
}

---------------------------------------------------------------------------
-- Helpers
---------------------------------------------------------------------------

local function playerLevel()
  return UnitLevel("player") or 1
end

local function playerName()
  return UnitName("player") or "?"
end

local function playerClassFile()
  local _, classFile = UnitClass("player")
  return classFile or "?"
end

local function currentZoneName()
  if GetRealZoneText and GetRealZoneText() ~= "" then return GetRealZoneText() end
  return GetZoneText and GetZoneText() or ""
end

local function ageText(postedAt)
  local age = math.max(0, time() - (postedAt or time()))
  if age < 60 then return "just now" end
  if age < 3600 then return ("%dm ago"):format(math.floor(age / 60)) end
  return ("%dh ago"):format(math.floor(age / 3600))
end

local function ensureDefaultRoles()
  local any = false
  for _, r in ipairs(ROLE_DEFS) do
    if dungeonForm.roles[r.key] then any = true break end
  end
  if not any then dungeonForm.roles.dps = true end
end

local function selectedDungeonList()
  local list = {}
  for id, on in pairs(dungeonForm.selected) do
    if on and BE_DUNGEON_BY_ID[id] then
      list[#list + 1] = BE_DUNGEON_BY_ID[id]
    end
  end
  table.sort(list, function(a, b) return (a.recMin or 0) < (b.recMin or 0) end)
  return list
end

local function rolesList()
  local list = {}
  for _, r in ipairs(ROLE_DEFS) do
    if dungeonForm.roles[r.key] then list[#list + 1] = r.key end
  end
  return list
end

local function initQuestZoneDefaults()
  if questForm.zoneInitialized then return end
  questForm.zoneInitialized = true
  local zone = currentZoneName()
  local match = BE_FindQuestZone(zone)
  local level = playerLevel()
  if match then
    for i, z in ipairs(BE_QUEST_ZONES) do
      if z.name == match.name then
        questForm.zoneIndex = i
        questForm.minLevel = match.minLevel
        questForm.maxLevel = match.maxLevel
        return
      end
    end
  end
  questForm.minLevel = math.max(1, level - 2)
  questForm.maxLevel = math.min(60, level + 5)
  for i, z in ipairs(BE_QUEST_ZONES) do
    if level >= z.minLevel and level <= z.maxLevel then
      questForm.zoneIndex = i
      break
    end
  end
end

---------------------------------------------------------------------------
-- Screen #1 — Starting Hub
---------------------------------------------------------------------------

local homePostsScroll
local homePostsChild

function M:EnsureHome()
  if homeFrame then return end
  -- Build into a local first. Only publish `homeFrame` after the full layout
  -- succeeds — otherwise a mid-build Lua error leaves a permanent empty shell
  -- that `/be` can never rebuild (EnsureHome early-returns on the stale ref).
  local f = BE.UI:CreateGuildFrame("BEHubHome", FRAME_W, FRAME_H, {
    draggable = true,
    noLogoHeader = true,
    titleBarHeight = 36,
  })
  BE.UI:CreateTitleBar(f, "Blades Edge LFG Tool")

  BE.UI:HookScript(f, "OnHide", function()
    BE.UI:ClearEditFocusWithin(f)
  end)
  BE.UI:HookScript(f, "OnShow", function()
    M:RefreshHomePosts()
    M:RefreshHomeFooter()
  end)

  -- Top section: logo/intro (left) + soft Active Guild Requests (right)
  local topH = 236
  local top = CreateFrame("Frame", nil, f)
  top:SetPoint("TOPLEFT", PAD + 2, f.beContentTop - 2)
  top:SetPoint("TOPRIGHT", -(PAD + 2), f.beContentTop - 2)
  top:SetHeight(topH)
  f.top = top

  -- Wide enough that the hard-broken intro stays on exactly two lines.
  local leftW = 318
  local left = CreateFrame("Frame", nil, top)
  left:SetPoint("TOPLEFT", 6, -4)
  left:SetPoint("BOTTOMLEFT", 6, 18)
  left:SetWidth(leftW)

  local h = BE_HEADER_LOGO
  local logoW, logoH = BE.UI:HeaderLogoSize(248)
  local logo = left:CreateTexture(nil, "ARTWORK")
  logo:SetTexture("Interface\\AddOns\\BladesEdge\\Textures\\" .. h.file)
  logo:SetTexCoord(h.u0, h.u1, h.v0, h.v1)
  logo:SetSize(logoW, logoH)
  logo:SetPoint("TOP", left, "TOP", 0, 0)

  -- Explicit 2-line break after "to" — never orphan a short last line.
  local intro = left:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  intro:SetPoint("TOP", logo, "BOTTOM", 0, -10)
  intro:SetWidth(leftW)
  intro:SetJustifyH("CENTER")
  intro:SetTextColor(INK[1], INK[2], INK[3])
  intro:SetText("Use this tool to find guildies of Blades Edge to\ngroup up with for a DUNGEON or a QUEST.")

  local right = BE.UI:CreateSoftInset(top)
  right:SetPoint("TOPLEFT", left, "TOPRIGHT", 10, 0)
  right:SetPoint("BOTTOMRIGHT", top, "BOTTOMRIGHT", -4, 20)
  f.postsPanel = right

  -- Hammered-steel crest watermark inside Active Guild Requests (above backdrop fill).
  -- ARTWORK -2 is within Classic/Forever legal range [-8, 7]; sits behind heading/posts.
  local postsMark = right:CreateTexture(nil, "ARTWORK", nil, -2)
  postsMark:SetTexture("Interface\\AddOns\\BladesEdge\\Textures\\shield_bg.tga")
  postsMark:SetSize(168, 168)
  postsMark:SetPoint("CENTER", right, "CENTER", 8, -6)
  postsMark:SetAlpha(0.18)
  f.postsShieldMark = postsMark

  local postsHead = right:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  postsHead:SetPoint("TOPLEFT", 10, -8)
  postsHead:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  postsHead:SetText("Active Guild Requests")

  -- Named scroll frame so the scrollbar can be hidden when content fits.
  homePostsScroll = CreateFrame("ScrollFrame", "BEHubHomePostsScroll", right, "UIPanelScrollFrameTemplate")
  homePostsScroll:SetPoint("TOPLEFT", 8, -28)
  homePostsScroll:SetPoint("BOTTOMRIGHT", -12, 8)
  homePostsChild = CreateFrame("Frame", nil, homePostsScroll)
  homePostsChild:SetWidth(300)
  homePostsChild:SetHeight(120)
  homePostsScroll:SetScrollChild(homePostsChild)
  -- Hide the empty-list scrollbar immediately (template shows it by default).
  local homeSB = _G["BEHubHomePostsScrollScrollBar"]
  if homeSB then
    homeSB:Hide()
  end

  local help = top:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  help:SetPoint("BOTTOMRIGHT", -6, 4)
  help:SetTextColor(0.7, 0.65, 0.5)
  help:SetText("Need help? Message Avatar Odys")

  -- Warm gold divider between top identity and lower card deck
  local div = f:CreateTexture(nil, "ARTWORK")
  BE.UI:SetSolidColor(div, GOLD[1], GOLD[2], GOLD[3], 0.55)
  div:SetHeight(1)
  div:SetPoint("TOPLEFT", PAD + 10, f.beContentTop - topH - 6)
  div:SetPoint("TOPRIGHT", -(PAD + 10), f.beContentTop - topH - 6)

  -- Lower Professions-style framed panel wrapping cards + footer buttons
  local lower = BE.UI:CreateInsetPanel(f)
  lower:SetPoint("TOPLEFT", PAD, f.beContentTop - topH - 14)
  lower:SetPoint("BOTTOMRIGHT", -PAD, PAD)
  f.lower = lower

  -- Hammered-steel crest watermark on lower panel (above backdrop fill, behind cards).
  -- ARTWORK -2 is within Classic/Forever legal range [-8, 7] — NOT BACKGROUND, which
  -- sits under BackdropTemplate's opaque fill and only peeks past the panel edge.
  local flourish = lower:CreateTexture(nil, "ARTWORK", nil, -2)
  flourish:SetTexture("Interface\\AddOns\\BladesEdge\\Textures\\shield_bg.tga")
  flourish:SetSize(260, 260)
  flourish:SetPoint("CENTER", lower, "CENTER", 0, 6)
  flourish:SetAlpha(0.20)
  f.shieldFlourish = flourish

  -- Larger mode buttons, closer together, with room for compact corner buttons.
  local cardW = 228
  local cardH = 228
  local gap = 18
  local cardsTotal = cardW * 2 + gap
  local lowerInnerW = FRAME_W - PAD * 2
  local cardsLeft = (lowerInnerW - cardsTotal) / 2
  local cardsY = -10

  -- Warm leather/bronze fill — clearly a button, not the flat panel.
  local BTN_BG = { 0.30, 0.20, 0.09, 0.98 }
  local BTN_BG_HOVER = { 0.44, 0.30, 0.12, 1 }

  local function makeModeCard(x, icon, titleText, subtitle, onClick)
    local card = CreateFrame("Button", nil, lower, "BackdropTemplate")
    card:SetSize(cardW, cardH)
    card:SetPoint("TOPLEFT", cardsLeft + x, cardsY)
    BE.UI:ApplyCardBackdrop(card)
    card:SetBackdropColor(BTN_BG[1], BTN_BG[2], BTN_BG[3], BTN_BG[4])
    card.beBorder = { GOLD[1], GOLD[2], GOLD[3], 1 }
    card.beBtnBg = BTN_BG
    card.beBtnBgHover = BTN_BG_HOVER
    card.beWarm = card:CreateTexture(nil, "BACKGROUND")
    BE.UI:SetSolidColor(card.beWarm, 1, 0.85, 0.4, 0)
    card.beWarm:SetAllPoints()

    -- Subtle Professions-style sketch watermark inside each mode card.
    local cardMark = card:CreateTexture(nil, "ARTWORK", nil, -2)
    cardMark:SetTexture("Interface\\AddOns\\BladesEdge\\Textures\\shield_bg.tga")
    cardMark:SetSize(150, 150)
    cardMark:SetPoint("CENTER", card, "CENTER", 0, -4)
    cardMark:SetAlpha(0.18)
    card.beShieldMark = cardMark

    local iconHolder = select(1, BE.UI:CreateFramedIcon(card, icon, 58))
    iconHolder:SetPoint("TOP", 0, -26)

    local t = card:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
    t:SetPoint("TOP", iconHolder, "BOTTOM", 0, -12)
    t:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
    t:SetText(titleText)
    -- 1–2 sizes larger than GameFontNormalLarge for crisp ALL-CAPS labels.
    local fontPath, fontSize, fontFlags = t:GetFont()
    if fontPath and fontSize then
      t:SetFont(fontPath, fontSize + 2, fontFlags)
    end

    local s = card:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
    s:SetPoint("TOP", t, "BOTTOM", 0, -10)
    s:SetWidth(cardW - 24)
    s:SetJustifyH("CENTER")
    s:SetTextColor(INK[1], INK[2], INK[3])
    s:SetText(subtitle)

    BE.UI:WireCardHover(card, BRIGHT)
    card:SetScript("OnClick", onClick)
    return card
  end

  makeModeCard(
    0,
    "Interface\\Icons\\INV_Misc_Key_14",
    "DUNGEONS",
    "Click here to find guildies for\na dungeon run",
    function() M:OpenBoard("dungeon") end
  )
  makeModeCard(
    cardW + gap,
    "Interface\\Icons\\INV_Misc_Map_01",
    "QUESTS",
    "Click here to find guildies for\nzone quests and elites",
    function() M:OpenBoard("quest") end
  )

  -- Compact corner buttons; Officer is officer/GM only (see RefreshHomeFooter).
  local opts = BE.UI:CreateGoldButton(lower, "Options", 80, 22)
  opts:SetPoint("BOTTOMLEFT", 10, 10)
  opts:SetScript("OnClick", function() BE.Options:Open() end)

  local officer = BE.UI:CreateGoldButton(lower, "Officer", 80, 22)
  officer:SetPoint("BOTTOMRIGHT", -10, 10)
  officer:SetScript("OnClick", function() BE.Officer:TogglePanel() end)
  f.officerBtn = officer
  -- Hide until RefreshHomeFooter confirms officer/GM rank.
  officer:Hide()

  homeFrame = f
  M:RefreshHomeFooter()
end

function M:RefreshHomeFooter()
  if homeFrame and homeFrame.officerBtn then
    homeFrame.officerBtn:SetShown(BE:IsOfficer())
  end
end

function M:RefreshHomePosts()
  if not homePostsChild or not homePostsScroll then return end
  if homePostsChild.body then homePostsChild.body:Hide() end
  local body = CreateFrame("Frame", nil, homePostsChild)
  body:SetWidth(290)
  body:SetPoint("TOPLEFT", 0, 0)
  homePostsChild.body = body

  local posts = BE.LFG:ListActivePosts()
  local y = 0
  if #posts == 0 then
    local empty = body:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    empty:SetPoint("TOPLEFT", 4, 0)
    empty:SetWidth(270)
    empty:SetJustifyH("LEFT")
    empty:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
    empty:SetText("No active requests today - be the first!")
    y = -40
  else
    for _, post in ipairs(posts) do
      local row = CreateFrame("Button", nil, body, "BackdropTemplate")
      row:SetSize(280, 36)
      row:SetPoint("TOPLEFT", 0, y)
      BE.UI:ApplyCardBackdrop(row)
      local badge, summary = BE.LFG:FormatPostSummary(post)
      local line = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
      line:SetPoint("LEFT", 8, 0)
      line:SetWidth(260)
      line:SetJustifyH("LEFT")
      line:SetTextColor(INK[1], INK[2], INK[3])
      line:SetText(("%s %s"):format(badge, summary))
      row:SetScript("OnClick", function()
        M:OpenBoard(post.kind == "quest" and "quest" or "dungeon")
      end)
      y = y - 40
    end
  end
  body:SetHeight(math.max(40, -y + 4))
  homePostsChild:SetHeight(body:GetHeight())

  -- Reserve scrollbar gutter only when content actually overflows.
  -- Before first layout GetHeight() can be 0 — never show a bar for an empty list.
  local viewH = homePostsScroll:GetHeight() or 0
  local needScroll = false
  if #posts > 0 then
    if viewH > 1 then
      needScroll = body:GetHeight() > (viewH + 2)
    else
      needScroll = #posts > 3
    end
  end
  homePostsScroll:ClearAllPoints()
  homePostsScroll:SetPoint("TOPLEFT", 8, -28)
  if needScroll then
    homePostsScroll:SetPoint("BOTTOMRIGHT", -28, 8)
  else
    homePostsScroll:SetPoint("BOTTOMRIGHT", -10, 8)
  end
  BE.UI:UpdateScrollBarVisibility(homePostsScroll)
end

---------------------------------------------------------------------------
-- Screen #2 — Request board (dungeons / quests)
---------------------------------------------------------------------------

local boardLeftScroll
local boardLeftChild
local boardRight
local boardBannerTitle
local boardBannerSub
local boardStatusLine
local dungeonWidgets = {}
local questWidgets = {}

function M:EnsureBoard()
  if boardFrame then return end
  local f = BE.UI:CreateGuildFrame("BEHubBoard", FRAME_W, FRAME_H, {
    draggable = true,
    noLogoHeader = true,
    titleBarHeight = 34,
  })
  f.titleBar = BE.UI:CreateTitleBar(f, "Guildie Dungeon Group Finder")

  local back = BE.UI:CreateGoldButton(f, "< Back", 90)
  back:SetPoint("TOPLEFT", 42, -8)
  back:SetScript("OnClick", function() M:OpenHome() end)

  BE.UI:HookScript(f, "OnHide", function()
    BE.UI:ClearEditFocusWithin(f)
  end)
  BE.UI:HookScript(f, "OnShow", function()
    M:RefreshBoard()
  end)

  -- Banner
  local banner = CreateFrame("Frame", nil, f, "BackdropTemplate")
  banner:SetPoint("TOPLEFT", PAD, f.beContentTop - 2)
  banner:SetPoint("TOPRIGHT", -PAD, f.beContentTop - 2)
  banner:SetHeight(72)
  BE.UI:ApplyCardBackdrop(banner)
  local scene = banner:CreateTexture(nil, "BACKGROUND")
  scene:SetTexture("Interface\\AddOns\\BladesEdge\\Textures\\header_scene_512x128.tga")
  scene:SetAllPoints()
  scene:SetVertexColor(0.55, 0.55, 0.55, 0.85)
  local shade = banner:CreateTexture(nil, "ARTWORK")
  BE.UI:SetSolidColor(shade, 0.08, 0.05, 0.02, 0.55)
  shade:SetAllPoints()

  boardBannerTitle = banner:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  boardBannerTitle:SetPoint("TOPLEFT", 14, -10)
  boardBannerTitle:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  boardBannerTitle:SetText("DUNGEON FINDER")

  boardBannerSub = banner:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  boardBannerSub:SetPoint("TOPLEFT", boardBannerTitle, "BOTTOMLEFT", 0, -4)
  boardBannerSub:SetWidth(FRAME_W - 60)
  boardBannerSub:SetJustifyH("LEFT")
  boardBannerSub:SetTextColor(INK[1], INK[2], INK[3])
  boardBannerSub:SetText("WoW: Forever instances for Alliance, with level ranges from the Group Finder.")

  boardStatusLine = banner:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  boardStatusLine:SetPoint("BOTTOMLEFT", 14, 8)
  boardStatusLine:SetTextColor(0.75, 0.68, 0.5)
  boardStatusLine:SetText("")

  -- Left column: active posts
  local left = BE.UI:CreateInsetPanel(f)
  left:SetPoint("TOPLEFT", PAD, f.beContentTop - 82)
  left:SetPoint("BOTTOMLEFT", PAD, PAD)
  left:SetWidth(250)

  local leftHead = left:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  leftHead:SetPoint("TOPLEFT", 10, -8)
  leftHead:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  leftHead:SetText("Active Guild Requests")
  f.leftHead = leftHead

  boardLeftScroll = CreateFrame("ScrollFrame", nil, left, "UIPanelScrollFrameTemplate")
  boardLeftScroll:SetPoint("TOPLEFT", 6, -28)
  boardLeftScroll:SetPoint("BOTTOMRIGHT", -26, 8)
  boardLeftChild = CreateFrame("Frame", nil, boardLeftScroll)
  boardLeftChild:SetWidth(210)
  boardLeftChild:SetHeight(200)
  boardLeftScroll:SetScrollChild(boardLeftChild)

  -- Right panel: request form
  boardRight = BE.UI:CreateInsetPanel(f)
  boardRight:SetPoint("TOPLEFT", left, "TOPRIGHT", 10, 0)
  boardRight:SetPoint("BOTTOMRIGHT", -PAD, PAD)

  M:BuildDungeonForm(boardRight)
  M:BuildQuestForm(boardRight)

  boardFrame = f
end

function M:BuildDungeonForm(parent)
  local wrap = CreateFrame("Frame", nil, parent)
  wrap:SetAllPoints()
  dungeonWidgets.wrap = wrap

  local headIcon = wrap:CreateTexture(nil, "ARTWORK")
  headIcon:SetTexture("Interface\\LFGFrame\\UI-LFG-ICON-ROLES")
  headIcon:SetSize(22, 22)
  headIcon:SetPoint("TOPLEFT", 12, -10)
  if headIcon.SetTexCoord then
    -- eye-ish crop fallback: use a known icon if LFG atlas missing
  end
  headIcon:SetTexture("Interface\\Icons\\Spell_Holy_Silence")

  local head = wrap:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  head:SetPoint("LEFT", headIcon, "RIGHT", 6, 0)
  head:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  head:SetText("Looking For Group")

  -- Roles
  local roleRow = CreateFrame("Frame", nil, wrap)
  roleRow:SetPoint("TOPLEFT", 12, -40)
  roleRow:SetSize(380, 56)
  dungeonWidgets.roleButtons = {}
  for i, r in ipairs(ROLE_DEFS) do
    local btn = CreateFrame("Button", nil, roleRow, "BackdropTemplate")
    btn:SetSize(84, 52)
    btn:SetPoint("TOPLEFT", (i - 1) * 90, 0)
    BE.UI:ApplyCardBackdrop(btn)
    local tex = btn:CreateTexture(nil, "ARTWORK")
    tex:SetTexture(r.icon)
    tex:SetSize(24, 24)
    tex:SetPoint("TOP", 0, -4)
    local lab = btn:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    lab:SetPoint("BOTTOM", 0, 6)
    lab:SetText(r.label)
    lab:SetTextColor(INK[1], INK[2], INK[3])
    btn.beKey = r.key
    btn:SetScript("OnClick", function()
      dungeonForm.roles[r.key] = not dungeonForm.roles[r.key]
      ensureDefaultRoles()
      M:RefreshRoleButtons()
    end)
    dungeonWidgets.roleButtons[r.key] = btn
  end

  local showAll = CreateFrame("CheckButton", nil, wrap, "UICheckButtonTemplate")
  showAll:SetPoint("TOPLEFT", 8, -100)
  showAll:SetChecked(dungeonForm.showAll)
  showAll:SetScript("OnClick", function(self)
    dungeonForm.showAll = self:GetChecked() and true or false
    M:RefreshDungeonChecklist()
  end)
  local showLab = wrap:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  showLab:SetPoint("LEFT", showAll, "RIGHT", 2, 0)
  showLab:SetTextColor(INK[1], INK[2], INK[3])
  showLab:SetText("Show All Level Ranges")
  dungeonWidgets.showAll = showAll

  local listFrame = BE.UI:CreateInsetPanel(wrap)
  listFrame:SetPoint("TOPLEFT", 10, -132)
  listFrame:SetPoint("TOPRIGHT", -10, -132)
  listFrame:SetHeight(180)
  local listScroll = CreateFrame("ScrollFrame", nil, listFrame, "UIPanelScrollFrameTemplate")
  listScroll:SetPoint("TOPLEFT", 4, -4)
  listScroll:SetPoint("BOTTOMRIGHT", -24, 4)
  local listChild = CreateFrame("Frame", nil, listScroll)
  listChild:SetWidth(340)
  listChild:SetHeight(160)
  listScroll:SetScrollChild(listChild)
  dungeonWidgets.listChild = listChild

  -- Experience
  local expLab = wrap:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  expLab:SetPoint("TOPLEFT", 14, -322)
  expLab:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
  expLab:SetText("Experience / vibe (optional)")

  local expBtn = BE.UI:CreateGoldButton(wrap, EXPERIENCE_OPTIONS[1], 280)
  expBtn:SetPoint("TOPLEFT", 12, -340)
  expBtn:SetScript("OnClick", function()
    dungeonForm.experience = dungeonForm.experience % #EXPERIENCE_OPTIONS + 1
    expBtn:SetText(EXPERIENCE_OPTIONS[dungeonForm.experience])
  end)
  dungeonWidgets.expBtn = expBtn

  local noteLab = wrap:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  noteLab:SetPoint("TOPLEFT", 14, -374)
  noteLab:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
  noteLab:SetText("Notes (optional)")

  local noteBox = CreateFrame("EditBox", nil, wrap, "InputBoxTemplate")
  BE.UI:ConfigureEditBox(noteBox)
  noteBox:SetSize(360, 22)
  noteBox:SetPoint("TOPLEFT", 16, -392)
  noteBox:SetMaxLetters(100)
  noteBox:SetText(dungeonForm.note or "")
  noteBox:SetScript("OnTextChanged", function(self)
    dungeonForm.note = self:GetText() or ""
  end)
  dungeonWidgets.noteBox = noteBox

  local request = BE.UI:CreateGoldButton(wrap, "Request", 120)
  request:SetPoint("BOTTOMRIGHT", -14, 14)
  request:SetScript("OnClick", function()
    M:SubmitDungeonRequest()
  end)
end

function M:BuildQuestForm(parent)
  local wrap = CreateFrame("Frame", nil, parent)
  wrap:SetAllPoints()
  wrap:Hide()
  questWidgets.wrap = wrap

  local head = wrap:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  head:SetPoint("TOPLEFT", 14, -12)
  head:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  head:SetText("Looking For Quest Group")

  local zoneLab = wrap:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  zoneLab:SetPoint("TOPLEFT", 14, -44)
  zoneLab:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
  zoneLab:SetText("Zone")

  local zoneBtn = BE.UI:CreateGoldButton(wrap, "Zone", 300)
  zoneBtn:SetPoint("TOPLEFT", 12, -62)
  zoneBtn:SetScript("OnClick", function()
    questForm.zoneIndex = questForm.zoneIndex % #BE_QUEST_ZONES + 1
    local z = BE_QUEST_ZONES[questForm.zoneIndex]
    zoneBtn:SetText(("%s (%d-%d)"):format(z.name, z.minLevel, z.maxLevel))
    questForm.minLevel = z.minLevel
    questForm.maxLevel = z.maxLevel
    if questWidgets.minBox then questWidgets.minBox:SetText(tostring(questForm.minLevel)) end
    if questWidgets.maxBox then questWidgets.maxBox:SetText(tostring(questForm.maxLevel)) end
  end)
  questWidgets.zoneBtn = zoneBtn

  local prevZone = BE.UI:CreateGoldButton(wrap, "<", 28)
  prevZone:SetPoint("LEFT", zoneBtn, "RIGHT", 6, 0)
  prevZone:SetScript("OnClick", function()
    questForm.zoneIndex = questForm.zoneIndex - 1
    if questForm.zoneIndex < 1 then questForm.zoneIndex = #BE_QUEST_ZONES end
    local z = BE_QUEST_ZONES[questForm.zoneIndex]
    zoneBtn:SetText(("%s (%d-%d)"):format(z.name, z.minLevel, z.maxLevel))
    questForm.minLevel = z.minLevel
    questForm.maxLevel = z.maxLevel
    if questWidgets.minBox then questWidgets.minBox:SetText(tostring(questForm.minLevel)) end
    if questWidgets.maxBox then questWidgets.maxBox:SetText(tostring(questForm.maxLevel)) end
  end)

  local lvlLab = wrap:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  lvlLab:SetPoint("TOPLEFT", 14, -100)
  lvlLab:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
  lvlLab:SetText("Level range")

  local minBox = CreateFrame("EditBox", nil, wrap, "InputBoxTemplate")
  BE.UI:ConfigureEditBox(minBox)
  minBox:SetSize(50, 22)
  minBox:SetPoint("TOPLEFT", 16, -118)
  minBox:SetNumeric(true)
  minBox:SetMaxLetters(2)
  minBox:SetScript("OnTextChanged", function(self)
    questForm.minLevel = tonumber(self:GetText()) or questForm.minLevel
  end)
  questWidgets.minBox = minBox

  local dash = wrap:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  dash:SetPoint("LEFT", minBox, "RIGHT", 6, 0)
  dash:SetText("-")

  local maxBox = CreateFrame("EditBox", nil, wrap, "InputBoxTemplate")
  BE.UI:ConfigureEditBox(maxBox)
  maxBox:SetSize(50, 22)
  maxBox:SetPoint("LEFT", dash, "RIGHT", 6, 0)
  maxBox:SetNumeric(true)
  maxBox:SetMaxLetters(2)
  maxBox:SetScript("OnTextChanged", function(self)
    questForm.maxLevel = tonumber(self:GetText()) or questForm.maxLevel
  end)
  questWidgets.maxBox = maxBox

  local goalLab = wrap:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  goalLab:SetPoint("TOPLEFT", 14, -156)
  goalLab:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
  goalLab:SetText("Quest / goal")

  local goalBox = CreateFrame("EditBox", nil, wrap, "InputBoxTemplate")
  BE.UI:ConfigureEditBox(goalBox)
  goalBox:SetSize(360, 22)
  goalBox:SetPoint("TOPLEFT", 16, -174)
  goalBox:SetMaxLetters(120)
  goalBox:SetScript("OnTextChanged", function(self)
    questForm.goal = self:GetText() or ""
  end)
  questWidgets.goalBox = goalBox

  local noteLab = wrap:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  noteLab:SetPoint("TOPLEFT", 14, -214)
  noteLab:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
  noteLab:SetText("More details (optional)")

  local noteBox = CreateFrame("EditBox", nil, wrap, "InputBoxTemplate")
  BE.UI:ConfigureEditBox(noteBox)
  noteBox:SetSize(360, 22)
  noteBox:SetPoint("TOPLEFT", 16, -232)
  noteBox:SetMaxLetters(100)
  noteBox:SetScript("OnTextChanged", function(self)
    questForm.note = self:GetText() or ""
  end)
  questWidgets.noteBox = noteBox

  local tip = wrap:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  tip:SetPoint("TOPLEFT", 14, -270)
  tip:SetWidth(360)
  tip:SetJustifyH("LEFT")
  tip:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
  tip:SetText('Example: "Kill the elites in Redridge" or "Need help with The Defias Brotherhood."')

  local request = BE.UI:CreateGoldButton(wrap, "Request", 120)
  request:SetPoint("BOTTOMRIGHT", -14, 14)
  request:SetScript("OnClick", function()
    M:SubmitQuestRequest()
  end)
end

function M:RefreshRoleButtons()
  for key, btn in pairs(dungeonWidgets.roleButtons or {}) do
    local on = dungeonForm.roles[key]
    if on then
      btn:SetBackdropBorderColor(READY[1], READY[2], READY[3], 1)
    else
      btn:SetBackdropBorderColor(GOLD[1], GOLD[2], GOLD[3], 1)
    end
  end
end

function M:RefreshDungeonChecklist()
  local child = dungeonWidgets.listChild
  if not child then return end
  if child.body then child.body:Hide() end
  local body = CreateFrame("Frame", nil, child)
  body:SetWidth(330)
  body:SetPoint("TOPLEFT", 0, 0)
  child.body = body

  local level = playerLevel()
  local y = 0
  local list = {}
  for _, d in ipairs(BE_DUNGEONS or {}) do
    if d.availableNow then
      local inRange = BE_LevelFit.isYourLevelDungeon(d, level)
        or (level >= (d.recMin or 0) and level <= (d.recMax or 60) + 5)
      if dungeonForm.showAll or inRange then
        list[#list + 1] = d
      end
    end
  end
  table.sort(list, function(a, b) return (a.recMin or 0) < (b.recMin or 0) end)

  if #list == 0 then
    local empty = body:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    empty:SetPoint("TOPLEFT", 4, 0)
    empty:SetWidth(300)
    empty:SetJustifyH("LEFT")
    empty:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
    empty:SetText("No dungeons in range - enable Show All Level Ranges.")
    y = -24
  end

  for _, d in ipairs(list) do
    local row = CreateFrame("Frame", nil, body)
    row:SetSize(320, 22)
    row:SetPoint("TOPLEFT", 0, y)
    local cb = CreateFrame("CheckButton", nil, row, "UICheckButtonTemplate")
    cb:SetPoint("LEFT", 0, 0)
    cb:SetChecked(dungeonForm.selected[d.id] == true)
    cb:SetScript("OnClick", function(self)
      dungeonForm.selected[d.id] = self:GetChecked() and true or false
    end)
    local name = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    name:SetPoint("LEFT", cb, "RIGHT", 2, 0)
    name:SetWidth(200)
    name:SetJustifyH("LEFT")
    name:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
    name:SetText(d.name)
    local rng = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    rng:SetPoint("RIGHT", -4, 0)
    rng:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
    rng:SetText(("(%d-%d)"):format(d.recMin or 0, d.recMax or 0))
    y = y - 24
  end

  body:SetHeight(math.max(40, -y + 4))
  child:SetHeight(body:GetHeight())
end

function M:RefreshBoardPosts()
  if not boardLeftChild then return end
  if boardLeftChild.body then boardLeftChild.body:Hide() end
  local body = CreateFrame("Frame", nil, boardLeftChild)
  body:SetWidth(200)
  body:SetPoint("TOPLEFT", 0, 0)
  boardLeftChild.body = body

  local posts = BE.LFG:ListActivePosts(boardMode)
  local y = 0
  if #posts == 0 then
    local empty = body:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    empty:SetPoint("TOPLEFT", 4, -4)
    empty:SetWidth(190)
    empty:SetJustifyH("LEFT")
    empty:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
    empty:SetText("No active requests today - be the first!")
    y = -48
  else
    for _, post in ipairs(posts) do
      local card = CreateFrame("Frame", nil, body, "BackdropTemplate")
      card:SetWidth(196)
      card:SetPoint("TOPLEFT", 0, y)
      BE.UI:ApplyCardBackdrop(card)

      local badge, summary = BE.LFG:FormatPostSummary(post)
      local title = card:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
      title:SetPoint("TOPLEFT", 6, -6)
      title:SetWidth(184)
      title:SetJustifyH("LEFT")
      title:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
      title:SetText(("%s  %s"):format(post.poster or "?", ageText(post.postedAt)))

      local detail = card:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
      detail:SetPoint("TOPLEFT", title, "BOTTOMLEFT", 0, -2)
      detail:SetWidth(184)
      detail:SetJustifyH("LEFT")
      detail:SetTextColor(INK[1], INK[2], INK[3])
      local lines = summary
      if post.roles and #post.roles > 0 then
        lines = lines .. "\nRoles: " .. table.concat(post.roles, ", ")
      elseif post.role then
        lines = lines .. "\nRole: " .. tostring(post.role):upper()
      end
      if post.experience and post.experience ~= "" and post.experience ~= EXPERIENCE_OPTIONS[1] then
        lines = lines .. "\n" .. post.experience
      end
      if post.note and post.note ~= "" then
        lines = lines .. "\n" .. post.note
      end
      detail:SetText(lines)

      local btn
      if post.isMine then
        btn = BE.UI:CreateGoldButton(card, "Cancel Post", 100)
        btn:SetScript("OnClick", function()
          BE.LFG:CancelMine(post.id)
          M:Refresh()
        end)
      else
        btn = BE.UI:CreateGoldButton(card, "Join / Whisper", 110)
        btn:SetScript("OnClick", function()
          local name = playerName()
          BE.LFG:SendInterest(post.id, name, post.poster, post)
        end)
      end
      btn:SetPoint("BOTTOMLEFT", 6, 6)

      local h = math.max(78, 28 + detail:GetStringHeight() + 28)
      card:SetHeight(h)
      y = y - h - 8
    end
  end
  body:SetHeight(math.max(60, -y + 4))
  boardLeftChild:SetHeight(body:GetHeight())
end

function M:RefreshBoard()
  if not boardFrame then return end
  local isDungeon = boardMode == "dungeon"
  if boardFrame.titleBar and boardFrame.titleBar.title then
    boardFrame.titleBar.title:SetText(
      isDungeon and "Guildie Dungeon Group Finder" or "Guildie Quest Group Finder"
    )
  end
  if boardBannerTitle then
    boardBannerTitle:SetText(isDungeon and "DUNGEON FINDER" or "QUEST GROUP FINDER")
  end
  if boardBannerSub then
    if isDungeon then
      boardBannerSub:SetText("WoW: Forever instances for Alliance, with level ranges from the Group Finder.")
    else
      boardBannerSub:SetText("Pick a zone and goal - guildies in range (or higher) get an alert.")
    end
  end
  if boardStatusLine then
    boardStatusLine:SetText(
      ("SHOWING FOR  %s  (LEVEL %d)"):format(playerName():upper(), playerLevel())
    )
  end
  if boardFrame.leftHead then
    boardFrame.leftHead:SetText(isDungeon and "Active Guild Requests" or "Active Quest Requests")
  end

  if dungeonWidgets.wrap then dungeonWidgets.wrap:SetShown(isDungeon) end
  if questWidgets.wrap then questWidgets.wrap:SetShown(not isDungeon) end

  if isDungeon then
    M:RefreshRoleButtons()
    M:RefreshDungeonChecklist()
    if dungeonWidgets.expBtn then
      dungeonWidgets.expBtn:SetText(EXPERIENCE_OPTIONS[dungeonForm.experience] or EXPERIENCE_OPTIONS[1])
    end
    if dungeonWidgets.noteBox then
      dungeonWidgets.noteBox:SetText(dungeonForm.note or "")
    end
    if dungeonWidgets.showAll then
      dungeonWidgets.showAll:SetChecked(dungeonForm.showAll)
    end
  else
    initQuestZoneDefaults()
    local z = BE_QUEST_ZONES[questForm.zoneIndex]
    if questWidgets.zoneBtn and z then
      questWidgets.zoneBtn:SetText(("%s (%d-%d)"):format(z.name, z.minLevel, z.maxLevel))
    end
    if questWidgets.minBox then questWidgets.minBox:SetText(tostring(questForm.minLevel)) end
    if questWidgets.maxBox then questWidgets.maxBox:SetText(tostring(questForm.maxLevel)) end
    if questWidgets.goalBox then questWidgets.goalBox:SetText(questForm.goal or "") end
    if questWidgets.noteBox then questWidgets.noteBox:SetText(questForm.note or "") end
  end

  M:RefreshBoardPosts()
end

function M:SubmitDungeonRequest()
  ensureDefaultRoles()
  local dungeons = selectedDungeonList()
  if #dungeons == 0 then
    BE:Print("Select at least one dungeon.")
    return
  end
  local roles = rolesList()
  local experience = EXPERIENCE_OPTIONS[dungeonForm.experience] or EXPERIENCE_OPTIONS[1]
  BE.LFG:PostDungeonRequest({
    dungeons = dungeons,
    roles = roles,
    experience = experience,
    note = dungeonForm.note or "",
  })
  dungeonForm.selected = {}
  dungeonForm.note = ""
  M:Refresh()
end

function M:SubmitQuestRequest()
  initQuestZoneDefaults()
  local z = BE_QUEST_ZONES[questForm.zoneIndex]
  if not z then
    BE:Print("Pick a zone for your quest group.")
    return
  end
  local goal = (questForm.goal or ""):gsub("^%s+", ""):gsub("%s+$", "")
  if goal == "" then
    BE:Print("Add a short quest / goal description.")
    return
  end
  local minL = math.max(1, math.min(60, tonumber(questForm.minLevel) or z.minLevel))
  local maxL = math.max(minL, math.min(60, tonumber(questForm.maxLevel) or z.maxLevel))
  BE.LFG:PostQuestRequest({
    zone = z.name,
    minLevel = minL,
    maxLevel = maxL,
    goal = goal,
    note = questForm.note or "",
  })
  questForm.goal = ""
  questForm.note = ""
  M:Refresh()
end

---------------------------------------------------------------------------
-- Public API
---------------------------------------------------------------------------

function M:OpenHome()
  if not BE:IsActive() then
    BE:Print("The Blades Edge Hub is for guild members only.")
    return
  end
  self:EnsureHome()
  if boardFrame then boardFrame:Hide() end
  self:RefreshHomePosts()
  self:RefreshHomeFooter()
  homeFrame:Show()
end

function M:OpenBoard(mode)
  if not BE:IsActive() then
    BE:Print("The Blades Edge Hub is for guild members only.")
    return
  end
  boardMode = (mode == "quest") and "quest" or "dungeon"
  self:EnsureBoard()
  if homeFrame then homeFrame:Hide() end
  self:RefreshBoard()
  boardFrame:Show()
end

function M:Open(startView)
  if startView == "lfg" or startView == "dungeon" or startView == "dungeon_pick" or startView == "dungeon_post" then
    self:OpenBoard("dungeon")
  elseif startView == "quest" then
    self:OpenBoard("quest")
  else
    self:OpenHome()
  end
end

function M:Toggle()
  if (homeFrame and homeFrame:IsShown()) or (boardFrame and boardFrame:IsShown()) then
    if homeFrame then homeFrame:Hide() end
    if boardFrame then boardFrame:Hide() end
  else
    self:OpenHome()
  end
end

function M:Refresh()
  if homeFrame and homeFrame:IsShown() then
    self:RefreshHomePosts()
    self:RefreshHomeFooter()
  end
  if boardFrame and boardFrame:IsShown() then
    self:RefreshBoard()
  end
end
