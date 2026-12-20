BE = BE or {}
BE.LFG = {}
local M = BE.LFG

M.activePosts = {}

local function encodeNeeds(s)
  local t, h, d = s:match("^(%d+),(%d+),(%d+)$")
  return { tank = tonumber(t) or 0, healer = tonumber(h) or 0, dps = tonumber(d) or 0 }
end

local function encodeNeedsTable(needs)
  return ("%d,%d,%d"):format(needs.tank or 0, needs.healer or 0, needs.dps or 0)
end

local function needsFromPosterRole(role)
  local needs = { tank = 0, healer = 0, dps = 0 }
  if role == "tank" then
    needs.healer, needs.dps = 1, 1
  elseif role == "healer" then
    needs.tank, needs.dps = 1, 1
  else
    needs.tank, needs.healer = 1, 1
  end
  return needs
end

local function esc(s)
  return (s or ""):gsub("|", "/"):sub(1, 80)
end

local function playerClassFile()
  local _, classFile = UnitClass("player")
  return classFile or "?"
end

function M:GetPost(id)
  return self.activePosts[id]
end

function M:CountActivePosts(kind)
  local n = 0
  for _, p in pairs(self.activePosts) do
    if not kind or p.kind == kind then n = n + 1 end
  end
  return n
end

function M:ListActivePosts()
  local list = {}
  for _, p in pairs(self.activePosts) do
    list[#list + 1] = p
  end
  table.sort(list, function(a, b)
    if a.timing ~= b.timing then return a.timing == BE_TIMING_NOW end
    return (a.postedAt or 0) > (b.postedAt or 0)
  end)
  return list
end

function M:StorePost(post)
  post.postedAt = post.postedAt or time()
  self.activePosts[post.id] = post
  if BE.Hub and BE.Hub.Refresh then
    BE.Hub:Refresh()
  end
end

function M:RemovePost(id, silent)
  local post = self.activePosts[id]
  if not post then return end
  self.activePosts[id] = nil
  if BE.Hub and BE.Hub.Refresh then
    BE.Hub:Refresh()
  end
  if not silent and post.isMine then
    BE:SendTyped("LFG", ("CANCEL|%s|%s"):format(id, post.poster or ""))
  end
end

function M:SortedDungeons()
  local level = UnitLevel("player") or 1
  local list = {}
  for _, d in ipairs(BE_DUNGEONS or {}) do
    if d.availableNow then list[#list + 1] = d end
  end
  table.sort(list, function(a, b)
    local fa = BE_LevelFit.isYourLevelDungeon(a, level) and 1 or 0
    local fb = BE_LevelFit.isYourLevelDungeon(b, level) and 1 or 0
    if fa ~= fb then return fa > fb end
    return (a.recMin or 0) < (b.recMin or 0)
  end)
  return list
end

function M:PostDungeon(dungeonId, role, timing, note)
  if not BE:IsActive() then return end
  local d = BE_DUNGEON_BY_ID[dungeonId]
  if not d or not d.availableNow then
    BE:Print("That dungeon is not available.")
    return
  end
  role = role or "dps"
  timing = timing or BE_TIMING_NOW
  local id = ("%s-%d"):format(UnitName("player") or "?", time())
  local poster = UnitName("player") or "?"
  local msg = ("POST|D|%s|%s|%s|%s|%s|%s|%s|%s"):format(
    id,
    dungeonId,
    role,
    timing,
    esc(note),
    poster,
    tostring(UnitLevel("player") or 1),
    playerClassFile()
  )
  local post = {
    id = id,
    kind = "dungeon",
    poster = poster,
    posterLevel = UnitLevel("player") or 1,
    class = playerClassFile(),
    timing = timing,
    dungeonId = dungeonId,
    dungeon = d,
    role = role,
    note = note or "",
    isMine = true,
    sender = poster,
  }
  self:StorePost(post)
  BE:SendTyped("LFG", msg)
  BE:Print("Posted to the guild — check Active Guild Posts in the Hub.")
end

function M:PostQuest(questMode, zone, questName, timing, note)
  if not BE:IsActive() then return end
  timing = timing or BE_TIMING_NOW
  questMode = questMode or "casual"
  zone = esc(zone)
  questName = esc(questName)
  local id = ("%s-%d"):format(UnitName("player") or "?", time())
  local poster = UnitName("player") or "?"
  local msg = ("POST|Q|%s|%s|%s|%s|%s|%s|%s|%s|%s"):format(
    id,
    questMode,
    zone,
    questName,
    timing,
    esc(note),
    poster,
    tostring(UnitLevel("player") or 1),
    playerClassFile()
  )
  local post = {
    id = id,
    kind = "quest",
    poster = poster,
    posterLevel = UnitLevel("player") or 1,
    class = playerClassFile(),
    timing = timing,
    questMode = questMode,
    zone = zone,
    questName = questName,
    note = note or "",
    isMine = true,
    sender = poster,
  }
  self:StorePost(post)
  BE:SendTyped("LFG", msg)
  BE:Print("Quest group post sent to the guild.")
end

function M:CancelMine(id)
  local post = self.activePosts[id]
  if not post or not post.isMine then return end
  BE:SendTyped("LFG", ("CANCEL|%s|%s"):format(id, post.poster or ""))
  self.activePosts[id] = nil
  if BE.Hub and BE.Hub.Refresh then BE.Hub:Refresh() end
  BE:Print("Your group post was removed.")
end

function M:OnMessage(rest, sender)
  if not BE.Guild:IsCurrentGuildMember(sender) then return end
  local kind, body = rest:match("^([^|]+)|(.*)$")
  if kind == "POST" then
    self:OnPost(body, sender)
  elseif kind == "CANCEL" then
    self:OnCancel(body, sender)
  elseif kind == "RESP" then
    self:OnResponse(body, sender)
  end
end

function M:OnPost(body, sender)
  local sub, rest = body:match("^([^|]+)|(.*)$")
  if sub == "D" then
    self:OnPostDungeon(rest, sender)
  elseif sub == "Q" then
    self:OnPostQuest(rest, sender)
  else
    self:OnPostLegacy(body, sender)
  end
end

function M:OnPostDungeon(body, sender)
  local id, dungeonId, role, timing, note, poster, posterLevel, classFile = body:match(
    "^([^|]+)|([^|]+)|([^|]+)|([^|]+)|([^|]*)|([^|]+)|(%d+)|([^|]+)$"
  )
  if not id or poster == UnitName("player") then return end
  local dungeon = BE_DUNGEON_BY_ID[dungeonId]
  if not dungeon then return end
  local post = {
    id = id,
    kind = "dungeon",
    poster = poster,
    posterLevel = tonumber(posterLevel) or 1,
    class = classFile,
    timing = timing or BE_TIMING_NOW,
    dungeonId = dungeonId,
    dungeon = dungeon,
    role = role or "dps",
    note = note or "",
    isMine = false,
    sender = sender,
  }
  self:StorePost(post)
  local needs = needsFromPosterRole(post.role)
  self:MaybeNotifyMatch(id, dungeon, needs, note, poster, sender, timing, "dungeon", post)
end

function M:OnPostQuest(body, sender)
  local id, questMode, zone, questName, timing, note, poster, posterLevel, classFile = body:match(
    "^([^|]+)|([^|]+)|([^|]+)|([^|]*)|([^|]+)|([^|]*)|([^|]+)|(%d+)|([^|]+)$"
  )
  if not id or poster == UnitName("player") then return end
  local post = {
    id = id,
    kind = "quest",
    poster = poster,
    posterLevel = tonumber(posterLevel) or 1,
    class = classFile,
    timing = timing or BE_TIMING_NOW,
    questMode = questMode,
    zone = zone,
    questName = questName,
    note = note or "",
    isMine = false,
    sender = sender,
  }
  self:StorePost(post)
  self:MaybeNotifyQuest(post, sender)
end

-- Legacy POST|id|dungeonId|needs|note|poster|level
function M:OnPostLegacy(body, sender)
  local id, dungeonId, needsStr, note, poster, posterLevel = body:match(
    "^([^|]+)|([^|]+)|([^|]+)|([^|]*)|([^|]+)|(%d+)$"
  )
  if not id or poster == UnitName("player") then return end
  local dungeon = BE_DUNGEON_BY_ID[dungeonId]
  if not dungeon then return end
  local needs = decodeNeeds(needsStr)
  self:MaybeNotifyMatch(id, dungeon, needs, note, poster, sender, BE_TIMING_NOW, "dungeon", nil)
end

function M:OnCancel(body, sender)
  local id, poster = body:match("^([^|]+)|([^|]*)$")
  if not id then return end
  local post = self.activePosts[id]
  if post and post.poster ~= UnitName("player") then
    self.activePosts[id] = nil
    if BE.Hub and BE.Hub.Refresh then BE.Hub:Refresh() end
  end
end

function M:Snoozed()
  local name = UnitName("player")
  local untilTs = BladesEdgeDB.lfg.snoozeUntil[name or ""]
  return untilTs and untilTs > time()
end

function M:ShouldHoldPopup()
  local st = BE:Settings()
  if st.popupHoldInCombat ~= false and UnitAffectingCombat("player") then return true end
  if st.popupHoldInInstances ~= false and IsInInstance() then return true end
  return false
end

function M:DeliverPopup(payload)
  if self:ShouldHoldPopup() then
    BE.Popup:Queue(payload)
  else
    BE.Popup:Show(payload)
  end
end

local function currentPlayerChar()
  local name = UnitName("player")
  if not name then return nil end
  local _, classFile = UnitClass("player")
  return {
    name = name,
    level = UnitLevel("player") or 1,
    class = classFile,
    hidden = false,
  }
end

local function classLabel(classFile)
  classFile = (classFile or "?"):upper()
  local labels = {
    WARRIOR = "Warrior",
    PALADIN = "Paladin",
    HUNTER = "Hunter",
    ROGUE = "Rogue",
    PRIEST = "Priest",
    MAGE = "Mage",
    WARLOCK = "Warlock",
    DRUID = "Druid",
    SHAMAN = "Shaman",
  }
  return labels[classFile] or classFile
end

function M:MaybeNotifyMatch(id, dungeon, needs, note, poster, sender, timing, kind, postRef)
  if BE:PopupsPaused() or self:Snoozed() then return end
  if poster == UnitName("player") then return end

  local matchChar, role, isAlt = nil, nil, false

  local cur = currentPlayerChar()
  if cur then
    local fits, r = BE_LevelFit.characterFitsRequest(cur, dungeon, needs)
    if fits then
      matchChar, role, isAlt = cur, r, false
    end
  end

  if not matchChar then
    local playerName = UnitName("player")
    for _, char in ipairs(BE.Characters:ListForMatching()) do
      if char.name and char.name ~= poster and char.name ~= playerName then
        local fits, r = BE_LevelFit.characterFitsRequest(char, dungeon, needs)
        if fits then
          matchChar, role, isAlt = char, r, true
          break
        end
      end
    end
  end

  if not matchChar then return end

  local posterLevel = postRef and postRef.posterLevel or 0
  local posterClass = postRef and postRef.class or "?"
  local payload = {
    id = id,
    kind = kind or "dungeon",
    dungeon = dungeon,
    needs = needs,
    note = note,
    poster = poster,
    posterLevel = posterLevel,
    posterClass = posterClass,
    posterRole = postRef and postRef.role or "dps",
    matchChar = matchChar,
    role = role,
    isAltMatch = isAlt,
    sender = sender,
    timing = timing or BE_TIMING_NOW,
    post = postRef,
  }
  self:DeliverPopup(payload)
end

function M:ClassLabel(classFile)
  return classLabel(classFile)
end

function M:MaybeNotifyQuest(post, sender)
  if BE:PopupsPaused() or self:Snoozed() then return end
  local matchChar
  for _, char in ipairs(BE.Characters:ListForMatching()) do
    if char.name ~= post.poster then
      matchChar = char
      break
    end
  end
  if not matchChar then
    matchChar = { name = UnitName("player") or "?", level = UnitLevel("player") or 1 }
  end
  local payload = {
    id = post.id,
    kind = "quest",
    poster = post.poster,
    matchChar = matchChar,
    sender = sender,
    timing = post.timing,
    post = post,
    zone = post.zone,
    questName = post.questName,
    questMode = post.questMode,
    note = post.note,
  }
  self:DeliverPopup(payload)
end

function M:OnResponse(body, sender)
  local action, postId, charName = body:match("^([^|]+)|([^|]+)|([^|]*)$")
  if action == "INTEREST" then
    local post = self.activePosts[postId]
    if post and post.isMine then
      BE:Print((charName or sender) .. " is interested in your group post.")
    end
  elseif action == "BACKUP" then
    BE:Print("Backup noted: " .. (charName or sender))
  end
end

function M:SendInterest(postId, charName, poster, post)
  BE:SendTyped("LFG", ("RESP|INTEREST|%s|%s"):format(postId, charName))
  if poster then
    local label = "dungeon"
    if post and post.kind == "quest" then
      label = post.questName ~= "" and post.questName or post.zone or "questing"
    elseif post and post.dungeon then
      label = post.dungeon.name
    end
    SendChatMessage(
      ("Hi — %s is interested in your %s post!"):format(charName, label),
      "WHISPER",
      nil,
      poster
    )
  end
end

function M:ShowPostDialog()
  if BE.Hub and BE.Hub.Open then
    BE.Hub:Open("dungeon")
    return
  end
  BE:Print("Open the Blades Edge Hub with |cFFC9961A/be|r.")
end

function M:TimingLabel(timing)
  return timing == BE_TIMING_SOON and "Looking Soon" or "Ready Now"
end

function M:FormatPostSummary(post)
  local badge = ("[%s]"):format(self:TimingLabel(post.timing))
  if post.kind == "quest" then
    local mode = post.questMode == "elite" and "Elite/Rare" or "Casual"
    local target = post.questName ~= "" and post.questName or mode
    return badge, ("%s — %s (%s)"):format(post.poster, target, post.zone or "?")
  end
  local role = post.role and post.role:upper() or "DPS"
  return badge, ("%s — %s [%s]"):format(post.poster, post.dungeon and post.dungeon.name or "?", role)
end