BE = BE or {}

local PREFIX = "|cFFC9961A[Blades Edge]|r"

function BE:Print(msg)
  if not msg or msg == "" then return end
  print(("%s %s"):format(PREFIX, msg))
end

function BE:PrintOnce(key, msg)
  self._printOnce = self._printOnce or {}
  if self._printOnce[key] then return end
  self._printOnce[key] = true
  self:Print(msg)
end