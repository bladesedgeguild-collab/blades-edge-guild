BE = BE or {}
BE.Mailer = {}
local M = BE.Mailer

local frame
local subjectBox
local bodyBox
local bodyCountText
local bodyNameHintText
local mailboxStatusText
local queueStatusText
local sendBtn
local resetBtn
local resetConfirmUntil = 0

local inFlight = false
local inFlightTarget = nil
local inFlightTimer = nil
local rosterLoadPending = false
local updatingBoxes = false
local displayedRecipient = nil

local CONTENT_W = 488
local PAD_X = 16
local POSTAGE_COPPER = 30

local BORDER_BACKDROP = {
  bgFile = "Interface\\Buttons\\WHITE8X8",
  edgeFile = "Interface\\Tooltips\\UI-Tooltip-Border",
  tile = true,
  tileSize = 16,
  edgeSize = 12,
  insets = { left = 3, right = 3, top = 3, bottom = 3 },
}

local function mailerDB()
  return BladesEdgeDB.mailer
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

local function configureEditBox(box, onTextChanged)
  box:SetAutoFocus(false)
  box:ClearFocus()
  box:SetScript("OnEscapePressed", function(self) self:ClearFocus() end)
  box:SetScript("OnEnterPressed", function(self) self:ClearFocus() end)
  if onTextChanged then
    box:SetScript("OnTextChanged", onTextChanged)
  end
end

local NAME_PLACEHOLDER_PATTERN = "{[nN][aA][mM][eE]}"

local function shortRecipientName(recipient)
  if not recipient or recipient == "" then return "" end
  return recipient:match("^([^%-]+)") or recipient
end

local function expandNamePlaceholders(text, shortName)
  if not text or text == "" then return text or "" end
  local safe = (shortName or ""):gsub("%%", "%%%%")
  return (text:gsub(NAME_PLACEHOLDER_PATTERN, safe))
end

local function expandedBodyLength(bodyTemplate, nextRecipient)
  if not bodyTemplate then return 0 end
  if not nextRecipient then return #bodyTemplate end
  return #(expandNamePlaceholders(bodyTemplate, shortRecipientName(nextRecipient)))
end

local function normalizeRecipient(name)
  if not name or name == "" then return nil end
  if Ambiguate then
    return Ambiguate(name, "short")
  end
  local dash = name:find("-", 1, true)
  if dash then
    local realm = name:sub(dash + 1)
    if realm and GetRealmName and realm == GetRealmName() then
      return name:sub(1, dash - 1)
    end
  end
  return name
end

local function playerShortName()
  local name = UnitName and UnitName("player")
  if not name then return nil end
  return normalizeRecipient(name)
end

local function mailboxOpen()
  return MailFrame and MailFrame:IsShown()
end

local function formatPostage(copper)
  copper = math.max(0, copper or 0)
  local silver = math.floor(copper / 100)
  local c = copper % 100
  if silver > 0 and c > 0 then
    return ("%ds %dc"):format(silver, c)
  end
  if silver > 0 then
    return ("%ds"):format(silver)
  end
  return ("%dc"):format(c)
end

local function queueCounts()
  local db = mailerDB()
  local queue = db.queue or {}
  local sentN, skippedN, remaining = 0, 0, 0
  for _, name in ipairs(queue) do
    if db.skipped and db.skipped[name] then
      skippedN = skippedN + 1
    elseif db.sent and db.sent[name] then
      sentN = sentN + 1
    else
      remaining = remaining + 1
    end
  end
  return sentN, skippedN, remaining, #queue
end

function M:GetNextRecipient()
  local db = mailerDB()
  for _, name in ipairs(db.queue or {}) do
    if not (db.sent and db.sent[name]) and not (db.skipped and db.skipped[name]) then
      return name
    end
  end
  return nil
end

function M:GetCustomMail(recipient)
  local db = mailerDB()
  return db.customMails and db.customMails[recipient]
end

local function trimMailText(text)
  return (text or ""):gsub("^%s+", ""):gsub("%s+$", "")
end

function M:GetEffectiveMail(recipient)
  local custom = self:GetCustomMail(recipient)
  if custom then
    return custom.subject or "", custom.body or "", true
  end
  local db = mailerDB()
  return db.subject or "", db.body or "", false
end

local function syncMailBoxesToRecipient(nextName)
  if not subjectBox or not bodyBox then return end
  local db = mailerDB()
  updatingBoxes = true
  local custom = nextName and M:GetCustomMail(nextName)
  if custom then
    subjectBox:SetText(custom.subject or "")
    bodyBox:SetText(custom.body or "")
  else
    subjectBox:SetText(db.subject or "")
    bodyBox:SetText(db.body or "")
  end
  updatingBoxes = false
  displayedRecipient = nextName
end

local function invalidateDisplayedRecipient()
  displayedRecipient = nil
end

local function clearInFlightTimer()
  if inFlightTimer and inFlightTimer.Cancel then
    inFlightTimer:Cancel()
  end
  inFlightTimer = nil
end

local function setInFlight(target)
  inFlight = true
  inFlightTarget = target
  clearInFlightTimer()
  inFlightTimer = C_Timer.NewTimer(6, function()
    if inFlight then
      inFlight = false
      inFlightTarget = nil
      inFlightTimer = nil
      BE:Print("Mail send timed out — retry Send Next or use Skip Current.")
      M:RefreshUI()
    end
  end)
end

local function clearInFlight()
  inFlight = false
  inFlightTarget = nil
  clearInFlightTimer()
end

function M:RefreshUI()
  if not frame or not frame:IsShown() then return end

  if mailboxStatusText then
    if mailboxOpen() then
      mailboxStatusText:SetText("Mailbox open — ready")
      mailboxStatusText:SetTextColor(0.3, 0.95, 0.45)
    else
      mailboxStatusText:SetText("Open a mailbox to send")
      mailboxStatusText:SetTextColor(0.95, 0.55, 0.35)
    end
  end

  local nextName = self:GetNextRecipient()
  if nextName ~= displayedRecipient then
    syncMailBoxesToRecipient(nextName)
  end

  if bodyCountText and bodyBox then
    local _, effBody, isCustom = self:GetEffectiveMail(nextName)
    local bodyForCount = effBody
    if not isCustom and nextName then
      bodyForCount = expandNamePlaceholders(effBody, shortRecipientName(nextName))
    end
    local len = bodyForCount and #bodyForCount or 0
    if not isCustom and nextName then
      local template = bodyBox:GetText() or ""
      local boxLen = bodyBox:GetNumLetters() or #template
      local expandedLen = expandedBodyLength(template, nextName)
      if expandedLen > 500 then
        bodyCountText:SetText(("%d / 500 (sends as %d)"):format(boxLen, expandedLen))
        bodyCountText:SetTextColor(0.95, 0.35, 0.3)
      else
        bodyCountText:SetText(("%d / 500"):format(boxLen))
        bodyCountText:SetTextColor(0.54, 0.48, 0.35)
      end
    elseif len > 500 then
      bodyCountText:SetText(("%d / 500"):format(len))
      bodyCountText:SetTextColor(0.95, 0.35, 0.3)
    else
      bodyCountText:SetText(("%d / 500"):format(len))
      bodyCountText:SetTextColor(0.54, 0.48, 0.35)
    end
  end

  local db = mailerDB()
  local sentN, skippedN, remaining, total = queueCounts()
  if queueStatusText then
    local line = ""
    if db.customMails then
      line = "[Custom Queue] "
    end
    line = line .. ("Sent %d / %d (%d skipped)"):format(sentN, total, skippedN)
    if nextName then
      line = line .. (" — Next: %s"):format(nextName)
    elseif total > 0 and remaining == 0 then
      line = line .. " — Queue complete"
    else
      line = line .. " — Load guild roster to begin"
    end
    local postage = formatPostage(remaining * POSTAGE_COPPER)
    line = line .. (" — Est. postage remaining: %s"):format(postage)
    queueStatusText:SetText(line)
  end

  if sendBtn then
    local label = sendBtn.beLabel
    local canSend = not inFlight and mailboxOpen() and nextName ~= nil
    local subjRaw, bodyRaw = self:GetEffectiveMail(nextName)
    local subj = trimMailText(subjRaw)
    local body = trimMailText(bodyRaw)
    canSend = canSend and subj ~= "" and body ~= ""
    sendBtn:SetEnabled(canSend)
    if label then
      if nextName and not inFlight then
        label:SetText(("Send to %s"):format(nextName))
      else
        label:SetText("Send Next")
      end
      if canSend then
        label:SetTextColor(unpack(BE_COLOR_INK))
      else
        label:SetTextColor(0.45, 0.4, 0.32)
      end
    end
  end

  if resetBtn and resetBtn.beLabel then
    if resetConfirmUntil > time() then
      resetBtn.beLabel:SetText("Confirm Reset?")
    else
      resetConfirmUntil = 0
      resetBtn.beLabel:SetText("Reset Progress")
    end
  end
end

local function requestGuildRoster()
  if SetGuildRosterShowOffline then
    SetGuildRosterShowOffline(true)
  end
  if C_GuildInfo and C_GuildInfo.GuildRoster then
    C_GuildInfo.GuildRoster()
  elseif GuildRoster then
    GuildRoster()
  end
end

function M:ApplyRosterToQueue()
  if not IsInGuild() then
    BE:Print("You must be in a guild to load the roster.")
    return
  end
  local db = mailerDB()
  local seen = {}
  local queue = {}
  local skippedSelf = false
  local selfName = playerShortName()
  local n = GetNumGuildMembers and GetNumGuildMembers() or 0
  for i = 1, n do
    local name = GetGuildRosterInfo(i)
    local recipient = normalizeRecipient(name)
    if recipient and recipient ~= "" then
      local key = recipient:lower()
      if not seen[key] then
        seen[key] = true
        if selfName and key == selfName:lower() then
          skippedSelf = true
        else
          queue[#queue + 1] = recipient
        end
      end
    end
  end
  table.sort(queue, function(a, b) return a:lower() < b:lower() end)
  db.queue = queue
  db.customMails = nil
  db.customBatchId = nil
  invalidateDisplayedRecipient()
  syncMailBoxesToRecipient(self:GetNextRecipient())
  BE:Print(("Guild Mailer: %d recipient(s) queued."):format(#queue))
  if skippedSelf then
    BE:Print("Your own character was omitted — WoW cannot mail yourself.")
  end
  self:RefreshUI()
end

function M:LoadGuildRoster()
  if not IsInGuild() then
    BE:Print("You must be in a guild to load the roster.")
    return
  end
  rosterLoadPending = true
  requestGuildRoster()
  self:ApplyRosterToQueue()
end

function M:LoadCustomQueue()
  local source = BE.LocalCustomQueue
  if not source or type(source) ~= "table" then
    BE:Print("No local custom mail queue found.")
    return
  end

  local batchId = source.batchId or BE.LocalCustomQueueBatchId
  local selfName = playerShortName()
  local queue = {}
  local customMails = {}
  local seen = {}
  local skippedSelf = false
  local entryCount = 0

  for _, entry in ipairs(source) do
    if type(entry) == "table" and entry.to then
      entryCount = entryCount + 1
      local recipient = normalizeRecipient(entry.to)
      if recipient and recipient ~= "" then
        local key = recipient:lower()
        if selfName and key == selfName:lower() then
          skippedSelf = true
        elseif not seen[key] then
          seen[key] = true
          queue[#queue + 1] = recipient
          customMails[recipient] = {
            subject = entry.subject or "",
            body = entry.body or "",
          }
        end
      end
    end
  end

  if entryCount == 0 or #queue == 0 then
    BE:Print("No local custom mail queue found.")
    return
  end

  local db = mailerDB()
  local wasCustom = db.customMails ~= nil
  local oldBatch = db.customBatchId
  if batchId ~= oldBatch or not wasCustom then
    db.sent = {}
    db.skipped = {}
  end

  db.queue = queue
  db.customMails = customMails
  db.customBatchId = batchId
  invalidateDisplayedRecipient()
  BE:Print(("Guild Mailer: %d custom recipient(s) queued."):format(#queue))
  if skippedSelf then
    BE:Print("Your own character was omitted — WoW cannot mail yourself.")
  end
  if batchId then
    BE:Print(("Custom queue batch: %s"):format(tostring(batchId)))
  end
  self:RefreshUI()
end

function M:SkipCurrent()
  local name = self:GetNextRecipient()
  if not name then
    BE:Print("No pending recipient to skip.")
    return
  end
  local db = mailerDB()
  db.skipped = db.skipped or {}
  db.skipped[name] = true
  if inFlight and inFlightTarget == name then
    clearInFlight()
  end
  BE:Print(("Skipped %s."):format(name))
  self:RefreshUI()
end

function M:ResetProgress()
  local now = time()
  if resetConfirmUntil <= now then
    resetConfirmUntil = now + 5
    self:RefreshUI()
    C_Timer.After(5, function()
      if resetConfirmUntil > 0 and time() >= resetConfirmUntil then
        resetConfirmUntil = 0
        M:RefreshUI()
      end
    end)
    BE:Print('Click "Confirm Reset?" again within 5 seconds to clear sent/skipped progress.')
    return
  end
  resetConfirmUntil = 0
  local db = mailerDB()
  db.sent = {}
  db.skipped = {}
  clearInFlight()
  BE:Print("Guild Mailer progress reset (subject and body kept).")
  self:RefreshUI()
end

function M:Toggle()
  if not BE:IsOfficer() then
    BE:Print("Guild Mailer is for guild officers only.")
    return
  end
  -- Re-hook mail events in case guild rank was not ready at PLAYER_LOGIN.
  self:HookEvents()
  if frame and frame:IsShown() then
    frame:Hide()
    return
  end
  self:BuildFrame()
  frame:Show()
end

function M:BuildFrame()
  if frame then return end

  frame = BE.UI:CreateGuildFrame("BEMailerFrame", 520, 592)
  BE.UI:CreateFrameHeading(frame, "Guild Mailer")

  frame:HookScript("OnHide", function()
    clearEditFocusWithin(frame)
    resetConfirmUntil = 0
  end)
  frame:SetScript("OnShow", function()
    M:RefreshUI()
  end)

  local cursorY = frame.beContentTop - 28

  local subLabel = frame:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  subLabel:SetPoint("TOPLEFT", PAD_X, cursorY)
  subLabel:SetJustifyH("LEFT")
  subLabel:SetTextColor(unpack(BE_COLOR_GOLD))
  subLabel:SetText("Subject")
  cursorY = cursorY - 22

  subjectBox = CreateFrame("EditBox", nil, frame, "InputBoxTemplate")
  subjectBox:SetSize(CONTENT_W, 22)
  subjectBox:SetPoint("TOPLEFT", PAD_X, cursorY)
  subjectBox:SetMaxLetters(64)
  configureEditBox(subjectBox, function(self)
    if updatingBoxes then return end
    local text = self:GetText() or ""
    local nextName = M:GetNextRecipient()
    local custom = nextName and M:GetCustomMail(nextName)
    local db = mailerDB()
    if custom and db.customMails and db.customMails[nextName] then
      db.customMails[nextName].subject = text
    else
      db.subject = text
    end
    M:RefreshUI()
  end)
  subjectBox:SetText(mailerDB().subject or "")
  cursorY = cursorY - 34

  local bodyLabel = frame:CreateFontString(nil, "OVERLAY", "GameFontNormal")
  bodyLabel:SetPoint("TOPLEFT", PAD_X, cursorY)
  bodyLabel:SetJustifyH("LEFT")
  bodyLabel:SetTextColor(unpack(BE_COLOR_GOLD))
  bodyLabel:SetText("Message body")
  bodyCountText = frame:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  bodyCountText:SetPoint("TOPRIGHT", -PAD_X, cursorY)
  bodyCountText:SetJustifyH("RIGHT")
  bodyCountText:SetTextColor(0.54, 0.48, 0.35)
  bodyNameHintText = frame:CreateFontString(nil, "OVERLAY", "GameFontDisableSmall")
  bodyNameHintText:SetPoint("TOPRIGHT", -PAD_X, cursorY - 14)
  bodyNameHintText:SetJustifyH("RIGHT")
  bodyNameHintText:SetTextColor(0.42, 0.38, 0.28)
  bodyNameHintText:SetText("Use {name} for recipient's name")
  cursorY = cursorY - 34

  local bodyBorder = CreateFrame("Frame", nil, frame, "BackdropTemplate")
  bodyBorder:SetSize(CONTENT_W, 168)
  bodyBorder:SetPoint("TOPLEFT", PAD_X, cursorY)
  bodyBorder:SetBackdrop(BORDER_BACKDROP)
  bodyBorder:SetBackdropColor(0.08, 0.05, 0.02, 0.9)
  bodyBorder:SetBackdropBorderColor(BE_COLOR_GOLD[1], BE_COLOR_GOLD[2], BE_COLOR_GOLD[3], 0.85)

  local scroll = CreateFrame("ScrollFrame", nil, bodyBorder, "UIPanelScrollFrameTemplate")
  scroll:SetPoint("TOPLEFT", 6, -6)
  scroll:SetPoint("BOTTOMRIGHT", -28, 6)
  local scrollChild = CreateFrame("Frame", nil, scroll)
  scrollChild:SetWidth(CONTENT_W - 40)
  scrollChild:SetHeight(1)
  scroll:SetScrollChild(scrollChild)

  bodyBox = CreateFrame("EditBox", nil, scrollChild)
  bodyBox:SetMultiLine(true)
  bodyBox:SetFontObject(ChatFontNormal)
  bodyBox:SetWidth(CONTENT_W - 44)
  bodyBox:SetPoint("TOPLEFT", 0, 0)
  bodyBox:SetMaxLetters(500)
  bodyBox:SetTextInsets(4, 4, 4, 4)
  configureEditBox(bodyBox, function(self)
    if updatingBoxes then return end
    local text = self:GetText() or ""
    local nextName = M:GetNextRecipient()
    local custom = nextName and M:GetCustomMail(nextName)
    local db = mailerDB()
    if custom and db.customMails and db.customMails[nextName] then
      db.customMails[nextName].body = text
    else
      db.body = text
    end
    local h = math.max(140, self:GetHeight() + 12)
    scrollChild:SetHeight(h)
    M:RefreshUI()
  end)
  bodyBox:SetText(mailerDB().body or "")
  bodyBox:SetScript("OnCursorChanged", function(self)
    local h = math.max(140, self:GetHeight() + 12)
    scrollChild:SetHeight(h)
  end)
  scrollChild:SetHeight(math.max(140, bodyBox:GetHeight() + 12))

  cursorY = cursorY - 182

  mailboxStatusText = frame:CreateFontString(nil, "OVERLAY", "GameFontHighlight")
  mailboxStatusText:SetPoint("TOPLEFT", PAD_X, cursorY)
  mailboxStatusText:SetWidth(CONTENT_W)
  mailboxStatusText:SetJustifyH("LEFT")
  cursorY = cursorY - 20

  queueStatusText = frame:CreateFontString(nil, "OVERLAY", "GameFontHighlightSmall")
  queueStatusText:SetPoint("TOPLEFT", PAD_X, cursorY)
  queueStatusText:SetWidth(CONTENT_W)
  queueStatusText:SetJustifyH("LEFT")
  queueStatusText:SetTextColor(unpack(BE_COLOR_INK))
  cursorY = cursorY - 36

  sendBtn = BE.UI:CreateGoldButton(frame, "Send Next", CONTENT_W)
  sendBtn:SetPoint("TOPLEFT", PAD_X, cursorY)
  for i = 1, sendBtn:GetNumRegions() do
    local r = select(i, sendBtn:GetRegions())
    if r and r:GetObjectType() == "FontString" then
      sendBtn.beLabel = r
      break
    end
  end
  sendBtn:SetScript("OnClick", function()
    if inFlight then return end
    if not mailboxOpen() then
      BE:Print("Open a mailbox before sending.")
      M:RefreshUI()
      return
    end
    local nextName = M:GetNextRecipient()
    if not nextName then
      BE:Print("No recipients left in the queue.")
      M:RefreshUI()
      return
    end
    local subjRaw, bodyRaw, isCustom = M:GetEffectiveMail(nextName)
    local subject = trimMailText(subjRaw)
    local body = trimMailText(bodyRaw)
    if subject == "" or body == "" then
      BE:Print("Subject and body are required.")
      M:RefreshUI()
      return
    end
    local sendSubject, sendBody
    if isCustom then
      sendSubject = subject
      sendBody = body
    else
      local shortName = shortRecipientName(nextName)
      sendSubject = expandNamePlaceholders(subject, shortName)
      sendBody = expandNamePlaceholders(body, shortName)
    end
    setInFlight(nextName)
    M:RefreshUI()
    SendMail(nextName, sendSubject, sendBody)
  end)
  cursorY = cursorY - 34

  local BTN_W = math.floor((CONTENT_W - 16) / 2)
  local loadBtn = BE.UI:CreateGoldButton(frame, "Load Guild Roster", BTN_W)
  loadBtn:SetPoint("TOPLEFT", PAD_X, cursorY)
  loadBtn:SetScript("OnClick", function() M:LoadGuildRoster() end)

  local customBtn = BE.UI:CreateGoldButton(frame, "Load Custom Queue", BTN_W)
  customBtn:SetPoint("TOPLEFT", PAD_X + BTN_W + 16, cursorY)
  customBtn:SetScript("OnClick", function() M:LoadCustomQueue() end)

  cursorY = cursorY - 34

  local skipBtn = BE.UI:CreateGoldButton(frame, "Skip Current", BTN_W)
  skipBtn:SetPoint("TOPLEFT", PAD_X, cursorY)
  skipBtn:SetScript("OnClick", function() M:SkipCurrent() end)

  resetBtn = BE.UI:CreateGoldButton(frame, "Reset Progress", BTN_W)
  resetBtn:SetPoint("TOPLEFT", PAD_X + BTN_W + 16, cursorY)
  for i = 1, resetBtn:GetNumRegions() do
    local r = select(i, resetBtn:GetRegions())
    if r and r:GetObjectType() == "FontString" then
      resetBtn.beLabel = r
      break
    end
  end
  resetBtn:SetScript("OnClick", function() M:ResetProgress() end)
end

function M:HookEvents()
  if self._eventsHooked then return end
  if not BE:IsOfficer() then return end
  self._eventsHooked = true

  BE.On("MAIL_SHOW", function()
    if not BE:IsOfficer() then return end
    M:RefreshUI()
  end)

  BE.On("MAIL_CLOSED", function()
    if not BE:IsOfficer() then return end
    M:RefreshUI()
  end)

  BE.On("GUILD_ROSTER_UPDATE", function()
    if not BE:IsOfficer() then return end
    if rosterLoadPending then
      rosterLoadPending = false
      M:ApplyRosterToQueue()
    end
  end)

  BE.On("MAIL_SEND_SUCCESS", function()
    if not BE:IsOfficer() then return end
    if not inFlight or not inFlightTarget then
      M:RefreshUI()
      return
    end
    local db = mailerDB()
    db.sent = db.sent or {}
    db.sent[inFlightTarget] = time()
    local who = inFlightTarget
    clearInFlight()
    BE:Print(("Mail sent to %s."):format(who))
    M:RefreshUI()
  end)

  BE.On("MAIL_FAILED", function()
    if not BE:IsOfficer() then return end
    if inFlight then
      local who = inFlightTarget or "?"
      clearInFlight()
      BE:Print(("Mail to %s failed — fix the issue, then Send Next or Skip Current."):format(who))
    end
    M:RefreshUI()
  end)
end