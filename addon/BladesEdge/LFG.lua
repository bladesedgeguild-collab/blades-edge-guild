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

local postFrame

function M:ShowPostDialog()
  if not BE:IsActive() then
    BE:Print("LFG is for Blades Edge guild members only.")
    return
  end
  if not BE_DUNGEONS or #BE_DUNGEONS == 0 then return end
  if postFrame and postFrame:IsShown() then return end

  if not postFrame then
    postFrame = BE.UI:CreateGuildFrame("BELFGLPost", 420, 440)
    BE.UI:CreateFrameHeading(postFrame, "Post LFG")

    postFrame.note = BE.UI:CreateBodyText(postFrame, 380)
    postFrame.note:SetPoint("TOPLEFT", 20, postFrame.beContentTop - 22)
    postFrame.note:SetText("Announce a dungeon group to guild members running this addon.")

    postFrame.tank = CreateFrame("CheckButton", nil, postFrame, "UICheckButtonTemplate")
    postFrame.tank:SetPoint("TOPLEFT", postFrame.note, "BOTTOMLEFT", 4, -14)
    postFrame.tank:SetChecked(true)
    postFrame.tank.label = postFrame:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
    postFrame.tank.label:SetPoint("LEFT", postFrame.tank, "RIGHT", 4, 0)
    postFrame.tank.label:SetText("Need tank")

    postFrame.healer = CreateFrame("CheckButton", nil, postFrame, "UICheckButtonTemplate")
    postFrame.healer:SetPoint("TOPLEFT", postFrame.tank, "BOTTOMLEFT", 0, -8)
    postFrame.healer:SetChecked(true)
    postFrame.healer.label = postFrame:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
    postFrame.healer.label:SetPoint("LEFT", postFrame.healer, "RIGHT", 4, 0)
    postFrame.healer.label:SetText("Need healer")

    postFrame.dps = CreateFrame("CheckButton", nil, postFrame, "UICheckButtonTemplate")
    postFrame.dps:SetPoint("TOPLEFT", postFrame.healer, "BOTTOMLEFT", 0, -8)
    postFrame.dps:SetChecked(false)
    postFrame.dps.label = postFrame:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
    postFrame.dps.label:SetPoint("LEFT", postFrame.dps, "RIGHT", 4, 0)
    postFrame.dps.label:SetText("Need DPS")

    local postBtn = BE.UI:CreateGoldButton(postFrame, "Post", 120)
    postBtn:SetPoint("BOTTOM", 0, 20)
    postBtn:SetScript("OnClick", function()
      local d = postFrame.dungeon
      if not d then return end
      local needs = {
        tank = postFrame.tank:GetChecked() and 1 or 0,
        healer = postFrame.healer:GetChecked() and 1 or 0,
        dps = postFrame.dps:GetChecked() and 1 or 0,
      }
      M:Post(d.id, needs, "Posted from /be")
      postFrame:Hide()
    end)
  end

  local level = UnitLevel("player") or 1
  local pick = BE_DUNGEONS[1]
  for _, cand in ipairs(BE_DUNGEONS) do
    if cand.availableNow and BE_LevelFit.isYourLevelDungeon(cand, level) then
      pick = cand
      break
    end
  end
  postFrame.dungeon = pick
  postFrame.note:SetText(("Post a group for |cFFC9961A%s|r (your level %d)."):format(pick.name, level))
  postFrame:Show()
end

function M:Post(dungeonId, needs, note)
  if not BE:IsActive() then return end
  local d = BE_DUNGEON_BY_ID[dungeonId]
  if not d or not d.availableNow then
    BE:Print("That dungeon is not available.")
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
  BE:Print("LFG posted to the guild addon channel.")
end

function M:OnMessage(rest, sender)
  if not BE.Guild:IsCurrentGuildMember(sender) then return end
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
  local st = BE:Settings()
  if st.popupHoldInCombat ~= false and UnitAffectingCombat("player") then return true end
  if st.popupHoldInInstances ~= false and IsInInstance() then return true end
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
    BE:Print((charName or sender) .. " is interested in your group.")
  elseif action == "BACKUP" and openPosts[postId] then
    openPosts[postId].backups[charName or sender] = true
    BE:Print("Backup noted: " .. (charName or sender))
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