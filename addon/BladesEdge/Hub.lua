BE = BE or {}
BE.Hub = {}
local M = BE.Hub

-- Larger shared window so Screen #1 and Screen #2 stay equal when switching.
local FRAME_W = 920
local FRAME_H = 680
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
-- Screen #1 - Starting Hub
---------------------------------------------------------------------------

local homePostsScroll
local homePostsChild

function M:EnsureHome()
  if homeFrame then return end
  -- Build into a local first. Only publish `homeFrame` after the full layout
  -- succeeds - otherwise a mid-build Lua error leaves a permanent empty shell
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
  local leftW = 360
  local left = CreateFrame("Frame", nil, top)
  left:SetPoint("TOPLEFT", 6, 0)
  left:SetPoint("BOTTOMLEFT", 6, 18)
  left:SetWidth(leftW)

  local h = BE_HEADER_LOGO
  -- Natural aspect via HeaderLogoSize. Width leaves ~18px between the logo's
  -- right edge and the Active Guild Requests panel (leftW 360 + 12 gap - 40 inset).
  local logoW, logoH = BE.UI:HeaderLogoSize(314)
  local logo = left:CreateTexture(nil, "ARTWORK")
  logo:SetTexture(TEX .. h.file)
  logo:SetTexCoord(h.u0, h.u1, h.v0, h.v1)
  logo:SetSize(logoW, logoH)
  -- Clear of the 84px corner medallion (circle bottom-right at +56,-56).
  -- left is at frame (22, beContentTop-2); +40,-14 -> logo top-left ~ (62, -50).
  logo:SetPoint("TOPLEFT", left, "TOPLEFT", 40, -14)

  -- Explicit 2-line break after "to" - never orphan a short last line.
  local intro = left:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  intro:SetPoint("TOP", logo, "BOTTOM", 0, -14)
  intro:SetPoint("LEFT", left, "LEFT", 4, 0)
  intro:SetPoint("RIGHT", left, "RIGHT", -4, 0)
  intro:SetWidth(leftW - 12)
  intro:SetJustifyH("CENTER")
  intro:SetTextColor(INK[1], INK[2], INK[3])
  intro:SetText("Use this tool to find guildies of Blades Edge to\ngroup up with for a DUNGEON or a QUEST.")

  local right = BE.UI:CreateSoftInset(top)
  -- Top edges level with the logo (both anchored to the same top row).
  right:SetPoint("TOPLEFT", left, "TOPRIGHT", 12, 0)
  right:SetPoint("BOTTOMRIGHT", top, "BOTTOMRIGHT", -4, 20)
  f.postsPanel = right
  BE.UI:AttachPanelTrims(right, 5)

  -- Clean flat-tilted shield watermark (~14 deg right), no perspective warp.
  -- ARTWORK -2 is within Classic/Forever legal range [-8, 7]; sits behind heading/posts.
  local postsMark = right:CreateTexture(nil, "ARTWORK", nil, -2)
  postsMark:SetTexture(TEX .. "shield_bg_lean_right.tga")
  postsMark:SetSize(188, 188)
  postsMark:SetPoint("BOTTOMRIGHT", right, "BOTTOMRIGHT", -2, 4)
  postsMark:SetAlpha(0.11)
  f.postsShieldMark = postsMark

  local postsHead = right:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  postsHead:SetPoint("TOPLEFT", 14, -12)
  postsHead:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  postsHead:SetText("Active Guild Requests")

  -- Named scroll frame so the scrollbar can be hidden when content fits.
  homePostsScroll = CreateFrame("ScrollFrame", "BEHubHomePostsScroll", right, "UIPanelScrollFrameTemplate")
  homePostsScroll:SetPoint("TOPLEFT", 8, -32)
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

  -- Mode buttons: 35px narrower on the left AND right of each card (70px total),
  -- still centered as a pair in the lower panel. 22px center gap.
  local cardW = 341
  local cardH = 262
  local gap = 22
  local cardsTotal = cardW * 2 + gap
  local lowerInnerW = FRAME_W - PAD * 2
  local cardsLeft = (lowerInnerW - cardsTotal) / 2
  local cardsY = -24

  -- Warm leather/bronze fill - clearly a button, not the flat panel.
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

    -- Larger shield crest watermark filling the taller card surface.
    local cardMark = card:CreateTexture(nil, "ARTWORK", nil, -2)
    cardMark:SetTexture(TEX .. "shield_bg.tga")
    cardMark:SetSize(210, 210)
    -- Keep the watermark aligned behind the interior art after the 25px drop.
    cardMark:SetPoint("CENTER", card, "CENTER", 0, -31)
    cardMark:SetAlpha(0.17)
    card.beShieldMark = cardMark

    local iconHolder = select(1, BE.UI:CreateFramedIcon(card, icon, 72))
    -- Icon, header, and subheader all sit 25px lower than the previous layout.
    iconHolder:SetPoint("TOP", 0, -57)

    local t = card:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
    t:SetPoint("TOP", iconHolder, "BOTTOM", 0, -14)
    t:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
    t:SetText(titleText)
    -- Noticeably larger ALL-CAPS labels on the expanded cards.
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
  -- Before first layout GetHeight() can be 0 - never show a bar for an empty list.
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
-- Screen #2 - Request board (dungeons / quests)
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
  -- Medallion to x=56; Back at 72..182; dragInsetLeft 192 keeps the hit-rect clear.
  f.titleBar = BE.UI:CreateTitleBar(f, "Guildie Dungeon Group Finder", {
    dragInsetLeft = 192,
  })
  BE.UI:AttachPanelTrims(f, 12)

  -- Larger Back, high FrameLevel, clear of medallion + title-bar hit-rect.
  -- Root cause of unclickable Back: titleBar EnableMouse(true) spanned the full
  -- top strip (TOPLEFT 14) and covered the Back hit area.
  local back = BE.UI:CreateGoldButton(f, "< Back", 110, 32)
  -- 10px lower than the previous -6 so it sits clear of the top chrome.
  back:SetPoint("TOPLEFT", 72, -16)
  back:SetFrameLevel((f.titleBar:GetFrameLevel() or 1) + 40)
  back:EnableMouse(true)
  -- Slightly larger label so "< Back" reads cleanly inside the 110x32 hit box.
  if back.beLabel then
    back.beLabel:SetFontObject(GameFontNormalLarge)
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

  -- Tall dawn-highlands banner (alliance-dawn-highlands.webp -> dungeon_banner.tga).
  -- +40px height, expanded upward so the extra art is Draste's head/cape/sky.
  -- User approved the banner butting the title/chrome frames; Back, title,
  -- medallion, and close X stay on higher frame levels.
  local bannerH = 150
  local bannerTop = f.beContentTop - 14 + 40
  local banner = CreateFrame("Frame", nil, f, "BackdropTemplate")
  banner:SetPoint("TOPLEFT", PAD, bannerTop)
  banner:SetPoint("TOPRIGHT", -PAD, bannerTop)
  banner:SetHeight(bannerH)
  banner:SetFrameLevel((f:GetFrameLevel() or 1) + 2)
  BE.UI:ApplyCardBackdrop(banner)
  f.banner = banner

  -- Keep chrome clickable if the taller banner sits against the title frames.
  local chromeLevel = (f:GetFrameLevel() or 1) + 30
  local chrome = CreateFrame("Frame", nil, f)
  chrome:SetAllPoints()
  chrome:EnableMouse(false)
  chrome:SetFrameLevel(chromeLevel + 4)
  if f.titleBar then f.titleBar:SetFrameLevel(chromeLevel + 8) end
  if f.beClose then f.beClose:SetFrameLevel(chromeLevel + 9) end
  back:SetFrameLevel(chromeLevel + 10)
  if f.beMedallion then f.beMedallion:Hide() end
  BE.UI:AttachCornerMedallion(chrome)
  f.boardChrome = chrome

  -- ARTWORK -1 sits ABOVE the panel BACKGROUND backdrop so the sunset art stays vivid.
  -- No dark shade / tan overlay textures over the banner.
  local scene = banner:CreateTexture(nil, "ARTWORK", nil, -1)
  scene:SetTexture(TEX .. "dungeon_banner.tga")
  scene:SetPoint("TOPLEFT", 2, -2)
  scene:SetPoint("BOTTOMRIGHT", -2, 2)
  scene:SetVertexColor(1, 1, 1, 1)
  scene:SetAlpha(1)
  -- Crop vertically so the 1024x256 art matches the wide banner box (no stretch).
  -- TGA is baked higher on the source; bias keeps Draste's head, cape, and rock.
  do
    local boxW = (FRAME_W - PAD * 2) - 4
    local boxH = bannerH - 4
    local boxAspect = boxW / boxH
    local texAspect = 1024 / 256
    local vSpan = texAspect / boxAspect
    if vSpan > 1 then vSpan = 1 end
    local v0 = (1 - vSpan) * 0.45
    local v1 = v0 + vSpan
    scene:SetTexCoord(0, 1, v0, v1)
  end
  f.bannerScene = scene

  boardBannerTitle = banner:CreateFontString(nil, "OVERLAY", "GameFontNormalLarge")
  boardBannerTitle:SetPoint("TOPLEFT", 16, -14)
  boardBannerTitle:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  boardBannerTitle:SetText("DUNGEON FINDER")
  boardBannerTitle:SetShadowColor(0, 0, 0, 1)
  boardBannerTitle:SetShadowOffset(1, -1)
  local tPath, tSize, tFlags = boardBannerTitle:GetFont()
  if tPath and tSize then
    boardBannerTitle:SetFont(tPath, tSize + 2, tFlags)
  end

  boardBannerSub = banner:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  boardBannerSub:SetPoint("TOPLEFT", boardBannerTitle, "BOTTOMLEFT", 0, -6)
  boardBannerSub:SetWidth(FRAME_W - 80)
  boardBannerSub:SetJustifyH("LEFT")
  boardBannerSub:SetTextColor(INK[1], INK[2], INK[3])
  boardBannerSub:SetShadowColor(0, 0, 0, 1)
  boardBannerSub:SetShadowOffset(1, -1)
  boardBannerSub:SetText("WoW: Forever instances for Alliance\nLevel ranges matching the Group Finder")

  -- SHOWING FOR sits flush with the bottom of the banner image (0px gap).
  local statusStrip = CreateFrame("Frame", nil, banner, "BackdropTemplate")
  statusStrip:SetPoint("BOTTOMLEFT", 8, 0)
  statusStrip:SetPoint("BOTTOMRIGHT", -8, 0)
  statusStrip:SetHeight(22)
  statusStrip:SetBackdrop({
    bgFile = "Interface\\Buttons\\WHITE8X8",
    edgeFile = "Interface\\Tooltips\\UI-Tooltip-Border",
    tile = true,
    tileSize = 8,
    edgeSize = 10,
    insets = { left = 2, right = 2, top = 2, bottom = 2 },
  })
  statusStrip:SetBackdropColor(0.06, 0.04, 0.02, 0.55)
  statusStrip:SetBackdropBorderColor(GOLD[1], GOLD[2], GOLD[3], 0.55)
  boardStatusLine = statusStrip:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  boardStatusLine:SetPoint("LEFT", 10, 0)
  boardStatusLine:SetTextColor(0.86, 0.78, 0.55)
  boardStatusLine:SetShadowColor(0, 0, 0, 1)
  boardStatusLine:SetShadowOffset(1, -1)
  boardStatusLine:SetText("")
  f.statusStrip = statusStrip

  local contentTop = bannerTop - bannerH - 8

  -- Left column: active posts
  local leftW = 280
  local left = BE.UI:CreateInsetPanel(f)
  left:SetPoint("TOPLEFT", PAD, contentTop)
  left:SetPoint("BOTTOMLEFT", PAD, PAD)
  left:SetWidth(leftW)
  f.leftPanel = left
  BE.UI:AttachPanelTrims(left, 5)

  -- Clean flat-tilted shield watermark (~14 deg left), no perspective warp.
  local leftMark = left:CreateTexture(nil, "ARTWORK", nil, -2)
  leftMark:SetTexture(TEX .. "shield_bg_lean_left.tga")
  leftMark:SetSize(176, 176)
  leftMark:SetPoint("BOTTOMLEFT", left, "BOTTOMLEFT", -4, 2)
  leftMark:SetAlpha(0.11)
  f.leftShieldMark = leftMark

  local leftHead = left:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  leftHead:SetPoint("TOPLEFT", 14, -12)
  leftHead:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  leftHead:SetText("Active Guild Requests")
  f.leftHead = leftHead

  boardLeftScroll = CreateFrame("ScrollFrame", nil, left, "UIPanelScrollFrameTemplate")
  boardLeftScroll:SetPoint("TOPLEFT", 6, -32)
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

  -- Roles: 10px narrower on the left AND right of each button (94x66), 14px gaps,
  -- row centered in the form.
  local roleRow = CreateFrame("Frame", nil, wrap)
  roleRow:SetPoint("TOP", wrap, "TOP", 0, -32)
  roleRow:SetHeight(66)
  dungeonWidgets.roleButtons = {}

  local roleCount = #ROLE_DEFS
  local roleW, roleH = 94, 66
  local roleGap = 14

  for i, r in ipairs(ROLE_DEFS) do
    local btn = CreateFrame("Button", nil, roleRow, "BackdropTemplate")
    btn:SetSize(roleW, roleH)
    btn:SetPoint("TOPLEFT", (i - 1) * (roleW + roleGap), 0)
    BE.UI:ApplyCardBackdrop(btn)
    btn:SetBackdropColor(ROLE_IDLE_FILL[1], ROLE_IDLE_FILL[2], ROLE_IDLE_FILL[3], ROLE_IDLE_FILL[4])
    local tex = btn:CreateTexture(nil, "ARTWORK")
    tex:SetTexture(r.icon)
    tex:SetSize(26, 26)
    tex:SetPoint("TOP", 0, -8)
    local lab = btn:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
    lab:SetPoint("BOTTOM", 0, 7)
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
  roleRow:SetWidth(roleCount * roleW + (roleCount - 1) * roleGap)

  local roleWarn = wrap:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  roleWarn:SetPoint("TOPLEFT", wrap, "TOPLEFT", 14, -99)
  roleWarn:SetTextColor(WARN[1], WARN[2], WARN[3])
  roleWarn:SetText("Please select at least one role: Tank, Healer, or DPS.")
  roleWarn:Hide()
  dungeonWidgets.roleWarn = roleWarn

  -- Show All + dungeon list sit 20px higher (closer to the Role buttons).
  -- Keep the checkbox left-aligned with the form (role row itself is centered).
  local showAll = CreateFrame("CheckButton", nil, wrap, "UICheckButtonTemplate")
  showAll:SetPoint("TOPLEFT", wrap, "TOPLEFT", 8, -90)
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

  -- Notes (left column) + tall Request (right column): exact arithmetic, zero overlap.
  -- Notes: BOTTOMLEFT 14,14 -> BOTTOMRIGHT -252,14, height 68
  -- Experience / vibe: same LEFT 14 / RIGHT -252 as Notes
  -- Request: RIGHT -14, width 224; bottom flush with Notes, top flush with expBtn
  -- Gap: Notes/Exp right (-252) vs Request left (-14-224=-238) = 14px clean.
  local noteHolder, noteBox = BE.UI:CreateNotesBox(
    wrap,
    200,
    68,
    "Add dungeon notes, start time, or gear/quest goals..."
  )
  noteHolder:ClearAllPoints()
  noteHolder:SetHeight(68)
  noteHolder:SetPoint("BOTTOMLEFT", 14, 14)
  noteHolder:SetPoint("BOTTOMRIGHT", -252, 14)
  noteHolder.beOnTextChanged = function(self)
    dungeonForm.note = self:GetText() or ""
  end
  noteBox:SetText(dungeonForm.note or "")
  dungeonWidgets.noteBox = noteBox
  dungeonWidgets.noteHolder = noteHolder

  local noteLab = wrap:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  noteLab:SetPoint("BOTTOMLEFT", noteHolder, "TOPLEFT", 0, 2)
  noteLab:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
  noteLab:SetText("Notes (optional)")

  -- Experience / vibe: match Notes left/right edges exactly.
  local expBtn = CreateFrame("Button", nil, wrap, "BackdropTemplate")
  expBtn:SetHeight(30)
  expBtn:SetPoint("BOTTOMLEFT", noteLab, "TOPLEFT", 0, 4)
  expBtn:SetPoint("RIGHT", noteHolder, "RIGHT", 0, 0)
  BE.UI:ApplyPanelBackdrop(expBtn)
  expBtn:SetBackdropColor(0.14, 0.10, 0.05, 1)
  local expValue = expBtn:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  expValue:SetPoint("LEFT", 10, 0)
  expValue:SetTextColor(INK[1], INK[2], INK[3])
  expValue:SetText(EXPERIENCE_OPTIONS[1])
  local expAffordance = expBtn:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  expAffordance:SetPoint("RIGHT", -10, 0)
  expAffordance:SetTextColor(GOLD[1], GOLD[2], GOLD[3])
  expAffordance:SetText("Click to change")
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

  local expLab = wrap:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  expLab:SetPoint("BOTTOMLEFT", expBtn, "TOPLEFT", 2, 2)
  expLab:SetTextColor(MUTED[1], MUTED[2], MUTED[3])
  expLab:SetText("Experience / vibe (optional) - Click to choose")

  -- Tall Request fills the right column beside BOTH Experience / vibe AND Notes.
  -- Bottom flush with Notes; top flush with expBtn; 14px gap from the left column.
  local request = BE.UI:CreatePrimaryButton(wrap, "Request", 224, 128)
  request:ClearAllPoints()
  request:SetPoint("BOTTOMLEFT", noteHolder, "BOTTOMRIGHT", 14, 0)
  request:SetPoint("TOPLEFT", expBtn, "TOPRIGHT", 14, 0)
  request:SetPoint("RIGHT", wrap, "RIGHT", -14, 0)
  BE.UI:SetPrimaryButtonTwoLine(request, "Launch Group", "REQUEST")
  request:SetScript("OnClick", function()
    M:SubmitDungeonRequest()
  end)
  dungeonWidgets.requestBtn = request

  -- Dungeon checklist stretches between Show All and the Experience label,
  -- reclaiming the old dead space (~2 extra rows, ~55-65px taller).
  local listFrame = BE.UI:CreateInsetPanel(wrap)
  listFrame:ClearAllPoints()
  listFrame:SetPoint("TOPLEFT", showAll, "BOTTOMLEFT", 2, -1)
  listFrame:SetPoint("RIGHT", wrap, "RIGHT", -10, 0)
  listFrame:SetPoint("BOTTOM", expLab, "TOP", 0, 4)
  listFrame:SetBackdropColor(0.07, 0.045, 0.018, 0.98)
  listFrame:SetBackdropBorderColor(0.42, 0.30, 0.14, 0.85)
  dungeonWidgets.listFrame = listFrame
  local listScroll = CreateFrame("ScrollFrame", nil, listFrame, "UIPanelScrollFrameTemplate")
  listScroll:SetPoint("TOPLEFT", 4, -4)
  listScroll:SetPoint("BOTTOMRIGHT", -24, 4)
  local listChild = CreateFrame("Frame", nil, listScroll)
  listChild:SetWidth(420)
  listChild:SetHeight(220)
  listScroll:SetScrollChild(listChild)
  dungeonWidgets.listChild = listChild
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
  -- Match the Experience / vibe button width exactly (same as Notes column).
  experienceMenu:SetWidth(math.max(1, anchor:GetWidth() or 1))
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
  body:SetWidth(410)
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
    row:SetSize(400, 22)
    row:SetPoint("TOPLEFT", 0, y)
    local cb = CreateFrame("CheckButton", nil, row, "UICheckButtonTemplate")
    cb:SetPoint("LEFT", 0, 0)
    cb:SetChecked(dungeonForm.selected[d.id] == true)
    cb:SetScript("OnClick", function(self)
      dungeonForm.selected[d.id] = self:GetChecked() and true or false
    end)
    local name = row:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
    name:SetPoint("LEFT", cb, "RIGHT", 2, 0)
    name:SetWidth(280)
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
      boardBannerSub:SetText("WoW: Forever instances for Alliance\nLevel ranges matching the Group Finder")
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
