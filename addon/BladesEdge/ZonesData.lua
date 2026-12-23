-- Classic / WoW Forever Alliance & contested questing zones with typical level bands.
BE_QUEST_ZONES = BE_QUEST_ZONES or {}
wipe(BE_QUEST_ZONES)

local function z(name, minLevel, maxLevel, continent)
  BE_QUEST_ZONES[#BE_QUEST_ZONES + 1] = {
    name = name,
    minLevel = minLevel,
    maxLevel = maxLevel,
    continent = continent,
  }
end

-- Eastern Kingdoms (Alliance-friendly + contested)
z("Elwynn Forest", 1, 10, "Eastern Kingdoms")
z("Dun Morogh", 1, 10, "Eastern Kingdoms")
z("Teldrassil", 1, 10, "Kalimdor")
z("Westfall", 10, 20, "Eastern Kingdoms")
z("Loch Modan", 10, 20, "Eastern Kingdoms")
z("Darkshore", 10, 20, "Kalimdor")
z("Redridge Mountains", 15, 25, "Eastern Kingdoms")
z("Wetlands", 20, 30, "Eastern Kingdoms")
z("Duskwood", 20, 30, "Eastern Kingdoms")
z("Ashenvale", 18, 30, "Kalimdor")
z("Stonetalon Mountains", 15, 27, "Kalimdor")
z("Hillsbrad Foothills", 20, 30, "Eastern Kingdoms")
z("Arathi Highlands", 30, 40, "Eastern Kingdoms")
z("Stranglethorn Vale", 30, 45, "Eastern Kingdoms")
z("Desolace", 30, 40, "Kalimdor")
z("Dustwallow Marsh", 35, 45, "Kalimdor")
z("Badlands", 35, 45, "Eastern Kingdoms")
z("Swamp of Sorrows", 35, 45, "Eastern Kingdoms")
z("Feralas", 40, 50, "Kalimdor")
z("Tanaris", 40, 50, "Kalimdor")
z("The Hinterlands", 40, 50, "Eastern Kingdoms")
z("Searing Gorge", 45, 50, "Eastern Kingdoms")
z("Azshara", 45, 55, "Kalimdor")
z("Un'Goro Crater", 48, 55, "Kalimdor")
z("Felwood", 48, 55, "Kalimdor")
z("Burning Steppes", 50, 58, "Eastern Kingdoms")
z("Western Plaguelands", 50, 58, "Eastern Kingdoms")
z("Eastern Plaguelands", 53, 60, "Eastern Kingdoms")
z("Winterspring", 53, 60, "Kalimdor")
z("Silithus", 55, 60, "Kalimdor")
z("Deadwind Pass", 55, 60, "Eastern Kingdoms")
z("Blasted Lands", 45, 55, "Eastern Kingdoms")
z("Thousand Needles", 25, 35, "Kalimdor")
z("The Barrens", 10, 25, "Kalimdor")
z("Riverglades", 40, 50, "Eastern Kingdoms")

BE_QUEST_ZONE_BY_NAME = BE_QUEST_ZONE_BY_NAME or {}
wipe(BE_QUEST_ZONE_BY_NAME)
for _, zone in ipairs(BE_QUEST_ZONES) do
  BE_QUEST_ZONE_BY_NAME[zone.name:lower()] = zone
end

function BE_FindQuestZone(zoneName)
  if not zoneName or zoneName == "" then return nil end
  local exact = BE_QUEST_ZONE_BY_NAME[zoneName:lower()]
  if exact then return exact end
  for _, zone in ipairs(BE_QUEST_ZONES) do
    if zone.name:lower():find(zoneName:lower(), 1, true) then
      return zone
    end
  end
  return nil
end
