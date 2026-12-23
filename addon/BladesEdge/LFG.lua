BE = BE or {}
BE.LFG = {}
local M = BE.LFG

M.activePosts = {}
M.alertedIds = {}
M.dismissedIds = {}

local function esc(s)
  return (s or ""):gsub("|", "/"):sub(1, 100)
end

local function playerClassFile()
  local _, classFile = UnitClass("player")
  return classFile or "?"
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

local function splitCsv(s)
  local out = {}
  if not s or s == "" then return out end
  for part in string.gmatch(s, "[^,]+") do
    out[#out + 1] = part
  end
  return out
end

local function joinCsv(list)
  return table.concat(list or {}, ",")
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

local function dungeonIdsFromPost(post)
  if post.dungeonIds and #post.dungeonIds > 0 then return post.dungeonIds end
  if post.dungeonId then return { post.dungeonId } end
  return {}
end

local function dungeonsFromPost(post)
  local list = {}
  if post.dungeons and #post.dungeons > 0 then return post.dungeons end
  for _, id in ipairs(dungeonIdsFromPost(post)) do
    local d = BE_DUNGEON_BY_ID[id]
    if d then list[#list + 1] = d end
  end
  return list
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

function M:ListActivePosts(kind)
  local list = {}
  for _, p in pairs(self.activePosts) do
    if not kind or p.kind == kind then
      list[#list + 1] = p
    end
  end
  table.sort(list, function(a, b)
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

function M:AlertsSilenced(kind)
  local st = BE:Settings()
  if st.silenceAllAlerts then return true end
  if kind == "dungeon" and st.silenceDungeonAlerts then return true end
  if kind == "quest" and st.silenceQuestAlerts then return true end
  if BE:PopupsPaused() then return true end
  return false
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

function M:MarkDismissed(id)
  if not id then return end
  self.dismissedIds[id] = true
end

function M:WasDismissed(id)
  return id and self.dismissedIds[id] == true
end

---------------------------------------------------------------------------
-- Publish
---------------------------------------------------------------------------

function M:PostDungeonRequest(opts)
  if not BE:IsActive() then return end
  opts = opts or {}
  local dungeons = opts.dungeons or {}
  if #dungeons == 0 then
    BE:Print("Select at least one dungeon.")
    return
  end
  local roles = opts.roles or { "dps" }
  if #roles == 0 then roles = { "dps" } end
  local ids = {}
  for _, d in ipairs(dungeons) do
    ids[#ids + 1] = d.id
  end
  local id = ("%s-%d"):format(UnitName("player") or "?", time())
  local poster = UnitName("player") or "?"
  local experience = esc(opts.experience or "")
  local note = esc(opts.note or "")
  local msg = ("POST|D2|%s|%s|%s|%s|%s|%s|%s|%s"):format(
    id,
    joinCsv(ids),
    joinCsv(roles),
    experience,
    note,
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
    dungeonIds = ids,
    dungeons = dungeons,
    dungeonId = ids[1],
    dungeon = dungeons[1],
    roles = roles,
    role = roles[1],
    experience = opts.experience or "",
    note = opts.note or "",
    isMine = true,
    sender = poster,
  }
  self:StorePost(post)
  BE:SendTyped("LFG", msg)
  BE:Print("Dungeon request posted to Blades Edge guildies.")
end

-- Legacy single-dungeon helper used by older call sites
function M:PostDungeon(dungeonId, role, timing, note)
  local d = BE_DUNGEON_BY_ID[dungeonId]
  if not d then
    BE:Print("That dungeon is not available.")
    return
  end
  self:PostDungeonRequest({
    dungeons = { d },
    roles = { role or "dps" },
    experience = "",
    note = note or "",
  })
end

function M:PostQuestRequest(opts)
  if not BE:IsActive() then return end
  opts = opts or {}
  local zone = esc(opts.zone or "")
  local goal = esc(opts.goal or opts.questName or "")
  local note = esc(opts.note or "")
  local minLevel = tonumber(opts.minLevel) or 1
  local maxLevel = tonumber(opts.maxLevel) or 60
  if minLevel > maxLevel then minLevel, maxLevel = maxLevel, minLevel end
  local id = ("%s-%d"):format(UnitName("player") or "?", time())
  local poster = UnitName("player") or "?"
  local msg = ("POST|Q2|%s|%s|%d|%d|%s|%s|%s|%s|%s"):format(
    id,
    zone,
    minLevel,
    maxLevel,
    goal,
    note,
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
    zone = zone,
    minLevel = minLevel,
    maxLevel = maxLevel,
    goal = goal,
    questName = goal,
    note = opts.note or "",
    isMine = true,
    sender = poster,
  }
  self:StorePost(post)
  BE:SendTyped("LFG", msg)
  BE:Print("Quest request posted to Blades Edge guildies.")
end

function M:PostQuest(questMode, zone, questName, timing, note)
  local level = UnitLevel("player") or 1
  self:PostQuestRequest({
    zone = zone,
    goal = questName ~= "" and questName or (questMode == "elite" and "Elite / rare help" or "Casual questing"),
    minLevel = math.max(1, level - 2),
    maxLevel = math.min(60, level + 5),
    note = note or "",
  })
end

function M:CancelMine(id)
  local post = self.activePosts[id]
  if not post or not post.isMine then return end
  BE:SendTyped("LFG", ("CANCEL|%s|%s"):format(id, post.poster or ""))
  self.activePosts[id] = nil
  if BE.Hub and BE.Hub.Refresh then BE.Hub:Refresh() end
  BE:Print("Your group post was removed.")
end

---------------------------------------------------------------------------
-- Incoming messages
---------------------------------------------------------------------------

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
  if sub == "D2" then
    self:OnPostDungeonV2(rest, sender)
  elseif sub == "Q2" then
    self:OnPostQuestV2(rest, sender)
  elseif sub == "D" then
    self:OnPostDungeonLegacy(rest, sender)
  elseif sub == "Q" then
    self:OnPostQuestLegacy(rest, sender)
  end
end

function M:OnPostDungeonV2(body, sender)
  local id, idsCsv, rolesCsv, experience, note, poster, posterLevel, classFile = body:match(
    "^([^|]+)|([^|]+)|([^|]+)|([^|]*)|([^|]*)|([^|]+)|(%d+)|([^|]+)$"
  )
  if not id or poster == UnitName("player") then return end
  local ids = splitCsv(idsCsv)
  local dungeons = {}
  for _, dungeonId in ipairs(ids) do
    local d = BE_DUNGEON_BY_ID[dungeonId]
    if d then dungeons[#dungeons + 1] = d end
  end
  if #dungeons == 0 then return end
  local roles = splitCsv(rolesCsv)
  if #roles == 0 then roles = { "dps" } end
  local post = {
    id = id,
    kind = "dungeon",
    poster = poster,
    posterLevel = tonumber(posterLevel) or 1,
    class = classFile,
    dungeonIds = ids,
    dungeons = dungeons,
    dungeonId = ids[1],
    dungeon = dungeons[1],
    roles = roles,
    role = roles[1],
    experience = experience or "",
    note = note or "",
    isMine = false,
    sender = sender,
  }
  self:StorePost(post)
  self:MaybeNotifyDungeon(post, sender)
end

function M:OnPostDungeonLegacy(body, sender)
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
    dungeonIds = { dungeonId },
    dungeons = { dungeon },
    dungeonId = dungeonId,
    dungeon = dungeon,
    roles = { role or "dps" },
    role = role or "dps",
    experience = "",
    note = note or "",
    timing = timing,
    isMine = false,
    sender = sender,
  }
  self:StorePost(post)
  self:MaybeNotifyDungeon(post, sender)
end

function M:OnPostQuestV2(body, sender)
  local id, zone, minLevel, maxLevel, goal, note, poster, posterLevel, classFile = body:match(
    "^([^|]+)|([^|]+)|(%d+)|(%d+)|([^|]*)|([^|]*)|([^|]+)|(%d+)|([^|]+)$"
  )
  if not id or poster == UnitName("player") then return end
  local post = {
    id = id,
    kind = "quest",
    poster = poster,
    posterLevel = tonumber(posterLevel) or 1,
    class = classFile,
    zone = zone,
    minLevel = tonumber(minLevel) or 1,
    maxLevel = tonumber(maxLevel) or 60,
    goal = goal or "",
    questName = goal or "",
    note = note or "",
    isMine = false,
    sender = sender,
  }
  self:StorePost(post)
  self:MaybeNotifyQuest(post, sender)
end

function M:OnPostQuestLegacy(body, sender)
  local id, questMode, zone, questName, timing, note, poster, posterLevel, classFile = body:match(
    "^([^|]+)|([^|]+)|([^|]+)|([^|]*)|([^|]+)|([^|]*)|([^|]+)|(%d+)|([^|]+)$"
  )
  if not id or poster == UnitName("player") then return end
  local level = tonumber(posterLevel) or 1
  local post = {
    id = id,
    kind = "quest",
    poster = poster,
    posterLevel = level,
    class = classFile,
    zone = zone,
    minLevel = math.max(1, level - 2),
    maxLevel = math.min(60, level + 5),
    goal = questName ~= "" and questName or (questMode == "elite" and "Elite / rare" or "Casual questing"),
    questName = questName,
    questMode = questMode,
    note = note or "",
    timing = timing,
    isMine = false,
    sender = sender,
  }
  self:StorePost(post)
  self:MaybeNotifyQuest(post, sender)
end

function M:OnCancel(body, sender)
  local id = body:match("^([^|]+)|")
  if not id then return end
  local post = self.activePosts[id]
  if post and post.poster ~= UnitName("player") then
    self.activePosts[id] = nil
    if BE.Hub and BE.Hub.Refresh then BE.Hub:Refresh() end
  end
end

function M:OnResponse(body, sender)
  local action, postId, charName = body:match("^([^|]+)|([^|]+)|([^|]*)$")
  if action == "INTEREST" then
    local post = self.activePosts[postId]
    if post and post.isMine then
      BE:Print((charName or sender) .. " is interested in your group post.")
    end
  end
end

---------------------------------------------------------------------------
-- Alert matching (current char + tracked Blades Edge alts)
---------------------------------------------------------------------------

local function charInDungeonRange(char, dungeon)
  if not char or not dungeon or char.hidden then return false end
  local level = char.level or 1
  if level < (dungeon.minLevel or 1) then return false end
  -- In recommended band, or within LevelFit "active" margin
  if BE_LevelFit.levelFit(dungeon, level) == "locked" then return false end
  if level <= (dungeon.recMax or 60) + 5 then return true end
  return false
end

local function findDungeonMatch(post)
  local dungeons = dungeonsFromPost(post)
  if #dungeons == 0 then return nil end

  local cur = currentPlayerChar()
  if cur then
    for _, d in ipairs(dungeons) do
      if charInDungeonRange(cur, d) then
        return cur, d, false
      end
    end
  end

  local playerName = UnitName("player")
  for _, char in ipairs(BE.Characters:ListForMatching()) do
    if char.name and char.name ~= post.poster and char.name ~= playerName then
      for _, d in ipairs(dungeons) do
        if charInDungeonRange(char, d) then
          return char, d, true
        end
      end
    end
  end
  return nil
end

local function findQuestMatch(post)
  local minLevel = tonumber(post.minLevel) or 1
  local cur = currentPlayerChar()
  if cur and (cur.level or 1) >= minLevel then
    return cur, false
  end
  local playerName = UnitName("player")
  for _, char in ipairs(BE.Characters:ListForMatching()) do
    if char.name and char.name ~= post.poster and char.name ~= playerName then
      if (char.level or 1) >= minLevel then
        return char, true
      end
    end
  end
  return nil
end

function M:MaybeNotifyDungeon(post, sender)
  if self:AlertsSilenced("dungeon") or self:Snoozed() then return end
  if not post or post.poster == UnitName("player") then return end
  if self.alertedIds[post.id] or self:WasDismissed(post.id) then return end

  local matchChar, matchedDungeon, isAlt = findDungeonMatch(post)
  if not matchChar then return end

  self.alertedIds[post.id] = true
  local names = {}
  for _, d in ipairs(dungeonsFromPost(post)) do
    names[#names + 1] = d.name
  end
  local payload = {
    id = post.id,
    kind = "dungeon",
    poster = post.poster,
    posterLevel = post.posterLevel,
    posterClass = post.class,
    roles = post.roles,
    experience = post.experience,
    note = post.note,
    matchChar = matchChar,
    matchedDungeon = matchedDungeon,
    dungeon = matchedDungeon or post.dungeon,
    dungeonNames = names,
    isAltMatch = isAlt,
    sender = sender,
    post = post,
  }
  self:DeliverPopup(payload)
end

function M:MaybeNotifyQuest(post, sender)
  if self:AlertsSilenced("quest") or self:Snoozed() then return end
  if not post or post.poster == UnitName("player") then return end
  if self.alertedIds[post.id] or self:WasDismissed(post.id) then return end

  local matchChar, isAlt = findQuestMatch(post)
  if not matchChar then return end

  self.alertedIds[post.id] = true
  local payload = {
    id = post.id,
    kind = "quest",
    poster = post.poster,
    posterLevel = post.posterLevel,
    posterClass = post.class,
    zone = post.zone,
    goal = post.goal or post.questName,
    questName = post.goal or post.questName,
    minLevel = post.minLevel,
    maxLevel = post.maxLevel,
    note = post.note,
    matchChar = matchChar,
    isAltMatch = isAlt,
    sender = sender,
    post = post,
  }
  self:DeliverPopup(payload)
end

function M:ClassLabel(classFile)
  return classLabel(classFile)
end

function M:SendInterest(postId, charName, poster, post)
  BE:SendTyped("LFG", ("RESP|INTEREST|%s|%s"):format(postId, charName))
  if poster then
    local label = "group"
    if post and post.kind == "quest" then
      label = post.goal or post.questName or post.zone or "questing"
    elseif post then
      local names = {}
      for _, d in ipairs(dungeonsFromPost(post)) do
        names[#names + 1] = d.name
      end
      label = #names > 0 and table.concat(names, ", ") or "a dungeon"
    end
    SendChatMessage(
      ("Hi — %s is interested in your %s request!"):format(charName, label),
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

function M:FormatPostSummary(post)
  if post.kind == "quest" then
    local goal = post.goal or post.questName or "Questing"
    local range = ""
    if post.minLevel and post.maxLevel then
      range = (" [%d–%d]"):format(post.minLevel, post.maxLevel)
    end
    return "[Quest]", ("%s — %s (%s)%s"):format(post.poster, goal, post.zone or "?", range)
  end
  local names = {}
  for _, d in ipairs(dungeonsFromPost(post)) do
    names[#names + 1] = d.name
  end
  local label = #names > 0 and table.concat(names, ", ") or "?"
  if #names > 2 then
    label = names[1] .. (" +%d more"):format(#names - 1)
  end
  local role = ""
  if post.roles and #post.roles > 0 then
    role = " [" .. table.concat(post.roles, "/"):upper() .. "]"
  elseif post.role then
    role = " [" .. tostring(post.role):upper() .. "]"
  end
  return "[Dungeon]", ("%s — %s%s"):format(post.poster, label, role)
end
