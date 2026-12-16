BE = BE or {}
BE.LFG = {}
local M = BE.LFG

local openPosts = {}

local function decodeNeeds(s)
  local t, h, d = s:match("^(%d+),(%d+),(%d+)$")
  return { tank = tonumber(t) or 0, healer = tonumber(h) or 0, dps = tonumber(d) or 0 }
end

local function encodeNeeds(needs)
  return ("%d,%d,%d"):format(needs.tank or 0, needs.healer or 0, needs.dps or 0)
end

function M:Post(dungeonId, needs, note)
  local d = BE_DUNGEON_BY_ID[dungeonId]
  if not d or not d.availableNow then
    print("|cffc9961aBlades Edge|r — dungeon not available.")
    return
  end
  local id = ("%s-%d"):format(UnitName("player") or "?", time())
  local poster = UnitName("player") or "?"
  local msg = ("POST|%s|%s|%s|%s|%s|%s"):format(
    id,
    dungeonId,
    encodeNeeds(needs),
    (note or ""):gsub("|", "/"):sub(1, 80),
    poster,
    tostring(UnitLevel("player") or 1)
  )
  openPosts[id] = { poster = poster, dungeonId = dungeonId, needs = needs, note = note, backups = {} }
  BE:SendTyped("LFG", msg)
  print("|cffc9961aBlades Edge|r — LFG posted to guild addon channel.")
end

function M:OnMessage(rest, sender)
  local kind, body = rest:match("^([^|]+)|(.*)$")
  if kind == "POST" then
    self:OnPost(body, sender)
  elseif kind == "RESP" then
    self:OnResponse(body, sender)
  end
end

function M:OnPost(body, sender)
  local id, dungeonId, needsStr, note, poster, posterLevel = body:match(
    "^([^|]+)|([^|]+)|([^|]+)|([^|]*)|([^|]+)|(%d+)$"
  )
  if not id or poster == UnitName("player") then return end
  local dungeon = BE_DUNGEON_BY_ID[dungeonId]
  if not dungeon then return end
  local needs = decodeNeeds(needsStr)
  self:MaybeNotifyMatch(id, dungeon, needs, note, poster, sender)
end

function M:Snoozed()
  local name = UnitName("player")
  local untilTs = BladesEdgeDB.lfg.snoozeUntil[name or ""]
  return untilTs and untilTs > time()
end

function M:ShouldHoldPopup()
  if UnitAffectingCombat("player") then return true end
  if IsInInstance() then return true end
  return false
end

function M:MaybeNotifyMatch(id, dungeon, needs, note, poster, sender)
  if self:Snoozed() then return end
  local settings = BE:Settings()
  if settings.openForDungeons then
    -- prefer open players: still show popup for matching alts
  end
  local matchChar, role
  for _, char in ipairs(BE.Characters:ListForMatching()) do
    if char.name ~= poster then
      local fits, r = BE_LevelFit.characterFitsRequest(char, dungeon, needs)
      if fits then
        matchChar, role = char, r
        break
      end
    end
  end
  if not matchChar then return end

  local payload = {
    id = id,
    dungeon = dungeon,
    needs = needs,
    note = note,
    poster = poster,
    matchChar = matchChar,
    role = role,
    sender = sender,
  }
  if self:ShouldHoldPopup() then
    BE.Popup:Queue(payload)
  else
    BE.Popup:Show(payload)
  end
end

function M:OnResponse(body, sender)
  local action, postId, charName = body:match("^([^|]+)|([^|]+)|([^|]*)$")
  if action == "INTEREST" and openPosts[postId] then
    print("|cffc9961aBlades Edge|r — " .. (charName or sender) .. " is interested in your group.")
  elseif action == "BACKUP" and openPosts[postId] then
    openPosts[postId].backups[charName or sender] = true
    print("|cffc9961aBlades Edge|r — backup: " .. (charName or sender))
  end
end

function M:SendInterest(postId, charName, poster)
  BE:SendTyped("LFG", ("RESP|INTEREST|%s|%s"):format(postId, charName))
  if poster then
    SendChatMessage(
      ("Hi — my alt %s fits your dungeon LFG. Interested!"):format(charName),
      "WHISPER",
      nil,
      poster
    )
  end
end

function M:SendBackup(postId, charName)
  BE:SendTyped("LFG", ("RESP|BACKUP|%s|%s"):format(postId, charName))
end