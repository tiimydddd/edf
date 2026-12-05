export const TAU_UPGRADED_LUA = `-- tau mini+ 圣诞防坑增强版 (Tornado Alley Ultimate)
-- 特性: 清晰状态/地图物品清单 | 快速避重换服 | 碎片锁+大厅保底防误跳 | 眼镜招Chad | Idol/Fullbright | 12月圣诞UI
print("[tau] christmas v2 start")

pcall(function()
    if not game:IsLoaded() then game.Loaded:Wait() end
end)

local Players = game:GetService("Players")
local LP = Players.LocalPlayer or Players.PlayerAdded:Wait()
local SG = game:GetService("StarterGui")
local UIS = game:GetService("UserInputService")
local VU = game:GetService("VirtualUser")
local TS = game:GetService("TeleportService")
local HS = game:GetService("HttpService")
local Lighting = game:GetService("Lighting")
local PLACE = 2313058949
local SAVE_FILE = "tau_mini_xmas_save.json"

local C = {
    Auto = false,
    OnlyFrag = false,          -- 关 = 同时捡神秘眼镜(有概率触发 Chad 掉碎片)
    AutoIdol = true,           -- 自动捡 Idol (默认避开 Cursed Idol)
    SkipCursedIdol = true,
    Fullbright = true,         -- 去血月暗光/浓雾
    ESP = true,
    AutoHop = true,
    FastHop = true,            -- 地图普通物资刷新且无碎片时快速换服
    SkipSpecialMode = false,   -- 带防坑保护: 仅当无碎片锁且大厅<保底阈值才跳 Trollnado/Skirmish/Doomsday
    LobbyProtectAt = 1,        -- 大厅碎片 >= 该值时禁止换服 (防把快开的房间跳丢)
    MinStaySec = 20,           -- 快速检测最短停留秒数 (避免等太久)
    AFK = true,
    Rejoin = true,
    AutoHelp = true,
    ReloadUrl = "",            -- 可选: 填入你托管脚本的 raw URL 用于 queue_on_teleport 自动重载
}

local FragN = {"Blood Moon Fragment", "BloodMoonFragment", "血月碎片", "BloodMoon Fragment"}
local GlassN = {"Mysterious Sunglasses", "Mysterious Glasses", "Sunglasses", "Mysterious Shades", "神秘眼镜", "墨镜"}
local IdolN = {"Idol", "Holy Idol", "Ancient Idol"}
local CursedIdolN = {"Cursed Idol", "CursedIdol"}
local KeyN = {"Shelter Key", "ShelterKey", "Key", "Bunker Key", "钥匙"}
local ShelN = {"Shelter", "Bunker", "ControlRoom", "Control Room", "避难所", "ShelterEntrance"}
local LootHintN = {"Medkit", "FirstAid", "Radar", "Flashlight", "Battery", "Food", "Water", "Crate", "Supply", "Loot"}
local SpecialNoFragModes = {"trollnado", "skirmish", "doomsday"}

local kF, kG, kI, kCI, kK, kLoot = {}, {}, {}, {}, {}, {}
local myF, gotG, gotI = 0, false, false
local serverFrag = 0
local NEED_FRAG = 5
local currentModeName = "Standard"
local isSpecialMode = false
local lastLobbyRead = 0
local tried = {}
local isMin = false
local serverJoinTime = tick()
local emptyScanStreak = 0
local foundThisRound = false
local sawLootThisRound = false
local lockNoHop = false
local rejoining = false
local pendingHop = false
local kickHandled = false
local lastFullScan = 0
local lastHelpFire = 0
local lastLootTick = 0
local lastEspTick = 0
local lastAfkTick = 0
local lastEspKey = ""
local visitedJobIds = {}
visitedJobIds[game.JobId] = tick()

local function N(msg)
    pcall(function()
        SG:SetCore("SendNotification", {Title = "🎄 tau mini+ 圣诞版", Text = tostring(msg), Duration = 2.5})
    end)
    print("[tau]", msg)
end

local function inL(name, list)
    local n = string.lower(tostring(name or ""))
    for _, v in ipairs(list) do
        local lv = string.lower(v)
        if n == lv or string.find(n, lv, 1, true) then return true end
    end
    return false
end

local function nameLooksFrag(name)
    local n = string.lower(tostring(name or ""))
    if inL(name, FragN) then return true end
    if (string.find(n, "fragment", 1, true) or string.find(n, "碎片", 1, true))
        and (string.find(n, "blood", 1, true) or string.find(n, "moon", 1, true) or string.find(n, "血月", 1, true)) then
        return true
    end
    return false
end

local function isF(o)
    if not o or not o.Parent then return false end
    if not nameLooksFrag(o.Name) then return false end
    if o.Parent ~= workspace and nameLooksFrag(o.Parent.Name) then return false end
    return true
end

local function isG(o)
    if not o or not o.Parent then return false end
    if not inL(o.Name, GlassN) then return false end
    if inL(o.Parent.Name, GlassN) then return false end
    return true
end

local function isCursedIdol(o)
    if not o or not o.Parent then return false end
    return inL(o.Name, CursedIdolN)
end

local function isIdol(o)
    if not o or not o.Parent or isCursedIdol(o) then return false end
    return inL(o.Name, IdolN)
end

local function isKey(o)
    if not o or not o.Parent then return false end
    return inL(o.Name, KeyN)
end

local function isNormalLoot(o)
    if not o or not o.Parent then return false end
    return inL(o.Name, LootHintN)
end

local function HRP()
    local c = LP.Character
    return c and c:FindFirstChild("HumanoidRootPart")
end

local function best(o)
    if not o then return nil end
    local ok, res = pcall(function()
        if o:IsA("BasePart") then return o end
        local pr = o:FindFirstChildWhichIsA("ProximityPrompt", true)
        if pr and pr.Parent and pr.Parent:IsA("BasePart") then return pr.Parent end
        return o:FindFirstChildWhichIsA("BasePart", true)
    end)
    return ok and res or nil
end

local function markHasFrag(reason)
    foundThisRound = true
    sawLootThisRound = true
    lockNoHop = true
    if pendingHop then
        pendingHop = false
        N("取消换服: " .. tostring(reason or "有碎片"))
    end
end

local function hasFragLock()
    return lockNoHop or foundThisRound or myF > 0 or gotG
end

local function isLobbyProtected()
    return serverFrag >= (C.LobbyProtectAt or 1)
end

local function isHopBlocked()
    return hasFragLock() or isLobbyProtected()
end

local function resetRoundState(reason)
    foundThisRound = false
    sawLootThisRound = false
    lockNoHop = false
    myF = 0
    gotG = false
    gotI = false
    emptyScanStreak = 0
    serverJoinTime = tick()
    N("新回合已重置状态锁 (" .. tostring(reason or "Map") .. ")")
end

-- ===== 随几月几日自动切换主题 =====
local function getDateTheme()
    local d = os.date("*t")
    local m, day = d.month, d.day
    local dateStr = string.format("%d月%d日", m, day)
    if m == 12 then
        local tag = (day >= 24 and day <= 26) and "圣诞节" or (day == 31 and "跨年夜" or "圣诞季")
        return { Name = dateStr .. " · " .. tag, Bg = Color3.fromRGB(17, 25, 23), Top = Color3.fromRGB(127, 29, 29), Tab = Color3.fromRGB(23, 34, 31), Accent = Color3.fromRGB(185, 28, 28), On = Color3.fromRGB(22, 163, 74), Border = Color3.fromRGB(217, 119, 6), Text = Color3.fromRGB(254, 243, 199) }
    elseif (m == 1 and (day <= 3 or day >= 20)) or (m == 2 and day <= 20 and day ~= 14) then
        local tag = (m == 1 and day <= 3) and "元旦" or "新春"
        return { Name = dateStr .. " · " .. tag, Bg = Color3.fromRGB(27, 17, 19), Top = Color3.fromRGB(153, 27, 27), Tab = Color3.fromRGB(36, 22, 25), Accent = Color3.fromRGB(220, 38, 38), On = Color3.fromRGB(217, 119, 6), Border = Color3.fromRGB(245, 158, 11), Text = Color3.fromRGB(254, 243, 199) }
    elseif m == 2 and day == 14 then
        return { Name = dateStr .. " · 情人节", Bg = Color3.fromRGB(27, 18, 26), Top = Color3.fromRGB(157, 23, 77), Tab = Color3.fromRGB(36, 24, 34), Accent = Color3.fromRGB(190, 24, 93), On = Color3.fromRGB(219, 39, 119), Border = Color3.fromRGB(244, 114, 182), Text = Color3.fromRGB(252, 231, 243) }
    elseif (m == 10 and day >= 24) or (m == 11 and day <= 2) then
        return { Name = dateStr .. " · 万圣夜", Bg = Color3.fromRGB(26, 20, 16), Top = Color3.fromRGB(154, 52, 18), Tab = Color3.fromRGB(35, 27, 21), Accent = Color3.fromRGB(234, 88, 12), On = Color3.fromRGB(234, 88, 12), Border = Color3.fromRGB(251, 146, 60), Text = Color3.fromRGB(255, 237, 213) }
    elseif m >= 3 and m <= 5 then
        return { Name = dateStr .. " · 春季", Bg = Color3.fromRGB(17, 27, 24), Top = Color3.fromRGB(6, 95, 70), Tab = Color3.fromRGB(23, 36, 32), Accent = Color3.fromRGB(5, 150, 105), On = Color3.fromRGB(16, 185, 129), Border = Color3.fromRGB(52, 211, 153), Text = Color3.fromRGB(209, 250, 229) }
    elseif m >= 6 and m <= 8 then
        return { Name = dateStr .. " · 盛夏", Bg = Color3.fromRGB(17, 24, 34), Top = Color3.fromRGB(3, 105, 161), Tab = Color3.fromRGB(23, 32, 46), Accent = Color3.fromRGB(2, 132, 199), On = Color3.fromRGB(14, 165, 233), Border = Color3.fromRGB(56, 189, 248), Text = Color3.fromRGB(224, 242, 254) }
    else
        return { Name = dateStr .. " · 常规", Bg = Color3.fromRGB(18, 22, 32), Top = Color3.fromRGB(30, 41, 59), Tab = Color3.fromRGB(26, 34, 48), Accent = Color3.fromRGB(59, 130, 246), On = Color3.fromRGB(34, 197, 94), Border = Color3.fromRGB(100, 116, 139), Text = Color3.fromRGB(241, 245, 249) }
    end
end
local Theme = getDateTheme()

pcall(function()
    local pg = LP:FindFirstChild("PlayerGui")
    if pg then
        local old = pg:FindFirstChild("tau_mini_xmas")
        if old then old:Destroy() end
    end
end)

local Gui = Instance.new("ScreenGui")
Gui.Name = "tau_mini_xmas"
Gui.ResetOnSpawn = false
Gui.DisplayOrder = 999999
Gui.IgnoreGuiInset = true
pcall(function()
    local pg = LP:FindFirstChild("PlayerGui") or LP:WaitForChild("PlayerGui", 8)
    if pg then Gui.Parent = pg end
end)
if not Gui.Parent then
    pcall(function() if typeof(gethui) == "function" then Gui.Parent = gethui() end end)
end
if not Gui.Parent then
    pcall(function() Gui.Parent = game:GetService("CoreGui") end)
end
if not Gui.Parent then return end

local Main = Instance.new("Frame")
Main.Size = UDim2.new(0, 316, 0, 480)
Main.Position = UDim2.new(0, 12, 0.16, 0)
Main.BackgroundColor3 = Theme.Bg
Main.BorderSizePixel = 0
Main.Active = true
Main.Parent = Gui
Instance.new("UICorner", Main).CornerRadius = UDim.new(0, 10)
local stroke = Instance.new("UIStroke", Main)
stroke.Color = Theme.Border
stroke.Thickness = 1.2
stroke.Transparency = 0.35

local TB = Instance.new("Frame")
TB.Size = UDim2.new(1, 0, 0, 32)
TB.BackgroundColor3 = Theme.Top
TB.BorderSizePixel = 0
TB.Parent = Main
Instance.new("UICorner", TB).CornerRadius = UDim.new(0, 10)

local Title = Instance.new("TextLabel")
Title.Size = UDim2.new(1, -60, 1, 0)
Title.Position = UDim2.new(0, 10, 0, 0)
Title.BackgroundTransparency = 1
Title.Text = "tau mini+ · " .. Theme.Name
Title.TextColor3 = Theme.Text
Title.Font = Enum.Font.GothamBold
Title.TextSize = 12
Title.TextXAlignment = Enum.TextXAlignment.Left
Title.Parent = TB

local MinB = Instance.new("TextButton")
MinB.Size = UDim2.new(0, 22, 0, 22)
MinB.Position = UDim2.new(1, -50, 0, 5)
MinB.BackgroundColor3 = Theme.Tab
MinB.Text = "-"
MinB.TextColor3 = Color3.new(1, 1, 1)
MinB.Font = Enum.Font.GothamBold
MinB.TextSize = 14
MinB.Parent = TB
Instance.new("UICorner", MinB).CornerRadius = UDim.new(0, 5)

local ClB = Instance.new("TextButton")
ClB.Size = UDim2.new(0, 22, 0, 22)
ClB.Position = UDim2.new(1, -25, 0, 5)
ClB.BackgroundColor3 = Theme.Accent
ClB.Text = "x"
ClB.TextColor3 = Color3.new(1, 1, 1)
ClB.Font = Enum.Font.GothamBold
ClB.TextSize = 13
ClB.Parent = TB
Instance.new("UICorner", ClB).CornerRadius = UDim.new(0, 5)

local TabBar = Instance.new("Frame")
TabBar.Size = UDim2.new(1, -12, 0, 26)
TabBar.Position = UDim2.new(0, 6, 0, 36)
TabBar.BackgroundColor3 = Theme.Tab
TabBar.BorderSizePixel = 0
TabBar.Parent = Main
Instance.new("UICorner", TabBar).CornerRadius = UDim.new(0, 6)
local tabLay = Instance.new("UIListLayout", TabBar)
tabLay.FillDirection = Enum.FillDirection.Horizontal
tabLay.Padding = UDim.new(0, 4)

local function mkTab(name)
    local b = Instance.new("TextButton")
    b.Size = UDim2.new(0, 72, 1, -4)
    b.BackgroundColor3 = Theme.Tab
    b.Text = name
    b.TextColor3 = Color3.fromRGB(180, 195, 190)
    b.Font = Enum.Font.GothamBold
    b.TextSize = 11
    b.Parent = TabBar
    Instance.new("UICorner", b).CornerRadius = UDim.new(0, 5)
    return b
end

local T1 = mkTab("主页")
local T2 = mkTab("地图物品")
local T3 = mkTab("传送/求救")
local T4 = mkTab("储存")

local Content = Instance.new("Frame")
Content.Size = UDim2.new(1, -12, 1, -70)
Content.Position = UDim2.new(0, 6, 0, 66)
Content.BackgroundTransparency = 1
Content.Parent = Main

local Pages = {}
local function mkPage(name)
    local p = Instance.new("ScrollingFrame")
    p.Name = name
    p.Size = UDim2.new(1, 0, 1, 0)
    p.BackgroundTransparency = 1
    p.BorderSizePixel = 0
    p.ScrollBarThickness = 3
    p.CanvasSize = UDim2.new(0, 0, 0, 560)
    p.Visible = false
    p.Parent = Content
    Pages[name] = p
    return p
end

local function mkL(par, y, text, col)
    local l = Instance.new("TextLabel")
    l.Size = UDim2.new(1, 0, 0, 16)
    l.Position = UDim2.new(0, 0, 0, y)
    l.BackgroundTransparency = 1
    l.Text = text
    l.TextColor3 = col or Color3.fromRGB(210, 220, 215)
    l.Font = Enum.Font.Gotham
    l.TextSize = 11
    l.TextXAlignment = Enum.TextXAlignment.Left
    l.Parent = par
    return l
end

local function mkTog(par, y, text, on)
    local row = Instance.new("Frame")
    row.Size = UDim2.new(1, 0, 0, 22)
    row.Position = UDim2.new(0, 0, 0, y)
    row.BackgroundTransparency = 1
    row.Parent = par
    local lb = Instance.new("TextLabel")
    lb.Size = UDim2.new(1, -44, 1, 0)
    lb.BackgroundTransparency = 1
    lb.Text = text
    lb.TextColor3 = Color3.fromRGB(228, 235, 232)
    lb.Font = Enum.Font.Gotham
    lb.TextSize = 11
    lb.TextXAlignment = Enum.TextXAlignment.Left
    lb.Parent = row
    local btn = Instance.new("TextButton")
    btn.Size = UDim2.new(0, 38, 0, 16)
    btn.Position = UDim2.new(1, -38, 0.5, -8)
    btn.BackgroundColor3 = on and Theme.On or Color3.fromRGB(55, 65, 62)
    btn.Text = ""
    btn.Parent = row
    Instance.new("UICorner", btn).CornerRadius = UDim.new(1, 0)
    local kn = Instance.new("Frame")
    kn.Size = UDim2.new(0, 12, 0, 12)
    kn.Position = on and UDim2.new(1, -14, 0.5, -6) or UDim2.new(0, 2, 0.5, -6)
    kn.BackgroundColor3 = Color3.new(1, 1, 1)
    kn.Parent = btn
    Instance.new("UICorner", kn).CornerRadius = UDim.new(1, 0)
    return btn, kn
end

local function setTog(btn, kn, on)
    if not btn or not kn then return end
    btn.BackgroundColor3 = on and Theme.On or Color3.fromRGB(55, 65, 62)
    kn.Position = on and UDim2.new(1, -14, 0.5, -6) or UDim2.new(0, 2, 0.5, -6)
end

local function mkBtn(par, y, text, col)
    local b = Instance.new("TextButton")
    b.Size = UDim2.new(1, 0, 0, 25)
    b.Position = UDim2.new(0, 0, 0, y)
    b.BackgroundColor3 = col or Color3.fromRGB(30, 58, 47)
    b.Text = text
    b.TextColor3 = Color3.new(1, 1, 1)
    b.Font = Enum.Font.GothamBold
    b.TextSize = 11
    b.Parent = par
    Instance.new("UICorner", b).CornerRadius = UDim.new(0, 6)
    return b
end

-- Page 1: 主页 (清晰分组状态)
local P1 = mkPage("主页")
P1.CanvasSize = UDim2.new(0, 0, 0, 440)
local StatusL = mkL(P1, 0, "状态: 关闭 | 模式: Standard", Color3.fromRGB(255, 110, 110))
local FragL = mkL(P1, 18, "血月碎片: 地图 0 | 本局 0 | 大厅 0/5", Color3.fromRGB(254, 215, 170))
local GlassL = mkL(P1, 36, "神秘眼镜: 无 | Idol: 0 | 钥匙: 0", Color3.fromRGB(165, 243, 252))
local HopL = mkL(P1, 54, "换服状态: 待命", Color3.fromRGB(147, 197, 253))

local Auto_tr, Auto_th = mkTog(P1, 78, "Auto 自动捡取", C.Auto)
local Only_tr, Only_th = mkTog(P1, 102, "只捡碎片 (关=也捡眼镜招Chad)", C.OnlyFrag)
local Idol_tr, Idol_th = mkTog(P1, 126, "自动捡 Idol (避开 Cursed)", C.AutoIdol)
local FB_tr, FB_th = mkTog(P1, 150, "Fullbright (夜视去血月暗光)", C.Fullbright)
local ESP_tr, ESP_th = mkTog(P1, 174, "物品 ESP 高亮", C.ESP)
local Hop_tr, Hop_th = mkTog(P1, 198, "空图快速换服 (过滤同服)", C.AutoHop)
local Skip_tr, Skip_th = mkTog(P1, 222, "无碎片跳过覆盖模式 (带保底)", C.SkipSpecialMode)
local AFK_tr, AFK_th = mkTog(P1, 246, "Anti-AFK 防踢", C.AFK)
local Rej_tr, Rej_th = mkTog(P1, 270, "断线重进 (有碎片会锁)", C.Rejoin)

local ShelB = mkBtn(P1, 300, "先拿钥匙 → 传送避难所", Color3.fromRGB(30, 64, 50))
local ResetB = mkBtn(P1, 330, "进入下一局 (清本局锁保留大厅)", Color3.fromRGB(55, 65, 81))
local HopNowB = mkBtn(P1, 360, "安全换服 (若无碎片且未达保底)", Color3.fromRGB(153, 27, 27))
mkL(P1, 392, "防坑规则: 有碎片/眼镜锁 或 大厅>=1/5 绝对不跳", Color3.fromRGB(251, 191, 36))

-- Page 2: 地图物品清单
local P2 = mkPage("地图物品")
P2.CanvasSize = UDim2.new(0, 0, 0, 360)
mkL(P2, 0, "=== 当前地图扫描清单 ===", Color3.fromRGB(251, 191, 36))
local RadarFragL = mkL(P2, 22, "血月碎片: 0 个", Color3.fromRGB(252, 165, 165))
local RadarGlassL = mkL(P2, 42, "神秘眼镜: 0 个", Color3.fromRGB(103, 232, 249))
local RadarIdolL = mkL(P2, 62, "Idol / Cursed: 0 / 0", Color3.fromRGB(196, 181, 253))
local RadarKeyL = mkL(P2, 82, "钥匙 / 避难所: 0 / 检测中", Color3.fromRGB(134, 239, 172))
local RadarLootL = mkL(P2, 102, "普通物资点: 0 个 (判断已刷新)", Color3.fromRGB(209, 213, 219))
local RadarModeL = mkL(P2, 122, "当前模式: Standard (可刷碎片)", Color3.fromRGB(147, 197, 253))
local ScanNowB = mkBtn(P2, 152, "立即全图扫描", Color3.fromRGB(30, 64, 50))

-- Page 3: 传送/求救
local P3 = mkPage("传送/求救")
P3.CanvasSize = UDim2.new(0, 0, 0, 380)
local Help_tr, Help_th = mkTog(P3, 0, "自动 CallForHelp", C.AutoHelp)
local HelpNowB = mkBtn(P3, 26, "立即 CallForHelp", Color3.fromRGB(127, 29, 29))
local HelpL = mkL(P3, 56, "求救: 待命", Color3.fromRGB(147, 197, 253))
mkL(P3, 78, "玩家列表 (点击传送):", Color3.fromRGB(251, 191, 36))
local PlrF = Instance.new("ScrollingFrame")
PlrF.Size = UDim2.new(1, 0, 0, 180)
PlrF.Position = UDim2.new(0, 0, 0, 98)
PlrF.BackgroundColor3 = Color3.fromRGB(22, 30, 28)
PlrF.BorderSizePixel = 0
PlrF.ScrollBarThickness = 3
PlrF.Parent = P3
Instance.new("UICorner", PlrF).CornerRadius = UDim.new(0, 6)
Instance.new("UIListLayout", PlrF).Padding = UDim.new(0, 2)
local RefPlrB = mkBtn(P3, 286, "刷新玩家列表", Color3.fromRGB(30, 58, 47))

-- Page 4: 储存
local P4 = mkPage("储存")
P4.CanvasSize = UDim2.new(0, 0, 0, 280)
mkL(P4, 0, "保存 / 读取圣诞版配置", Color3.fromRGB(147, 197, 253))
local SaveB = mkBtn(P4, 24, "保存设置", Color3.fromRGB(22, 163, 74))
local LoadB = mkBtn(P4, 56, "读取储存", Color3.fromRGB(30, 64, 50))
local SaveL = mkL(P4, 90, "储存: 未操作")

local function applyToggles()
    setTog(Auto_tr, Auto_th, C.Auto)
    setTog(Only_tr, Only_th, C.OnlyFrag)
    setTog(Idol_tr, Idol_th, C.AutoIdol)
    setTog(FB_tr, FB_th, C.Fullbright)
    setTog(ESP_tr, ESP_th, C.ESP)
    setTog(Hop_tr, Hop_th, C.AutoHop)
    setTog(Skip_tr, Skip_th, C.SkipSpecialMode)
    setTog(AFK_tr, AFK_th, C.AFK)
    setTog(Rej_tr, Rej_th, C.Rejoin)
    setTog(Help_tr, Help_th, C.AutoHelp)
end

local function refPlrList()
    for _, ch in ipairs(PlrF:GetChildren()) do
        if ch:IsA("TextButton") then ch:Destroy() end
    end
    local y = 0
    local list = {}
    for _, pl in ipairs(Players:GetPlayers()) do
        if pl ~= LP then table.insert(list, pl) end
    end
    table.sort(list, function(a, b) return a.Name:lower() < b.Name:lower() end)
    for _, pl in ipairs(list) do
        local b = Instance.new("TextButton")
        b.Size = UDim2.new(1, -4, 0, 22)
        b.BackgroundColor3 = Color3.fromRGB(35, 48, 43)
        b.Text = "  " .. pl.Name
        b.TextColor3 = Color3.fromRGB(228, 235, 232)
        b.Font = Enum.Font.Gotham
        b.TextSize = 11
        b.TextXAlignment = Enum.TextXAlignment.Left
        b.Parent = PlrF
        Instance.new("UICorner", b).CornerRadius = UDim.new(0, 4)
        b.MouseButton1Click:Connect(function()
            local h = HRP()
            local th = pl.Character and pl.Character:FindFirstChild("HumanoidRootPart")
            if h and th then
                pcall(function() h.CFrame = th.CFrame + Vector3.new(0, 3, 0) end)
                N("已传到 " .. pl.Name)
            end
        end)
        y = y + 24
    end
    PlrF.CanvasSize = UDim2.new(0, 0, 0, math.max(y, 1))
end
RefPlrB.MouseButton1Click:Connect(function() pcall(refPlrList) end)

local function swTab(name)
    for k, p in pairs(Pages) do p.Visible = (k == name) end
    local map = {["主页"] = T1, ["地图物品"] = T2, ["传送/求救"] = T3, ["储存"] = T4}
    for _, tb in pairs({T1, T2, T3, T4}) do
        tb.BackgroundColor3 = Theme.Tab
        tb.TextColor3 = Color3.fromRGB(180, 195, 190)
    end
    if map[name] then
        map[name].BackgroundColor3 = Theme.Accent
        map[name].TextColor3 = Color3.new(1, 1, 1)
    end
    if name == "传送/求救" then pcall(refPlrList) end
end

T1.MouseButton1Click:Connect(function() swTab("主页") end)
T2.MouseButton1Click:Connect(function() swTab("地图物品") end)
T3.MouseButton1Click:Connect(function() swTab("传送/求救") end)
T4.MouseButton1Click:Connect(function() swTab("储存") end)
swTab("主页")

-- Dragging & Min/Close
do
    local drag, d0, p0 = false, nil, nil
    TB.InputBegan:Connect(function(i)
        if i.UserInputType == Enum.UserInputType.MouseButton1 or i.UserInputType == Enum.UserInputType.Touch then
            drag = true; d0 = i.Position; p0 = Main.Position
        end
    end)
    TB.InputEnded:Connect(function(i)
        if i.UserInputType == Enum.UserInputType.MouseButton1 or i.UserInputType == Enum.UserInputType.Touch then drag = false end
    end)
    UIS.InputChanged:Connect(function(i)
        if drag and (i.UserInputType == Enum.UserInputType.MouseMovement or i.UserInputType == Enum.UserInputType.Touch) then
            local d = i.Position - d0
            Main.Position = UDim2.new(p0.X.Scale, p0.X.Offset + d.X, p0.Y.Scale, p0.Y.Offset + d.Y)
        end
    end)
end

MinB.MouseButton1Click:Connect(function()
    isMin = not isMin
    TabBar.Visible = not isMin
    Content.Visible = not isMin
    Main.Size = isMin and UDim2.new(0, 170, 0, 32) or UDim2.new(0, 316, 0, 480)
    MinB.Text = isMin and "+" or "-"
end)
ClB.MouseButton1Click:Connect(function() Gui:Destroy() end)

-- Fullbright
local function applyFullbright()
    if not C.Fullbright then return end
    pcall(function()
        Lighting.Brightness = 2
        Lighting.ClockTime = 14
        Lighting.FogEnd = 100000
        Lighting.GlobalShadows = false
        Lighting.OutdoorAmbient = Color3.fromRGB(128, 128, 128)
    end)
end

-- 大厅 Tartarus 预测 & 当前模式读取
local function readLobbyFrag()
    pcall(function()
        local lobby = workspace:FindFirstChild("Lobby")
        local forecast = lobby and (lobby:FindFirstChild("TartarusForecast") or lobby:FindFirstChild("TrartarusForecast"))
        local screen = forecast and (forecast:FindFirstChild("Screen") or forecast:FindFirstChild("屏幕"))
        if not screen then return end
        for _, c in ipairs(screen:GetDescendants()) do
            local tx = (c:IsA("TextLabel") or c:IsA("TextButton")) and tostring(c.Text or "")
                or (c:IsA("StringValue") and tostring(c.Value or "")) or ""
            if tx ~= "" then
                local low = string.lower(tx)
                local a, b = string.match(tx, "(%d+)%s*/%s*(%d+)")
                if a and b and tonumber(b) == NEED_FRAG then
                    serverFrag = tonumber(a)
                    return
                end
                if string.find(low, "remain", 1, true) or string.find(tx, "剩余", 1, true) or string.find(tx, "还差", 1, true) then
                    local n = tonumber(string.match(tx, "(%d+)"))
                    if n and n >= 0 and n <= NEED_FRAG then
                        serverFrag = NEED_FRAG - n
                        return
                    end
                end
            end
        end
    end)
end

local function detectCurrentMode()
    local detected = nil
    pcall(function()
        for _, root in ipairs({workspace, game:GetService("ReplicatedStorage")}) do
            for _, obj in ipairs(root:GetDescendants()) do
                if obj:IsA("StringValue") then
                    local nm = string.lower(obj.Name)
                    if string.find(nm, "mode") or string.find(nm, "disaster") or string.find(nm, "gamemode") then
                        if obj.Value ~= "" then detected = obj.Value break end
                    end
                end
            end
            if detected then break end
        end
    end)
    if detected then
        currentModeName = detected
        isSpecialMode = inL(detected, SpecialNoFragModes)
    end
end

-- 扫描与 ESP
local espFolder = Instance.new("Folder", Gui)
espFolder.Name = "tau_esp"

local function clrESP()
    for _, c in ipairs(espFolder:GetChildren()) do c:Destroy() end
end

local function addESP(o, col)
    local part = best(o)
    if not part then return end
    pcall(function()
        local hl = Instance.new("Highlight")
        hl.Adornee = o:IsA("Model") and o or part
        hl.FillColor = col
        hl.OutlineColor = col
        hl.FillTransparency = 0.55
        hl.Parent = espFolder
    end)
end

local function countTable(tbl)
    local n = 0
    for o in pairs(tbl) do
        if o and o.Parent then n = n + 1 else tbl[o] = nil end
    end
    return n
end

local function fullScan()
    for _, tbl in ipairs({kF, kG, kI, kCI, kK, kLoot}) do
        for o in pairs(tbl) do
            if not o or not o.Parent then tbl[o] = nil end
        end
    end
    pcall(function()
        for _, o in ipairs(workspace:GetDescendants()) do
            if isF(o) then kF[o] = true
            elseif isG(o) then kG[o] = true
            elseif isCursedIdol(o) then kCI[o] = true
            elseif isIdol(o) then kI[o] = true
            elseif isKey(o) then kK[o] = true
            elseif isNormalLoot(o) then kLoot[o] = true end
        end
    end)
    lastFullScan = tick()
    local fc, gc = countTable(kF), countTable(kG)
    if fc > 0 then markHasFrag("scan") end
    if gc > 0 then sawLootThisRound = true end
    return fc, gc
end

local function pickup(o, typ)
    pcall(function()
        if not o or not o.Parent then return end
        local key = tostring(o)
        if tried[key] and tick() - tried[key] < 0.8 then return end
        tried[key] = tick()
        if typ == "Fragment" or typ == "Glasses" then markHasFrag("pickup") end
        local h = HRP()
        local part = best(o)
        if not h or not part then return end
        pcall(function() h.CFrame = part.CFrame + Vector3.new(0, 2, 0) end)
        local pr = o:FindFirstChildWhichIsA("ProximityPrompt", true)
        if pr and typeof(fireproximityprompt) == "function" then pcall(fireproximityprompt, pr) end
        if typeof(firetouchinterest) == "function" then
            pcall(function()
                firetouchinterest(h, part, 0)
                firetouchinterest(h, part, 1)
            end)
        end
        task.delay(0.4, function()
            if not o or not o.Parent then
                if typ == "Fragment" then
                    myF = myF + 1
                    serverFrag = math.min(NEED_FRAG, math.max(serverFrag, myF))
                    N("碎片 +" .. tostring(myF))
                elseif typ == "Glasses" then
                    gotG = true
                    N("眼镜已捡")
                elseif typ == "Idol" then
                    gotI = true
                    N("Idol 已捡")
                end
            end
        end)
    end)
end

-- 先找钥匙再进避难所
local function toShelWithKey()
    local h = HRP()
    if not h then N("无角色") return end
    for o in pairs(kK) do
        if o and o.Parent then
            pickup(o, "Key")
            task.wait(0.2)
            break
        end
    end
    for _, o in ipairs(workspace:GetDescendants()) do
        if inL(o.Name, ShelN) then
            local p = best(o)
            if p then
                pcall(function() h.CFrame = p.CFrame + Vector3.new(0, 4, 0) end)
                local pr = o:FindFirstChildWhichIsA("ProximityPrompt", true)
                if pr and typeof(fireproximityprompt) == "function" then pcall(fireproximityprompt, pr) end
                N("已到避难所")
                return
            end
        end
    end
    N("未找到避难所")
end
ShelB.MouseButton1Click:Connect(toShelWithKey)

-- CallForHelp & Anti-AFK
local function fireCallForHelp(why)
    if not C.AutoHelp and why ~= "手动" then return end
    if tick() - lastHelpFire < 1.5 then return end
    lastHelpFire = tick()
    pcall(function()
        game:GetService("ReplicatedStorage").Assets.Signals.CallForHelp:FireServer()
        HelpL.Text = "求救: 已 FireServer"
        HelpL.TextColor3 = Color3.fromRGB(100, 255, 140)
    end)
end
HelpNowB.MouseButton1Click:Connect(function() fireCallForHelp("手动") end)

local function afk()
    pcall(function()
        if VU and typeof(VU.CaptureController) == "function" then VU:CaptureController() end
        if VU and typeof(VU.ClickButton2) == "function" then VU:ClickButton2(Vector2.new()) end
    end)
end

-- 真·避重换服 (Public Servers API)
local function pickBestServer()
    local candidates = {}
    local ok, raw = pcall(function()
        return game:HttpGet("https://games.roblox.com/v1/games/" .. PLACE .. "/servers/Public?sortOrder=Asc&limit=100")
    end)
    if not ok or not raw then return nil end
    local parsedOk, data = pcall(function() return HS:JSONDecode(raw) end)
    if not parsedOk or not data or not data.data then return nil end
    for _, srv in ipairs(data.data) do
        if srv.id and srv.id ~= game.JobId and not visitedJobIds[srv.id]
            and (srv.playing or 0) >= 1 and (srv.playing or 0) < (srv.maxPlayers or 10) - 1 then
            table.insert(candidates, srv)
        end
    end
    table.sort(candidates, function(a, b) return (a.playing or 99) < (b.playing or 99) end)
    return candidates[1] and candidates[1].id or nil
end

local function doSmartHop(reason)
    if pendingHop or rejoining then return end
    if isHopBlocked() then
        N("防坑拦截: " .. (hasFragLock() and "有碎片/眼镜" or ("大厅进度 " .. serverFrag .. "/5")))
        return
    end
    pendingHop = true
    N("换服中: " .. tostring(reason or "空图"))
    pcall(function()
        if typeof(queue_on_teleport) == "function" and C.ReloadUrl ~= "" then
            queue_on_teleport('loadstring(game:HttpGet("' .. C.ReloadUrl .. '"))()')
        end
    end)
    task.spawn(function()
        local targetJob = pickBestServer()
        if isHopBlocked() then pendingHop = false return end
        if targetJob then
            visitedJobIds[targetJob] = tick()
            pcall(function() TS:TeleportToPlaceInstance(PLACE, targetJob, LP) end)
        else
            pcall(function() TS:Teleport(PLACE, LP) end)
        end
        task.delay(8, function() pendingHop = false end)
    end)
end

-- Save / Load
SaveB.MouseButton1Click:Connect(function()
    local ok = pcall(function()
        if typeof(writefile) ~= "function" then error("no writefile") end
        writefile(SAVE_FILE, HS:JSONEncode({C = C}))
    end)
    SaveL.Text = ok and "储存: 已保存" or "储存失败"
    if ok then N("已保存") end
end)

local function loadConfig()
    local ok = pcall(function()
        if typeof(readfile) ~= "function" then error("no readfile") end
        if typeof(isfile) == "function" and not isfile(SAVE_FILE) then return end
        local data = HS:JSONDecode(readfile(SAVE_FILE))
        if typeof(data.C) == "table" then
            for k, v in pairs(data.C) do if C[k] ~= nil then C[k] = v end end
        end
    end)
    if ok then applyToggles() SaveL.Text = "储存: 已读取" end
end
LoadB.MouseButton1Click:Connect(loadConfig)

-- 实时监听
workspace.DescendantAdded:Connect(function(o)
    task.defer(function()
        pcall(function()
            if isF(o) then kF[o] = true; markHasFrag("出现碎片")
            elseif isG(o) then kG[o] = true; sawLootThisRound = true
            elseif isCursedIdol(o) then kCI[o] = true
            elseif isIdol(o) then kI[o] = true
            elseif isKey(o) then kK[o] = true
            elseif isNormalLoot(o) then kLoot[o] = true end
        end)
    end)
end)

-- 主循环
task.spawn(function()
    pcall(loadConfig)
    pcall(fullScan)
    pcall(readLobbyFrag)
    lastLobbyRead = tick()
    while Gui and Gui.Parent do
        pcall(function()
            local now = tick()
            if C.Fullbright then applyFullbright() end
            if now - lastFullScan >= 2 then fullScan(); detectCurrentMode() end
            if now - lastLobbyRead >= 120 then lastLobbyRead = now; readLobbyFrag() end

            local fc, gc = countTable(kF), countTable(kG)
            local ic, cic, kc, lc = countTable(kI), countTable(kCI), countTable(kK), countTable(kLoot)

            StatusL.Text = (C.Auto and "状态: Auto ON" or "状态: 关闭") .. " | 模式: " .. currentModeName
            FragL.Text = string.format("血月碎片: 地图 %d | 本局 %d | 大厅 %d/%d", fc, myF, serverFrag, NEED_FRAG)
            GlassL.Text = string.format("神秘眼镜: %s(%d) | Idol: %d | 钥匙: %d", (gotG or gc > 0) and "有" or "无", gc, ic, kc)
            RadarFragL.Text = "血月碎片: " .. fc .. " 个"
            RadarGlassL.Text = "神秘眼镜: " .. gc .. " 个"
            RadarIdolL.Text = string.format("Idol / Cursed: %d / %d", ic, cic)
            RadarKeyL.Text = "钥匙数量: " .. kc
            RadarLootL.Text = "普通物资点: " .. lc .. " 个"
            RadarModeL.Text = "当前模式: " .. currentModeName .. (isSpecialMode and " (覆盖物资)" or " (可刷碎片)")

            if C.Auto and now - lastLootTick >= 0.9 then
                lastLootTick = now
                for o in pairs(kF) do pickup(o, "Fragment") break end
                if not C.OnlyFrag and not gotG then
                    for o in pairs(kG) do pickup(o, "Glasses") break end
                end
                if C.AutoIdol and not gotI then
                    for o in pairs(kI) do pickup(o, "Idol") break end
                end
            end

            if C.ESP and now - lastEspTick >= 2 then
                lastEspTick = now
                local key = fc .. ":" .. gc .. ":" .. ic .. ":" .. kc
                if key ~= lastEspKey then
                    lastEspKey = key
                    clrESP()
                    for o in pairs(kF) do addESP(o, Color3.fromRGB(255, 70, 70)) end
                    for o in pairs(kG) do addESP(o, Color3.fromRGB(80, 220, 220)) end
                    for o in pairs(kI) do addESP(o, Color3.fromRGB(190, 140, 255)) end
                    for o in pairs(kK) do addESP(o, Color3.fromRGB(100, 255, 140)) end
                end
            elseif not C.ESP then
                lastEspKey = ""
                clrESP()
            end

            if C.AFK and now - lastAfkTick >= 25 then lastAfkTick = now; afk() end
            if C.AutoHelp and now - lastHelpFire >= 4 then fireCallForHelp("auto") end

            if isHopBlocked() then
                emptyScanStreak = 0
                HopL.Text = hasFragLock() and "有碎片/眼镜 → 禁止换服" or string.format("大厅 %d/%d → 保房不跳", serverFrag, NEED_FRAG)
            elseif fc == 0 and (C.OnlyFrag or gc == 0) and C.Auto and C.AutoHop then
                local elapsed = now - serverJoinTime
                if C.SkipSpecialMode and isSpecialMode then
                    doSmartHop("覆盖物资模式无碎片")
                elseif (lc > 0 or elapsed >= C.MinStaySec) then
                    emptyScanStreak = emptyScanStreak + 1
                    HopL.Text = string.format("快速检测无碎片 %d/2", emptyScanStreak)
                    if emptyScanStreak >= 2 then
                        doSmartHop(lc > 0 and "物资已刷且无碎片" or "超时空图")
                    end
                else
                    HopL.Text = string.format("等待地图刷新 %.0fs", C.MinStaySec - elapsed)
                end
            else
                HopL.Text = "换服状态: 待命"
            end
        end)
        task.wait(1)
    end
end)

ScanNowB.MouseButton1Click:Connect(function()
    local fc, gc = fullScan()
    N(string.format("扫描完成: 碎片 %d | 眼镜 %d", fc, gc))
end)
ResetB.MouseButton1Click:Connect(function() resetRoundState("手动") end)
HopNowB.MouseButton1Click:Connect(function() doSmartHop("手动安全换服") end)

Auto_tr.MouseButton1Click:Connect(function() C.Auto = not C.Auto; setTog(Auto_tr, Auto_th, C.Auto) end)
Only_tr.MouseButton1Click:Connect(function() C.OnlyFrag = not C.OnlyFrag; setTog(Only_tr, Only_th, C.OnlyFrag) end)
Idol_tr.MouseButton1Click:Connect(function() C.AutoIdol = not C.AutoIdol; setTog(Idol_tr, Idol_th, C.AutoIdol) end)
FB_tr.MouseButton1Click:Connect(function() C.Fullbright = not C.Fullbright; setTog(FB_tr, FB_th, C.Fullbright) end)
ESP_tr.MouseButton1Click:Connect(function() C.ESP = not C.ESP; setTog(ESP_tr, ESP_th, C.ESP) end)
Hop_tr.MouseButton1Click:Connect(function() C.AutoHop = not C.AutoHop; setTog(Hop_tr, Hop_th, C.AutoHop) end)
Skip_tr.MouseButton1Click:Connect(function() C.SkipSpecialMode = not C.SkipSpecialMode; setTog(Skip_tr, Skip_th, C.SkipSpecialMode) end)
AFK_tr.MouseButton1Click:Connect(function() C.AFK = not C.AFK; setTog(AFK_tr, AFK_th, C.AFK) end)
Rej_tr.MouseButton1Click:Connect(function() C.Rejoin = not C.Rejoin; setTog(Rej_tr, Rej_th, C.Rejoin) end)
Help_tr.MouseButton1Click:Connect(function() C.AutoHelp = not C.AutoHelp; setTog(Help_tr, Help_th, C.AutoHelp) end)

-- 防 277 / 断线恢复（受碎片锁保护）
pcall(function()
    local GuiService = game:GetService("GuiService")
    GuiService.ErrorMessageChanged:Connect(function()
        pcall(function()
            local msg = tostring(GuiService:GetErrorMessage() or "")
            if msg == "" or not C.Rejoin or isHopBlocked() then return end
            local low = string.lower(msg)
            if string.find(low, "277", 1, true) or string.find(low, "connection", 1, true)
                or string.find(low, "disconnect", 1, true) then
                N("检测到断线/277 → 安全重进")
                task.wait(1.2)
                doSmartHop("277:" .. msg)
            end
        end)
    end)
end)

N("🎄 圣诞防坑增强版已加载")
`;
