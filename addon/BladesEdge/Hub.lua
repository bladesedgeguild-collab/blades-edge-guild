BE = BE or {}
BE.Hub = {}
local M = BE.Hub

-- Larger shared window so Screen #1 and Screen #2 stay equal when switching.
-- v0.5.6: room for dungeon cards grid + tall Request beside Notes.
local FRAME_W = 1040
local FRAME_H = 720
local PAD = 14
local GOLD = BE_COLOR_GOLD
local INK = BE_COLOR_INK
local MUTED = { 0.54, 0.48, 0.35 }
local READY = BE_COLOR_READY
local BRIGHT = { 0.96, 0.78, 0.30 }
local WARN = { 0.95, 0.45, 0.28 }
local TEX = "Interface\\AddOns\\BladesEdge\\Textures\\"

local homeFrame
local boardFrame
local boardMode = "dungeon" -- dungeon | quest
local experienceMenu

local dungeonForm = {
  roles = { tank = false, healer = false, dps = false, lead = false },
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
  { key = "tank", label = "Tank", icon = "Interface\\Icons\\Ability_Defend",
    fill = { 0.14, 0.32, 0.52, 0.98 } },
  { key = "healer", label = "Healer", icon = "Interface\\Icons\\Spell_Holy_FlashHeal",
    fill = { 0.12, 0.40, 0.22, 0.98 } },
  { key = "dps", label = "DPS", icon = "Interface\\Icons\\Ability_MeleeDamage",
    fill = { 0.48, 0.18, 0.12, 0.98 } },
  { key = "lead", label = "Can Lead", icon = "Interface\\Icons\\Ability_TownWatch",
    fill = { 0.42, 0.30, 0.10, 0.98 } },
}
local ROLE_IDLE_FILL = { 0.12, 0.08, 0.04, 0.96 }

---------------------------------------------------------------------------
-- Helpers
---------------------------------------------------------------------------

local function playerLevel()
  return UnitLevel("player") or 1
end

local function playerName()
  return UnitName("player") or "?"
end

-- Forever characters are first + last. Prefer the full roster name (GUID match)
-- so SHOWING FOR never drops the surname when UnitName returns only the first.
local function playerFullName()
  local name = UnitName("player")
  if not name or name == "" then return "?" end
  local plain = (Ambiguate and Ambiguate(name, "none")) or name
  if plain:find("%s") then
    return plain
  end
  local myGuid = UnitGUID and UnitGUID("player")
  if IsInGuild and IsInGuild() and GetNumGuildMembers then
    local n = GetNumGuildMembers() or 0
    local lower = plain:lower()
    local uniqueMatch, matchCount = nil, 0
    for i = 1, n do
      local rosterName, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, guid = GetGuildRosterInfo(i)
      if rosterName then
        local rPlain = (Ambiguate and Ambiguate(rosterName, "none")) or rosterName
        if myGuid and guid and guid == myGuid then
          return rPlain
        end
        local first = rPlain:match("^([^%s]+)")
        if first and first:lower() == lower and rPlain:find("%s") then
          matchCount = matchCount + 1
          uniqueMatch = rPlain
        end
      end
    end
    if matchCount == 1 and uniqueMatch then
      return uniqueMatch
    end
  end
  return plain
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

local function resetDungeonRoles()
  dungeonForm.roles = { tank = false, healer = false, dps = false, lead = false }
end

-- Tank / Healer / DPS required; Can Lead is optional and never satisfies alone.
local function hasCombatRole()
  return dungeonForm.roles.tank or dungeonForm.roles.healer or dungeonForm.roles.dps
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

local function closeExperienceMenu()
  if experienceMenu then
    experienceMenu:Hide()
    if experienceMenu.beCatcher then experienceMenu.beCatcher:Hide() end
  end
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
  BE.UI:AttachPanelTrims(f, 12)

  BE.UI:HookScript(f, "OnHide", function()
    BE.UI:ClearEditFocusWithin(f)
  end)
  BE.UI:HookScript(f, "OnShow", function()
    M:RefreshHomePosts()
    M:RefreshHomeFooter()
  end)

  -- Top section: logo/intro (left) + soft Active Guild Requests (right)
  local topH = 268
  local top = CreateFrame("Frame", nil, f)
  top:SetPoint("TOPLEFT", PAD + 2, f.beContentTop - 2)
  top:SetPoint("TOPRIGHT", -(PAD + 2), f.beContentTop - 2)
  top:SetHeight(topH)
  f.top = top

  -- Wide enough that the hard-broken intro stays on exactly two lines under a larger logo.
  local leftW = 400
  local left = CreateFrame("Frame", nil, top)
  left:SetPoint("TOPLEFT", 6, 0)
  left:SetPoint("BOTTOMLEFT", 6, 18)
  left:SetWidth(leftW)

  local h = BE_HEADER_LOGO
  -- Natural aspect via HeaderLogoSize — larger, unsquished Blades Edge logo.
  local logoW, logoH = BE.UI:HeaderLogoSize(360)
  local logo = left:CreateTexture(nil, "ARTWORK")
  logo:SetTexture(TEX .. h.file)
  logo:SetTexCoord(h.u0, h.u1, h.v0, h.v1)
  logo:SetSize(logoW, logoH)
  -- Lowered ~5px so the logo sits level with / just under Active Guild Requests top border.
  logo:SetPoint("TOPLEFT", left, "TOPLEFT", 8, -5)

  -- Explicit 2-line break after "to" — centered under the logo.
  local intro = left:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  intro:SetPoint("TOP", logo, "BOTTOM", 0, -14)
  intro:SetWidth(leftW - 24)
  intro:SetJustifyH("CENTER")
  intro:SetTextColor(INK[1], INK[2], INK[3])
  intro:SetText("Use this tool to find guildies of Blades Edge to\ngroup up with for a DUNGEON or a QUEST.")

  local right = BE.UI:CreateSoftInset(top)
  -- Top edges level with the logo row (logo itself is nudged down 5px inside left).
  right:SetPoint("TOPLEFT", left, "TOPRIGHT", 12, 0)
  right:SetPoint("BOTTOMRIGHT", top, "BOTTOMRIGHT", -4, 20)
  f.postsPanel = right
  BE.UI:AttachPanelTrims(right, 5)

  -- Flat-tilted shield watermark (no perspective warp), leaning right (subtle).
  -- ARTWORK -2 is within Classic/Forever legal range [-8, 7]; sits behind heading/posts.
  local postsMark = right:CreateTexture(nil, "ARTWORK", nil, -2)
  postsMark:SetTexture(TEX .. "shield_bg_lean_right.tga")
  postsMark:SetSize(220, 220)
  postsMark:SetPoint("BOTTOMRIGHT", right, "BOTTOMRIGHT", -2, 4)
  postsMark:SetAlpha(0.12)
  f.postsShieldMark = postsMark

  local postsHead = right:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  postsHead:SetPoint("TOPLEFT", 16, -14)
  postsHead:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  postsHead:SetText("Active Guild Requests")

  -- Named scroll frame so the scrollbar can be hidden when content fits.
  homePostsScroll = CreateFrame("ScrollFrame", "BEHubHomePostsScroll", right, "UIPanelScrollFrameTemplate")
  homePostsScroll:SetPoint("TOPLEFT", 8, -36)
  homePostsScroll:SetPoint("BOTTOMRIGHT", -12, 8)
  homePostsChild = CreateFrame("Frame", nil, homePostsScroll)
  homePostsChild:SetWidth(360)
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

  -- Warm gold divider ornament between top identity and lower card deck
  local div = f:CreateTexture(nil, "ARTWORK")
  BE.UI:SetSolidColor(div, GOLD[1], GOLD[2], GOLD[3], 0.55)
  div:SetHeight(1)
  div:SetPoint("TOPLEFT", PAD + 16, f.beContentTop - topH - 6)
  div:SetPoint("TOPRIGHT", -(PAD + 16), f.beContentTop - topH - 6)
  local divDot = f:CreateTexture(nil, "OVERLAY")
  BE.UI:SetSolidColor(divDot, GOLD[1], GOLD[2], GOLD[3], 0.75)
  divDot:SetSize(5, 5)
  divDot:SetPoint("CENTER", div, "CENTER", 0, 0)

  -- Lower Professions-style framed panel wrapping cards + footer buttons
  local lower = BE.UI:CreateInsetPanel(f)
  lower:SetPoint("TOPLEFT", PAD, f.beContentTop - topH - 14)
  lower:SetPoint("BOTTOMRIGHT", -PAD, PAD)
  f.lower = lower
  BE.UI:AttachPanelTrims(lower, 6)

  -- No center shield flourish behind the mode buttons (button crests stay).

  -- v0.5.6: scale mode buttons + all interior assets to fill the larger lower panel.
  local cardW = 360
  local cardH = 320
  local gap = 32
  local cardsTotal = cardW * 2 + gap
  local lowerInnerW = FRAME_W - PAD * 2
  local cardsLeft = (lowerInnerW - cardsTotal) / 2
  local cardsY = -22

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

    -- Keep the shield crest watermark inside each mode button (scaled up with the card).
    local cardMark = card:CreateTexture(nil, "ARTWORK", nil, -2)
    cardMark:SetTexture(TEX .. "shield_bg.tga")
    cardMark:SetSize(210, 210)
    cardMark:SetPoint("CENTER", card, "CENTER", 0, -6)
    cardMark:SetAlpha(0.18)
    card.beShieldMark = cardMark

    local iconHolder = select(1, BE.UI:CreateFramedIcon(card, icon, 78))
    iconHolder:SetPoint("TOP", 0, -32)

    local t = card:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
    t:SetPoint("TOP", iconHolder, "BOTTOM", 0, -14)
    t:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
    t:SetText(titleText)
    -- Larger ALL-CAPS labels to match the bigger cards.
    local fontPath, fontSize, fontFlags = t:GetFont()
    if fontPath and fontSize then
      t:SetFont(fontPath, fontSize + 5, fontFlags)
    end

    local s = card:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
    s:SetPoint("TOP", t, "BOTTOM", 0, -12)
    s:SetWidth(cardW - 36)
    s:SetJustifyH("CENTER")
    s:SetTextColor(INK[1], INK[2], INK[3])
    s:SetText(subtitle)
    local sPath, sSize, sFlags = s:GetFont()
    if sPath and sSize then
      s:SetFont(sPath, sSize + 1, sFlags)
    end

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
  body:SetWidth(350)
  body:SetPoint("TOPLEFT", 0, 0)
  homePostsChild.body = body

  local posts = BE.LFG:ListActivePosts()
  local y = 0
  if #posts == 0 then
    local empty = body:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    empty:SetPoint("TOPLEFT", 4, 0)
    empty:SetWidth(330)
    empty:SetJustifyH("LEFT")
    empty:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
    empty:SetText("No active requests today - be the first!")
    y = -40
  else
    for _, post in ipairs(posts) do
      local row = CreateFrame("Button", nil, body, "BackdropTemplate")
      row:SetSize(340, 36)
      row:SetPoint("TOPLEFT", 0, y)
      BE.UI:ApplyCardBackdrop(row)
      local badge, summary = BE.LFG:FormatPostSummary(post)
      local line = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
      line:SetPoint("LEFT", 8, 0)
      line:SetWidth(320)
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
  homePostsScroll:SetPoint("TOPLEFT", 8, -36)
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
  -- Drag bar starts AFTER the Back button so it cannot steal clicks.
  -- Medallion is ~100px; Back sits cleanly to its right.
  f.titleBar = BE.UI:CreateTitleBar(f, "Guildie Dungeon Group Finder", {
    dragInsetLeft = 230,
  })
  BE.UI:AttachPanelTrims(f, 12)

  -- Larger Back, high FrameLevel, clear of 2x medallion + title-bar hit-rect.
  local back = BE.UI:CreateGoldButton(f, "< Back", 118, 34)
  back:SetPoint("TOPLEFT", 100, -6)
  back:SetFrameLevel((f.titleBar:GetFrameLevel() or 1) + 40)
  back:EnableMouse(true)
  if back.beLabel then
    local bPath, bSize, bFlags = back.beLabel:GetFont()
    if bPath and bSize then
      back.beLabel:SetFont(bPath, bSize + 3, bFlags)
    end
  end
  back:SetScript("OnClick", function()
    closeExperienceMenu()
    M:OpenHome()
  end)
  f.backBtn = back

  BE.UI:HookScript(f, "OnHide", function()
    BE.UI:ClearEditFocusWithin(f)
    closeExperienceMenu()
  end)
  BE.UI:HookScript(f, "OnShow", function()
    M:RefreshBoard()
  end)

  -- Tall dawn-highlands banner (alliance-dawn-highlands.webp -> dungeon_banner.tga)
  local bannerH = 132
  local banner = CreateFrame("Frame", nil, f, "BackdropTemplate")
  banner:SetPoint("TOPLEFT", PAD, f.beContentTop - 2)
  banner:SetPoint("TOPRIGHT", -PAD, f.beContentTop - 2)
  banner:SetHeight(bannerH)
  BE.UI:ApplyCardBackdrop(banner)
  f.banner = banner

  local scene = banner:CreateTexture(nil, "BACKGROUND", nil, -1)
  scene:SetTexture(TEX .. "dungeon_banner.tga")
  scene:SetAllPoints()
  -- Uncompressed 1024x256 strip with solid alpha; full brightness like the site.
  scene:SetTexCoord(0, 1, 0, 1)
  scene:SetVertexColor(1, 1, 1, 1)
  -- Gentle left scrim only: fade HORIZONTAL to 0 so sunrise/tower stay vivid.
  -- No opaque box / no harsh vertical seam.
  local shadeL = banner:CreateTexture(nil, "ARTWORK", nil, 1)
  shadeL:SetTexture("Interface\\Buttons\\WHITE8X8")
  shadeL:SetPoint("TOPLEFT", 0, 0)
  shadeL:SetPoint("BOTTOMLEFT", 0, 0)
  shadeL:SetWidth(math.floor((FRAME_W - PAD * 2) * 0.48))
  if shadeL.SetGradientAlpha then
    shadeL:SetGradientAlpha("HORIZONTAL", 0.05, 0.03, 0.01, 0.72, 0.05, 0.03, 0.01, 0)
  else
    BE.UI:SetSolidColor(shadeL, 0.05, 0.03, 0.01, 0.35)
  end
  local shadeB = banner:CreateTexture(nil, "ARTWORK", nil, 1)
  shadeB:SetTexture("Interface\\Buttons\\WHITE8X8")
  shadeB:SetPoint("BOTTOMLEFT", 0, 0)
  shadeB:SetPoint("BOTTOMRIGHT", 0, 0)
  shadeB:SetHeight(28)
  if shadeB.SetGradientAlpha then
    shadeB:SetGradientAlpha("VERTICAL", 0.04, 0.02, 0.01, 0.55, 0.04, 0.02, 0.01, 0)
  else
    BE.UI:SetSolidColor(shadeB, 0.04, 0.02, 0.01, 0.28)
  end

  boardBannerTitle = banner:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  boardBannerTitle:SetPoint("TOPLEFT", 16, -14)
  boardBannerTitle:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  boardBannerTitle:SetText("DUNGEON FINDER")
  local tPath, tSize, tFlags = boardBannerTitle:GetFont()
  if tPath and tSize then
    boardBannerTitle:SetFont(tPath, tSize + 2, tFlags)
  end

  boardBannerSub = banner:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  boardBannerSub:SetPoint("TOPLEFT", boardBannerTitle, "BOTTOMLEFT", 0, -6)
  boardBannerSub:SetWidth(FRAME_W - 80)
  boardBannerSub:SetJustifyH("LEFT")
  boardBannerSub:SetTextColor(INK[1], INK[2], INK[3])
  boardBannerSub:SetText("WoW: Forever instances for Alliance, with level ranges from the Group Finder.")

  -- Sleek inset strip for SHOWING FOR (website-style pill/bar).
  local statusStrip = CreateFrame("Frame", nil, banner, "BackdropTemplate")
  statusStrip:SetPoint("BOTTOMLEFT", 10, 8)
  statusStrip:SetPoint("BOTTOMRIGHT", -10, 8)
  statusStrip:SetHeight(22)
  statusStrip:SetBackdrop({
    bgFile = "Interface\\Buttons\\WHITE8X8",
    edgeFile = "Interface\\Tooltips\\UI-Tooltip-Border",
    tile = true,
    tileSize = 8,
    edgeSize = 10,
    insets = { left = 2, right = 2, top = 2, bottom = 2 },
  })
  statusStrip:SetBackdropColor(0.06, 0.04, 0.02, 0.72)
  statusStrip:SetBackdropBorderColor(GOLD[1], GOLD[2], GOLD[3], 0.55)
  boardStatusLine = statusStrip:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  boardStatusLine:SetPoint("LEFT", 10, 0)
  boardStatusLine:SetTextColor(0.86, 0.78, 0.55)
  boardStatusLine:SetText("")
  f.statusStrip = statusStrip

  local contentTop = f.beContentTop - bannerH - 10

  -- Left column: active posts
  local leftW = 260
  local left = BE.UI:CreateInsetPanel(f)
  left:SetPoint("TOPLEFT", PAD, contentTop)
  left:SetPoint("BOTTOMLEFT", PAD, PAD)
  left:SetWidth(leftW)
  f.leftPanel = left
  BE.UI:AttachPanelTrims(left, 5)

  -- Flat-tilted shield watermark (no warp), leaning bottom-LEFT (Screen #2).
  local leftMark = left:CreateTexture(nil, "ARTWORK", nil, -2)
  leftMark:SetTexture(TEX .. "shield_bg_lean_left.tga")
  leftMark:SetSize(210, 210)
  leftMark:SetPoint("BOTTOMLEFT", left, "BOTTOMLEFT", -4, 2)
  leftMark:SetAlpha(0.12)
  f.leftShieldMark = leftMark

  local leftHead = left:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  leftHead:SetPoint("TOPLEFT", 16, -14)
  leftHead:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  leftHead:SetText("Active Guild Requests")
  f.leftHead = leftHead

  boardLeftScroll = CreateFrame("ScrollFrame", nil, left, "UIPanelScrollFrameTemplate")
  boardLeftScroll:SetPoint("TOPLEFT", 6, -36)
  boardLeftScroll:SetPoint("BOTTOMRIGHT", -26, 8)
  boardLeftChild = CreateFrame("Frame", nil, boardLeftScroll)
  boardLeftChild:SetWidth(240)
  boardLeftChild:SetHeight(200)
  boardLeftScroll:SetScrollChild(boardLeftChild)

  -- Right panel: request form
  boardRight = BE.UI:CreateInsetPanel(f)
  boardRight:SetPoint("TOPLEFT", left, "TOPRIGHT", 10, 0)
  boardRight:SetPoint("BOTTOMRIGHT", -PAD, PAD)
  BE.UI:AttachPanelTrims(boardRight, 5)

  M:BuildDungeonForm(boardRight)
  M:BuildQuestForm(boardRight)

  boardFrame = f
end

-- Shared filter for checklist + cards (level-aware).
-- Always show best / underleveled (door open). Locked + grayed need Show All.
local function dungeonPickerList(level)
  local list = {}
  for _, d in ipairs(BE_DUNGEONS or {}) do
    if d.availableNow then
      local section = BE_LevelFit.hubSection(d, level)
      if dungeonForm.showAll or section == "best" or section == "underleveled" then
        list[#list + 1] = d
      end
    end
  end
  table.sort(list, function(a, b) return (a.recMin or 0) < (b.recMin or 0) end)
  return list
end

local function truncateAscii(text, maxLen)
  text = tostring(text or "")
  if #text <= maxLen then return text end
  return text:sub(1, math.max(1, maxLen - 3)) .. "..."
end

local function dungeonCompFooter(d)
  local tank = d.tank or 1
  local healer = d.healer or 1
  local dps = d.dps or 3
  local dur = d.durationMinutes
  if dur and dur > 0 then
    return ("%dT %dH %dD  ~%dm"):format(tank, healer, dps, dur)
  end
  return ("%dT %dH %dD"):format(tank, healer, dps)
end

function M:ToggleDungeonSelected(id, forceOn)
  if not id or not BE_DUNGEON_BY_ID[id] then return end
  local d = BE_DUNGEON_BY_ID[id]
  local level = playerLevel()
  local section = BE_LevelFit.hubSection(d, level)
  local lockedOrGray = (section == "locked" or section == "grayed")
  if lockedOrGray and not dungeonForm.showAll then
    -- Grayed/locked cards only selectable when Show All is on.
    return
  end
  if forceOn == true then
    dungeonForm.selected[id] = true
  elseif forceOn == false then
    dungeonForm.selected[id] = nil
  else
    if dungeonForm.selected[id] then
      dungeonForm.selected[id] = nil
    else
      dungeonForm.selected[id] = true
    end
  end
  M:RefreshDungeonChecklist()
  M:RefreshDungeonCards()
end

function M:BuildDungeonForm(parent)
  local wrap = CreateFrame("Frame", nil, parent)
  wrap:SetAllPoints()
  dungeonWidgets.wrap = wrap

  local headIcon = wrap:CreateTexture(nil, "ARTWORK")
  headIcon:SetTexture("Interface\\Icons\\Spell_Holy_Silence")
  headIcon:SetSize(22, 22)
  headIcon:SetPoint("TOPLEFT", 12, -10)

  local head = wrap:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  head:SetPoint("LEFT", headIcon, "RIGHT", 6, 0)
  head:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  head:SetText("Looking For Group")

  local roleHint = wrap:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  roleHint:SetPoint("LEFT", head, "RIGHT", 10, 0)
  roleHint:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
  roleHint:SetText("Select at least one role (Can Lead is optional)")
  dungeonWidgets.roleHint = roleHint

  -- Roles: larger, evenly spaced, fill-color when selected; start unselected.
  local roleRow = CreateFrame("Frame", nil, wrap)
  roleRow:SetPoint("TOPLEFT", 12, -36)
  roleRow:SetPoint("TOPRIGHT", -12, -36)
  roleRow:SetHeight(64)
  dungeonWidgets.roleButtons = {}

  local roleCount = #ROLE_DEFS
  local roleW, roleH = 132, 60
  local approxInner = FRAME_W - PAD * 2 - 260 - 10 - 24
  local gap = math.max(8, (approxInner - roleW * roleCount) / math.max(1, roleCount - 1))

  for i, r in ipairs(ROLE_DEFS) do
    local btn = CreateFrame("Button", nil, roleRow, "BackdropTemplate")
    btn:SetSize(roleW, roleH)
    btn:SetPoint("TOPLEFT", (i - 1) * (roleW + gap), 0)
    BE.UI:ApplyCardBackdrop(btn)
    btn:SetBackdropColor(ROLE_IDLE_FILL[1], ROLE_IDLE_FILL[2], ROLE_IDLE_FILL[3], ROLE_IDLE_FILL[4])
    local tex = btn:CreateTexture(nil, "ARTWORK")
    tex:SetTexture(r.icon)
    tex:SetSize(24, 24)
    tex:SetPoint("TOP", 0, -8)
    local lab = btn:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
    lab:SetPoint("BOTTOM", 0, 6)
    lab:SetText(r.label)
    lab:SetTextColor(INK[1], INK[2], INK[3])
    btn.beKey = r.key
    btn.beFill = r.fill
    btn.beLab = lab
    btn:SetScript("OnClick", function()
      dungeonForm.roles[r.key] = not dungeonForm.roles[r.key]
      M:RefreshRoleButtons()
      if dungeonWidgets.roleWarn then dungeonWidgets.roleWarn:Hide() end
    end)
    dungeonWidgets.roleButtons[r.key] = btn
  end

  local roleWarn = wrap:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  roleWarn:SetPoint("TOPLEFT", roleRow, "BOTTOMLEFT", 2, -2)
  roleWarn:SetTextColor(WARN[1], WARN[2], WARN[3])
  roleWarn:SetText("Please select at least one role: Tank, Healer, or DPS.")
  roleWarn:Hide()
  dungeonWidgets.roleWarn = roleWarn

  local showAll = CreateFrame("CheckButton", nil, wrap, "UICheckButtonTemplate")
  showAll:SetPoint("TOPLEFT", 8, -108)
  showAll:SetChecked(dungeonForm.showAll)
  showAll:SetScript("OnClick", function(self)
    dungeonForm.showAll = self:GetChecked() and true or false
    M:RefreshDungeonChecklist()
    M:RefreshDungeonCards()
  end)
  local showLab = wrap:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  showLab:SetPoint("LEFT", showAll, "RIGHT", 2, 0)
  showLab:SetTextColor(INK[1], INK[2], INK[3])
  showLab:SetText("Show All Level Ranges")
  dungeonWidgets.showAll = showAll

  -- Mid area: compact checklist (left) + interactive dungeon cards grid (right).
  local midTop = -138
  local midBottom = 148 -- reserve for experience + notes + request

  local listFrame = BE.UI:CreateInsetPanel(wrap)
  listFrame:SetPoint("TOPLEFT", 10, midTop)
  listFrame:SetPoint("BOTTOMLEFT", 10, midBottom)
  listFrame:SetWidth(210)
  listFrame:SetBackdropColor(0.07, 0.045, 0.018, 0.98)
  listFrame:SetBackdropBorderColor(0.42, 0.30, 0.14, 0.85)
  dungeonWidgets.listFrame = listFrame

  local listHead = listFrame:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  listHead:SetPoint("TOPLEFT", 8, -8)
  listHead:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  listHead:SetText("Dungeon Checklist")

  local listScroll = CreateFrame("ScrollFrame", "BEHubDungeonListScroll", listFrame, "UIPanelScrollFrameTemplate")
  listScroll:SetPoint("TOPLEFT", 4, -24)
  listScroll:SetPoint("BOTTOMRIGHT", -24, 4)
  local listChild = CreateFrame("Frame", nil, listScroll)
  listChild:SetWidth(178)
  listChild:SetHeight(160)
  listScroll:SetScrollChild(listChild)
  dungeonWidgets.listChild = listChild
  dungeonWidgets.listScroll = listScroll

  local cardsFrame = BE.UI:CreateInsetPanel(wrap)
  cardsFrame:SetPoint("TOPLEFT", listFrame, "TOPRIGHT", 8, 0)
  cardsFrame:SetPoint("BOTTOMRIGHT", -10, midBottom)
  cardsFrame:SetBackdropColor(0.06, 0.04, 0.016, 0.96)
  cardsFrame:SetBackdropBorderColor(0.42, 0.30, 0.14, 0.85)
  dungeonWidgets.cardsFrame = cardsFrame

  local cardsHead = cardsFrame:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  cardsHead:SetPoint("TOPLEFT", 10, -8)
  cardsHead:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  cardsHead:SetText("Dungeon Cards  |  green = best for your level")

  local cardsScroll = CreateFrame("ScrollFrame", "BEHubDungeonCardsScroll", cardsFrame, "UIPanelScrollFrameTemplate")
  cardsScroll:SetPoint("TOPLEFT", 6, -24)
  cardsScroll:SetPoint("BOTTOMRIGHT", -26, 6)
  local cardsChild = CreateFrame("Frame", nil, cardsScroll)
  cardsChild:SetWidth(480)
  cardsChild:SetHeight(200)
  cardsScroll:SetScrollChild(cardsChild)
  dungeonWidgets.cardsChild = cardsChild
  dungeonWidgets.cardsScroll = cardsScroll

  -- Experience / vibe dropdown
  local expLab = wrap:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  expLab:SetPoint("BOTTOMLEFT", 14, 118)
  expLab:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
  expLab:SetText("Experience / vibe (optional) - Click to choose")

  local expBtn = CreateFrame("Button", nil, wrap, "BackdropTemplate")
  expBtn:SetHeight(28)
  expBtn:SetPoint("BOTTOMLEFT", 12, 88)
  expBtn:SetPoint("BOTTOMRIGHT", -12, 88)
  BE.UI:ApplyPanelBackdrop(expBtn)
  expBtn:SetBackdropColor(0.14, 0.10, 0.05, 1)
  local expValue = expBtn:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  expValue:SetPoint("LEFT", 10, 0)
  expValue:SetTextColor(INK[1], INK[2], INK[3])
  expValue:SetText(EXPERIENCE_OPTIONS[1])
  local expAffordance = expBtn:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  expAffordance:SetPoint("RIGHT", -10, 0)
  expAffordance:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  expAffordance:SetText("Click to change  [v]")
  expBtn.beValue = expValue
  expBtn:SetScript("OnEnter", function(self)
    self:SetBackdropBorderColor(1, 0.85, 0.35, 1)
  end)
  expBtn:SetScript("OnLeave", function(self)
    self:SetBackdropBorderColor(GOLD[1], GOLD[2], GOLD[3], 1)
  end)
  expBtn:SetScript("OnClick", function()
    M:ToggleExperienceMenu(expBtn)
  end)
  dungeonWidgets.expBtn = expBtn

  -- Notes (left column) + Request (right, 2x tall) with a clean 14px gap.
  local noteLab = wrap:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  noteLab:SetPoint("BOTTOMLEFT", 14, 70)
  noteLab:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
  noteLab:SetText("Notes (optional)")

  local requestW = 270
  local requestH = 88
  local noteGap = 14

  local noteHolder, noteBox = BE.UI:CreateNotesBox(
    wrap,
    200,
    requestH,
    "Add dungeon notes, start time, or gear/quest goals..."
  )
  noteHolder:SetPoint("BOTTOMLEFT", 12, 12)
  noteHolder:SetPoint("BOTTOMRIGHT", wrap, "BOTTOMRIGHT", -(requestW + noteGap + 12), 12)
  noteHolder:SetHeight(requestH)
  noteHolder.beOnTextChanged = function(self)
    dungeonForm.note = self:GetText() or ""
  end
  noteBox:SetText(dungeonForm.note or "")
  dungeonWidgets.noteBox = noteBox
  dungeonWidgets.noteHolder = noteHolder

  local request = BE.UI:CreatePrimaryButton(wrap, "Request", requestW, requestH)
  request:SetPoint("BOTTOMRIGHT", -12, 12)
  request:SetScript("OnClick", function()
    M:SubmitDungeonRequest()
  end)
  dungeonWidgets.requestBtn = request
end

function M:ToggleExperienceMenu(anchor)
  if experienceMenu and experienceMenu:IsShown() and experienceMenu.beAnchor == anchor then
    closeExperienceMenu()
    return
  end
  if not experienceMenu then
    local catcher = CreateFrame("Button", "BEHubExperienceCatcher", UIParent)
    catcher:SetFrameStrata("DIALOG")
    catcher:SetFrameLevel(190)
    catcher:SetAllPoints(UIParent)
    catcher:EnableMouse(true)
    catcher:Hide()
    catcher:SetScript("OnClick", function() closeExperienceMenu() end)
    catcher:SetScript("OnMouseUp", function() closeExperienceMenu() end)

    experienceMenu = CreateFrame("Frame", "BEHubExperienceMenu", UIParent, "BackdropTemplate")
    experienceMenu:SetFrameStrata("TOOLTIP")
    experienceMenu:SetFrameLevel(200)
    experienceMenu:SetBackdrop({
      bgFile = "Interface\\Buttons\\WHITE8X8",
      edgeFile = "Interface\\Tooltips\\UI-Tooltip-Border",
      tile = true,
      tileSize = 16,
      edgeSize = 14,
      insets = { left = 4, right = 4, top = 4, bottom = 4 },
    })
    experienceMenu:SetBackdropColor(0.10, 0.07, 0.03, 0.98)
    experienceMenu:SetBackdropBorderColor(GOLD[1], GOLD[2], GOLD[3], 1)
    experienceMenu:EnableMouse(true)
    experienceMenu:Hide()
    experienceMenu.beCatcher = catcher
    experienceMenu.rows = {}
    for i, label in ipairs(EXPERIENCE_OPTIONS) do
      local row = CreateFrame("Button", nil, experienceMenu)
      row:SetHeight(26)
      row:SetPoint("TOPLEFT", 6, -6 - (i - 1) * 28)
      row:SetPoint("TOPRIGHT", -6, -6 - (i - 1) * 28)
      local hi = row:CreateTexture(nil, "BACKGROUND")
      BE.UI:SetSolidColor(hi, 0.28, 0.20, 0.08, 0)
      hi:SetAllPoints()
      row.beHi = hi
      local txt = row:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
      txt:SetPoint("LEFT", 8, 0)
      txt:SetTextColor(INK[1], INK[2], INK[3])
      txt:SetText(label)
      local mark = row:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
      mark:SetPoint("RIGHT", -8, 0)
      mark:SetTextColor(READY[1], READY[2], READY[3])
      mark:SetText("")
      row.beText = txt
      row.beMark = mark
      row.beIndex = i
      row:SetScript("OnEnter", function(self)
        BE.UI:SetSolidColor(self.beHi, 0.28, 0.20, 0.08, 0.95)
      end)
      row:SetScript("OnLeave", function(self)
        BE.UI:SetSolidColor(self.beHi, 0.28, 0.20, 0.08, 0)
      end)
      row:SetScript("OnClick", function(self)
        dungeonForm.experience = self.beIndex
        if dungeonWidgets.expBtn and dungeonWidgets.expBtn.beValue then
          dungeonWidgets.expBtn.beValue:SetText(EXPERIENCE_OPTIONS[self.beIndex])
        end
        closeExperienceMenu()
      end)
      experienceMenu.rows[i] = row
    end
    experienceMenu:SetHeight(12 + #EXPERIENCE_OPTIONS * 28)
  end

  experienceMenu.beAnchor = anchor
  experienceMenu:ClearAllPoints()
  experienceMenu:SetWidth(math.max(280, (anchor:GetWidth() or 280) + 4))
  experienceMenu:SetPoint("TOPLEFT", anchor, "BOTTOMLEFT", 0, -2)
  for i, row in ipairs(experienceMenu.rows) do
    local on = (i == dungeonForm.experience)
    row.beMark:SetText(on and "*" or "")
    if on then
      row.beText:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
    else
      row.beText:SetTextColor(INK[1], INK[2], INK[3])
    end
  end
  if experienceMenu.beCatcher then
    experienceMenu.beCatcher:Show()
  end
  experienceMenu:Show()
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
      local fill = btn.beFill or { READY[1], READY[2], READY[3], 0.95 }
      btn:SetBackdropColor(fill[1], fill[2], fill[3], fill[4] or 1)
      btn:SetBackdropBorderColor(1, 0.90, 0.45, 1)
      if btn.beLab then btn.beLab:SetTextColor(1, 0.96, 0.85) end
    else
      btn:SetBackdropColor(ROLE_IDLE_FILL[1], ROLE_IDLE_FILL[2], ROLE_IDLE_FILL[3], ROLE_IDLE_FILL[4])
      btn:SetBackdropBorderColor(GOLD[1], GOLD[2], GOLD[3], 1)
      if btn.beLab then btn.beLab:SetTextColor(INK[1], INK[2], INK[3]) end
    end
  end
end

function M:RefreshDungeonChecklist()
  local child = dungeonWidgets.listChild
  if not child then return end
  if child.body then child.body:Hide() end
  local body = CreateFrame("Frame", nil, child)
  body:SetWidth(170)
  body:SetPoint("TOPLEFT", 0, 0)
  child.body = body

  local level = playerLevel()
  local y = 0
  local list = dungeonPickerList(level)

  if #list == 0 then
    local empty = body:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    empty:SetPoint("TOPLEFT", 2, 0)
    empty:SetWidth(160)
    empty:SetJustifyH("LEFT")
    empty:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
    empty:SetText("No dungeons in range - enable Show All Level Ranges.")
    y = -36
  end

  for _, d in ipairs(list) do
    local row = CreateFrame("Frame", nil, body)
    row:SetSize(168, 36)
    row:SetPoint("TOPLEFT", 0, y)
    local cb = CreateFrame("CheckButton", nil, row, "UICheckButtonTemplate")
    cb:SetPoint("TOPLEFT", 0, 2)
    cb:SetChecked(dungeonForm.selected[d.id] == true)
    local dungeonId = d.id
    cb:SetScript("OnClick", function(self)
      dungeonForm.selected[dungeonId] = self:GetChecked() and true or false
      M:RefreshDungeonCards()
    end)
    local name = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    name:SetPoint("TOPLEFT", cb, "TOPRIGHT", 0, -2)
    name:SetWidth(130)
    name:SetJustifyH("LEFT")
    local section = BE_LevelFit.hubSection(d, level)
    if section == "locked" or section == "grayed" then
      name:SetTextColor(0.55, 0.50, 0.42)
    else
      name:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
    end
    name:SetText(truncateAscii(d.name, 22))
    local rng = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    rng:SetPoint("TOPLEFT", name, "BOTTOMLEFT", 0, -1)
    rng:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
    rng:SetText(("(%d-%d)"):format(d.recMin or 0, d.recMax or 0))
    y = y - 38
  end

  body:SetHeight(math.max(40, -y + 4))
  child:SetHeight(body:GetHeight())
  BE.UI:UpdateScrollBarVisibility(dungeonWidgets.listScroll)
end

-- Website-style interactive dungeon cards (two-way synced with checklist).
local CARD_GOLD_BG = { 0.86, 0.68, 0.22, 0.98 }
local CARD_GOLD_BORDER = { 0.96, 0.82, 0.28, 1 }
local CARD_INK_DARK = { 0.12, 0.08, 0.04 }
local CARD_MUTED_DARK = { 0.28, 0.20, 0.10 }
local CARD_BEST_BORDER = { 0.10, 1.0, 0.43, 1 } -- emerald / portal green
local CARD_PLAY_BG = { 0.14, 0.09, 0.04, 0.98 }
local CARD_PLAY_BORDER = { 0.62, 0.45, 0.18, 1 }
local CARD_GRAY_BG = { 0.09, 0.08, 0.07, 0.92 }
local CARD_GRAY_BORDER = { 0.38, 0.36, 0.32, 0.85 }
local CARD_GRAY_TEXT = { 0.55, 0.52, 0.46 }

local function applyDungeonCardStyle(card, d, level, selected)
  local fit = BE_LevelFit.levelFit(d, level)
  local section = BE_LevelFit.hubSection(d, level)
  local pill = BE_LevelFit.levelFitLabel(fit, d)

  if selected then
    card:SetBackdropColor(CARD_GOLD_BG[1], CARD_GOLD_BG[2], CARD_GOLD_BG[3], CARD_GOLD_BG[4])
    card:SetBackdropBorderColor(CARD_GOLD_BORDER[1], CARD_GOLD_BORDER[2], CARD_GOLD_BORDER[3], 1)
    card.beZone:SetTextColor(CARD_MUTED_DARK[1], CARD_MUTED_DARK[2], CARD_MUTED_DARK[3])
    card.beName:SetTextColor(CARD_INK_DARK[1], CARD_INK_DARK[2], CARD_INK_DARK[3])
    card.beLevels:SetTextColor(CARD_MUTED_DARK[1], CARD_MUTED_DARK[2], CARD_MUTED_DARK[3])
    card.beSummary:SetTextColor(CARD_INK_DARK[1], CARD_INK_DARK[2], CARD_INK_DARK[3])
    card.beFooter:SetTextColor(CARD_MUTED_DARK[1], CARD_MUTED_DARK[2], CARD_MUTED_DARK[3])
    if card.bePill then
      if pill then
        card.bePill:SetText(truncateAscii(pill, 34))
        card.bePill:SetTextColor(0.35, 0.22, 0.05)
        card.bePillBg:Show()
        BE.UI:SetSolidColor(card.bePillBg, 0.95, 0.88, 0.55, 0.95)
        card.bePill:Show()
      else
        card.bePill:Hide()
        card.bePillBg:Hide()
      end
    end
    return
  end

  if section == "best" then
    card:SetBackdropColor(CARD_PLAY_BG[1], CARD_PLAY_BG[2], CARD_PLAY_BG[3], CARD_PLAY_BG[4])
    card:SetBackdropBorderColor(CARD_BEST_BORDER[1], CARD_BEST_BORDER[2], CARD_BEST_BORDER[3], 1)
    card.beZone:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
    card.beName:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
    card.beLevels:SetTextColor(INK[1], INK[2], INK[3])
    card.beSummary:SetTextColor(INK[1], INK[2], INK[3])
    card.beFooter:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
  elseif section == "underleveled" then
    card:SetBackdropColor(CARD_PLAY_BG[1], CARD_PLAY_BG[2], CARD_PLAY_BG[3], CARD_PLAY_BG[4])
    card:SetBackdropBorderColor(CARD_PLAY_BORDER[1], CARD_PLAY_BORDER[2], CARD_PLAY_BORDER[3], 1)
    card.beZone:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
    card.beName:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
    card.beLevels:SetTextColor(INK[1], INK[2], INK[3])
    card.beSummary:SetTextColor(INK[1], INK[2], INK[3])
    card.beFooter:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
  else
    card:SetBackdropColor(CARD_GRAY_BG[1], CARD_GRAY_BG[2], CARD_GRAY_BG[3], CARD_GRAY_BG[4])
    card:SetBackdropBorderColor(CARD_GRAY_BORDER[1], CARD_GRAY_BORDER[2], CARD_GRAY_BORDER[3], CARD_GRAY_BORDER[4])
    card.beZone:SetTextColor(CARD_GRAY_TEXT[1], CARD_GRAY_TEXT[2], CARD_GRAY_TEXT[3])
    card.beName:SetTextColor(CARD_GRAY_TEXT[1], CARD_GRAY_TEXT[2], CARD_GRAY_TEXT[3])
    card.beLevels:SetTextColor(CARD_GRAY_TEXT[1], CARD_GRAY_TEXT[2], CARD_GRAY_TEXT[3])
    card.beSummary:SetTextColor(CARD_GRAY_TEXT[1], CARD_GRAY_TEXT[2], CARD_GRAY_TEXT[3])
    card.beFooter:SetTextColor(CARD_GRAY_TEXT[1], CARD_GRAY_TEXT[2], CARD_GRAY_TEXT[3])
  end

  if card.bePill then
    if pill then
      card.bePill:SetText(truncateAscii(pill, 34))
      card.bePill:Show()
      card.bePillBg:Show()
      if fit == "underleveled" then
        BE.UI:SetSolidColor(card.bePillBg, 0.55, 0.36, 0.10, 0.92)
        card.bePill:SetTextColor(0.98, 0.88, 0.55)
      else
        BE.UI:SetSolidColor(card.bePillBg, 0.22, 0.20, 0.16, 0.92)
        card.bePill:SetTextColor(CARD_GRAY_TEXT[1], CARD_GRAY_TEXT[2], CARD_GRAY_TEXT[3])
      end
    else
      card.bePill:Hide()
      card.bePillBg:Hide()
    end
  end
end

function M:RefreshDungeonCards()
  local child = dungeonWidgets.cardsChild
  if not child then return end
  if child.body then child.body:Hide() end

  local scrollW = 480
  if dungeonWidgets.cardsScroll and dungeonWidgets.cardsScroll.GetWidth then
    local w = dungeonWidgets.cardsScroll:GetWidth()
    if w and w > 40 then scrollW = math.floor(w) end
  end
  child:SetWidth(scrollW)

  local body = CreateFrame("Frame", nil, child)
  body:SetWidth(scrollW)
  body:SetPoint("TOPLEFT", 0, 0)
  child.body = body

  local level = playerLevel()
  local list = dungeonPickerList(level)
  local cols = 2
  local gap = 8
  local cardW = math.floor((scrollW - gap * (cols - 1) - 4) / cols)
  local cardH = 118
  local y = 0

  if #list == 0 then
    local empty = body:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    empty:SetPoint("TOPLEFT", 6, -4)
    empty:SetWidth(scrollW - 12)
    empty:SetJustifyH("LEFT")
    empty:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
    empty:SetText("No dungeon cards in range - enable Show All Level Ranges.")
    body:SetHeight(40)
    child:SetHeight(40)
    BE.UI:UpdateScrollBarVisibility(dungeonWidgets.cardsScroll)
    return
  end

  for i, d in ipairs(list) do
    local col = (i - 1) % cols
    local row = math.floor((i - 1) / cols)
    local x = col * (cardW + gap)
    local yy = -(row * (cardH + gap))

    local card = CreateFrame("Button", nil, body, "BackdropTemplate")
    card:SetSize(cardW, cardH)
    card:SetPoint("TOPLEFT", x, yy)
    BE.UI:ApplyCardBackdrop(card)
    card.beDungeonId = d.id

    local zone = card:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    zone:SetPoint("TOPLEFT", 8, -6)
    zone:SetPoint("TOPRIGHT", -8, -6)
    zone:SetJustifyH("LEFT")
    zone:SetText(truncateAscii(
      string.upper((d.continent or "") .. " - " .. (d.zone or "")),
      42
    ))
    card.beZone = zone

    local name = card:CreateFontString(nil, "OVERLAY", "GameFontNormal")
    name:SetPoint("TOPLEFT", zone, "BOTTOMLEFT", 0, -2)
    name:SetPoint("TOPRIGHT", -8, 0)
    name:SetJustifyH("LEFT")
    name:SetText(truncateAscii(string.upper(d.name or ""), 34))
    card.beName = name

    local levels = card:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    levels:SetPoint("TOPLEFT", name, "BOTTOMLEFT", 0, -2)
    levels:SetJustifyH("LEFT")
    levels:SetText(("LEVEL %d-%d  |  [%d-PLAYER]"):format(
      d.recMin or 0, d.recMax or 0, d.maxPlayers or 5
    ))
    card.beLevels = levels

    local summary = card:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    summary:SetPoint("TOPLEFT", levels, "BOTTOMLEFT", 0, -3)
    summary:SetPoint("TOPRIGHT", -8, 0)
    summary:SetJustifyH("LEFT")
    summary:SetText(truncateAscii(d.summary or "", 78))
    card.beSummary = summary

    local footer = card:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    footer:SetPoint("BOTTOMLEFT", 8, 8)
    footer:SetJustifyH("LEFT")
    footer:SetText(dungeonCompFooter(d))
    card.beFooter = footer

    local pillBg = card:CreateTexture(nil, "ARTWORK", nil, 1)
    pillBg:SetPoint("BOTTOMRIGHT", -8, 6)
    pillBg:SetSize(148, 14)
    pillBg:Hide()
    card.bePillBg = pillBg

    local pill = card:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    pill:SetPoint("CENTER", pillBg, "CENTER", 0, 0)
    pill:SetJustifyH("CENTER")
    pill:Hide()
    card.bePill = pill

    local selected = dungeonForm.selected[d.id] == true
    applyDungeonCardStyle(card, d, level, selected)

    local dungeonId = d.id
    card:SetScript("OnClick", function()
      M:ToggleDungeonSelected(dungeonId)
    end)
    card:SetScript("OnEnter", function(self)
      if not dungeonForm.selected[self.beDungeonId] then
        self:SetBackdropBorderColor(1, 0.88, 0.40, 1)
      end
    end)
    card:SetScript("OnLeave", function(self)
      applyDungeonCardStyle(self, BE_DUNGEON_BY_ID[self.beDungeonId], playerLevel(),
        dungeonForm.selected[self.beDungeonId] == true)
    end)

    y = math.min(y, yy - cardH)
  end

  body:SetHeight(math.max(40, -y + 8))
  child:SetHeight(body:GetHeight())
  BE.UI:UpdateScrollBarVisibility(dungeonWidgets.cardsScroll)
end

function M:RefreshBoardPosts()
  if not boardLeftChild then return end
  if boardLeftChild.body then boardLeftChild.body:Hide() end
  local body = CreateFrame("Frame", nil, boardLeftChild)
  body:SetWidth(230)
  body:SetPoint("TOPLEFT", 0, 0)
  boardLeftChild.body = body

  local posts = BE.LFG:ListActivePosts(boardMode)
  local y = 0
  if #posts == 0 then
    local empty = body:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    empty:SetPoint("TOPLEFT", 4, -4)
    empty:SetWidth(220)
    empty:SetJustifyH("LEFT")
    empty:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
    empty:SetText("No active requests today - be the first!")
    y = -48
  else
    for _, post in ipairs(posts) do
      local card = CreateFrame("Frame", nil, body, "BackdropTemplate")
      card:SetWidth(226)
      card:SetPoint("TOPLEFT", 0, y)
      BE.UI:ApplyCardBackdrop(card)

      local badge, summary = BE.LFG:FormatPostSummary(post)
      local title = card:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
      title:SetPoint("TOPLEFT", 6, -6)
      title:SetWidth(214)
      title:SetJustifyH("LEFT")
      title:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
      title:SetText(("%s  %s"):format(post.poster or "?", ageText(post.postedAt)))

      local detail = card:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
      detail:SetPoint("TOPLEFT", title, "BOTTOMLEFT", 0, -2)
      detail:SetWidth(214)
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
      ("SHOWING FOR  %s  (LEVEL %d)"):format(playerFullName():upper(), playerLevel())
    )
  end
  if boardFrame.leftHead then
    boardFrame.leftHead:SetText(isDungeon and "Active Guild Requests" or "Active Quest Requests")
  end

  if dungeonWidgets.wrap then dungeonWidgets.wrap:SetShown(isDungeon) end
  if questWidgets.wrap then questWidgets.wrap:SetShown(not isDungeon) end
  closeExperienceMenu()

  if isDungeon then
    M:RefreshRoleButtons()
    M:RefreshDungeonChecklist()
    M:RefreshDungeonCards()
    if dungeonWidgets.expBtn and dungeonWidgets.expBtn.beValue then
      dungeonWidgets.expBtn.beValue:SetText(
        EXPERIENCE_OPTIONS[dungeonForm.experience] or EXPERIENCE_OPTIONS[1]
      )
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
  if not hasCombatRole() then
    if dungeonWidgets.roleWarn then dungeonWidgets.roleWarn:Show() end
    BE:Print("Please select at least one role: Tank, Healer, or DPS.")
    return
  end
  if dungeonWidgets.roleWarn then dungeonWidgets.roleWarn:Hide() end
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
  resetDungeonRoles()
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
  closeExperienceMenu()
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
  if boardMode == "dungeon" then
    -- Roles start unselected every time the Dungeons screen opens.
    resetDungeonRoles()
    if dungeonWidgets.roleWarn then dungeonWidgets.roleWarn:Hide() end
  end
  closeExperienceMenu()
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
    closeExperienceMenu()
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
