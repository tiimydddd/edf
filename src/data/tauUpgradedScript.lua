-- tau mini+ Disasters Studio 增强版 (Tornado Alley Ultimate)
-- 特性: Disasters Studio 启动加载 | 随日期换肤 | 清晰物资清单 | 快速避重换服 | 碎片/Chad锁+大厅保底
-- 新增: 距离标签ESP | 刷新提示音 | 穿墙Noclip | 无限跳 | 疾跑 | 自动躲避龙卷风 | 高空安全台 | 换服自动续跑 | 好玩物理Tab
print("[Disasters Studio] tau mini+ start")

pcall(function()
    if not game:IsLoaded() then game.Loaded:Wait() end
end)

local Players = game:GetService("Players")
local LP = Players.LocalPlayer or Players.PlayerAdded:Wait()
local SG = game:GetService("StarterGui")
local UIS = game:GetService("UserInputService")
local TweenService = game:GetService("TweenService")
local RunService = game:GetService("RunService")
local VU = game:GetService("VirtualUser")
local TS = game:GetService("TeleportService")
local HS = game:GetService("HttpService")
local Lighting = game:GetService("Lighting")
local Debris = game:GetService("Debris")
local PLACE = game.PlaceId
local SAVE_FILE = "tau_mini_xmas_save.json"
local DEFAULT_RELOAD_URL = "https://raw.githubusercontent.com/tiimydddd/edf/main/src/data/tauUpgradedScript.lua"

local DEFAULT_C = {
    Auto = false,
    OnlyFrag = false,          -- 关 = 同时捡神秘眼镜(有概率触发 Chad 掉碎片)
    AutoIdol = true,           -- 自动捡 Idol (默认避开 Cursed Idol)
    SkipCursedIdol = true,
    Fullbright = true,         -- 去血月暗光/浓雾
    ESP = true,
    ESPLabels = true,          -- ESP 附带距离标签
    FragChime = true,          -- 发现碎片/眼镜/Chad 时提示音
    TweenMove = true,          -- 拾取与传送使用 TweenService 平滑移动
    TweenSpeed = 180,          -- 平滑 Tween 飞行速度 (studs/s)
    Noclip = false,            -- 穿墙模式 (拿卡在建筑里的碎片)
    InfJump = false,           -- 无限空中连跳
    SpeedBoost = false,        -- 疾跑加速 (WalkSpeed = 32)
    AutoDodge = false,         -- 自动躲避附近龙卷风/危险源
    SafePad = false,           -- 高空安全观战台
    AutoHop = true,
    KickRejoin = true,         -- 先 Kick("\nRejoining...") 断开连接再传送重进
    FastHop = false,           -- 关 = 严格倒数 MinStaySec(默认75秒) 后重进当前服
    AutoReload = true,         -- 重进时通过 queue_on_teleport 自动重载脚本
    SkipSpecialMode = false,   -- 带防坑保护: 仅当无碎片锁且大厅<保底阈值才跳过 Trollnado/Skirmish/Doomsday
    LobbyProtectAt = 1,        -- 大厅碎片 >= 该值时禁止重进 (防把快开的房间丢掉)
    MinStaySec = 75,           -- 倒数 75 秒无碎片自动重进当前服务器 (Rejoin)
    AFK = true,
    Rejoin = true,
    AutoHelp = true,
    BlackHole = false,         -- 黑洞吸方块（安全跳过玩家与碎片/钥匙/Chad）
    PartTornado = false,       -- 人形龙卷风（方块绕自己螺旋上升）
    LowGravity = false,        -- 低重力月球跳
    SpinRainbow = false,       -- 彩虹拖尾 + 角色自转
    FakeNado = false,          -- 本地 3D 迷你旋风漏斗云
    FunRadius = 110,           -- 吸物影响半径
    ReloadUrl = DEFAULT_RELOAD_URL,
}

local C = {}
for k, v in pairs(DEFAULT_C) do C[k] = v end

local Lists = {
    Frag = {"Blood Moon Fragment", "BloodMoonFragment", "血月碎片", "BloodMoon Fragment"},
    Glass = {"Mysterious Sunglasses", "Mysterious Glasses", "Sunglasses", "Mysterious Shades", "神秘眼镜", "墨镜"},
    Chad = {"Chad"},
    Idol = {"Idol", "Holy Idol", "Ancient Idol"},
    CursedIdol = {"Cursed Idol", "CursedIdol"},
    Key = {"Shelter Key", "ShelterKey", "Key", "Bunker Key", "钥匙"},
    Shel = {"Shelter", "Bunker", "ControlRoom", "Control Room", "避难所", "ShelterEntrance"},
    LootHint = {"Medkit", "FirstAid", "Radar", "Flashlight", "Battery", "Food", "Water", "Crate", "Supply", "Loot"},
    SpecialModes = {"trollnado", "skirmish", "doomsday"},
    Hazards = {"tornado", "twister", "funnel", "vortex", "tsunami", "lava", "acid"},
}

local Track = { kF = {}, kG = {}, kChad = {}, kI = {}, kCI = {}, kK = {}, kLoot = {} }
local S = {
    myF = 0, gotG = false, gotI = false, serverFrag = 0, NEED_FRAG = 5,
    modeName = "Standard", isSpecial = false, lastLobbyRead = 0,
    modeValObj = nil, lastModeSearch = 0, scanning = false, isMoving = false,
    tried = setmetatable({}, {__mode = "k"}),
    failCounts = setmetatable({}, {__mode = "k"}),
    ignoredPickups = setmetatable({}, {__mode = "k"}),
    espItems = {}, lastEspLabels = true, espHlCount = 0,
    charParts = {}, charConns = {},
    isMin = false, disposed = false, conns = {},
    joinTime = tick(), emptyStreak = 0, foundRound = false, sawLoot = false,
    lockNoHop = false, rejoining = false, pendingHop = false,
    lastFullScan = 0, lastHelpFire = 0, lastLootTick = 0, lastEspTick = 0,
    lastAfkTick = 0, lastChime = 0, lastDodgeTick = 0, lastEspKey = "",
    nearestHazard = nil, visitedJobIds = {}, activeMoveTween = nil,
    teleportTriedFallback = false, teleportRestricted = false, didKickForHop = false,
}
S.visitedJobIds[game.JobId] = tick()

local function N(msg)
    pcall(function()
        SG:SetCore("SendNotification", {Title = "Disasters Studio · tau+", Text = tostring(msg), Duration = 2.5})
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

local function promptText(o)
    if not o then return "" end
    local ok, txt = pcall(function()
        local pr = o:IsA("ProximityPrompt") and o or o:FindFirstChildOfClass("ProximityPrompt")
        if pr then
            return tostring(pr.ObjectText or "") .. " " .. tostring(pr.ActionText or "")
        end
        return ""
    end)
    return ok and txt or ""
end

local function nameLooksFrag(name, ptxt)
    local n = string.lower(tostring(name or "") .. " " .. tostring(ptxt or ""))
    if inL(name, Lists.Frag) or (ptxt and ptxt ~= "" and inL(ptxt, Lists.Frag)) then return true end
    if (string.find(n, "fragment", 1, true) or string.find(n, "shard", 1, true) or string.find(n, "碎片", 1, true))
        and (string.find(n, "blood", 1, true) or string.find(n, "moon", 1, true) or string.find(n, "血月", 1, true)) then
        return true
    end
    return false
end

local function isPlayerDescendant(o)
    for _, pl in ipairs(Players:GetPlayers()) do
        if pl.Character and (o == pl.Character or o:IsDescendantOf(pl.Character)) then return true end
        local bp = pl:FindFirstChild("Backpack")
        if bp and (o == bp or o:IsDescendantOf(bp)) then return true end
    end
    return false
end

local function isLobbyOrDisplay(o, cachedLobby)
    local lobby = cachedLobby ~= nil and cachedLobby or workspace:FindFirstChild("Lobby")
    if lobby and (o == lobby or o:IsDescendantOf(lobby)) then return true end
    local cur = o.Parent
    for _ = 1, 5 do
        if not cur or cur == workspace then break end
        local n = string.lower(cur.Name)
        if string.find(n, "lobby", 1, true)
            or string.find(n, "showcase", 1, true)
            or string.find(n, "leaderboard", 1, true)
            or string.find(n, "trophy", 1, true)
            or string.find(n, "viproom", 1, true) then
            return true
        end
        cur = cur.Parent
    end
    return false
end

local function isTrackableClass(o)
    return o and o.Parent and (o:IsA("Model") or o:IsA("BasePart") or o:IsA("Tool"))
end

local function mightBeTrackedName(name)
    local n = string.lower(tostring(name or ""))
    return string.find(n, "frag", 1, true) ~= nil
        or string.find(n, "shard", 1, true) ~= nil
        or string.find(n, "blood", 1, true) ~= nil
        or string.find(n, "moon", 1, true) ~= nil
        or string.find(n, "碎片", 1, true) ~= nil
        or string.find(n, "glass", 1, true) ~= nil
        or string.find(n, "shade", 1, true) ~= nil
        or string.find(n, "眼镜", 1, true) ~= nil
        or string.find(n, "墨镜", 1, true) ~= nil
        or string.find(n, "chad", 1, true) ~= nil
        or string.find(n, "idol", 1, true) ~= nil
        or string.find(n, "key", 1, true) ~= nil
        or string.find(n, "钥匙", 1, true) ~= nil
        or inL(n, Lists.LootHint)
end

local function nameLooksKey(name)
    local n = string.lower(tostring(name or ""))
    return n == "key"
        or string.find(n, "shelter key", 1, true) ~= nil
        or string.find(n, "shelterkey", 1, true) ~= nil
        or string.find(n, "bunker key", 1, true) ~= nil
        or string.find(n, "bunkerkey", 1, true) ~= nil
        or string.find(n, "钥匙", 1, true) ~= nil
        or string.match(n, "^key[%s_%-]?%d*$") ~= nil
        or string.match(n, "[%s_%-]key[%s_%-]?%d*$") ~= nil
end

local function isF(o, ptxt)
    if not isTrackableClass(o) then return false end
    local pt = ptxt ~= nil and ptxt or promptText(o)
    if not nameLooksFrag(o.Name, pt) then return false end
    if o.Parent ~= workspace and nameLooksFrag(o.Parent.Name, "") then return false end
    return not isPlayerDescendant(o) and not isLobbyOrDisplay(o)
end

local function isG(o)
    if not isTrackableClass(o) or not inL(o.Name, Lists.Glass) then return false end
    if o.Parent ~= workspace and inL(o.Parent.Name, Lists.Glass) then return false end
    return not isPlayerDescendant(o) and not isLobbyOrDisplay(o)
end

local function isChad(o)
    if not o or not o.Parent or not (o:IsA("Model") or o:IsA("BasePart")) then return false end
    if not inL(o.Name, Lists.Chad) then return false end
    if o.Parent ~= workspace and inL(o.Parent.Name, Lists.Chad) then return false end
    return not isPlayerDescendant(o) and not isLobbyOrDisplay(o)
end

local function isCursedIdol(o)
    if not isTrackableClass(o) or not inL(o.Name, Lists.CursedIdol) then return false end
    if o.Parent ~= workspace and inL(o.Parent.Name, Lists.CursedIdol) then return false end
    return not isPlayerDescendant(o) and not isLobbyOrDisplay(o)
end

local function isIdol(o)
    if not isTrackableClass(o) or inL(o.Name, Lists.CursedIdol) or not inL(o.Name, Lists.Idol) then return false end
    if o.Parent ~= workspace and inL(o.Parent.Name, Lists.Idol) then return false end
    return not isPlayerDescendant(o) and not isLobbyOrDisplay(o)
end

local function isKey(o)
    if not isTrackableClass(o) or not nameLooksKey(o.Name) then return false end
    if o.Parent ~= workspace and nameLooksKey(o.Parent.Name) then return false end
    return not isPlayerDescendant(o) and not isLobbyOrDisplay(o)
end

local function isNormalLoot(o)
    if not isTrackableClass(o) or not inL(o.Name, Lists.LootHint) then return false end
    return not isPlayerDescendant(o) and not isLobbyOrDisplay(o)
end

local function tw(obj, dur, props, style, dir)
    if not obj then return nil end
    local ok, anim = pcall(function()
        local info = TweenInfo.new(dur or 0.2, style or Enum.EasingStyle.Quad, dir or Enum.EasingDirection.Out)
        local t = TweenService:Create(obj, info, props)
        t:Play()
        return t
    end)
    return ok and anim or nil
end

local function HRP()
    local c = LP.Character
    return c and c:FindFirstChild("HumanoidRootPart")
end

local function HUM()
    local c = LP.Character
    return c and c:FindFirstChildOfClass("Humanoid")
end

local function uprightCF(pos, refCF)
    local _, yaw, _ = (refCF or CFrame.identity):ToOrientation()
    return CFrame.new(pos) * CFrame.Angles(0, yaw, 0)
end

local function tweenToCFrame(targetCF, forceInterrupt, watchObj)
    local h = HRP()
    local hum = HUM()
    if not h or not targetCF then return false end
    if hum and hum.Health <= 0 then return false end
    if targetCF.Position.Y < -180 or targetCF.Position.Y > 1800 then return false end
    if S.isMoving and not forceInterrupt then return false end

    if S.activeMoveTween then
        pcall(function() S.activeMoveTween:Cancel() end)
        S.activeMoveTween = nil
    end

    local safeGoal = uprightCF(targetCF.Position, h.CFrame)
    local dist = (h.Position - safeGoal.Position).Magnitude
    if dist > 3500 and not forceInterrupt then return false end

    if not C.TweenMove or dist <= 5 then
        pcall(function()
            h.AssemblyLinearVelocity = Vector3.zero
            h.AssemblyAngularVelocity = Vector3.zero
            h.CFrame = safeGoal
        end)
        return true
    end

    S.isMoving = true
    local c = LP.Character
    local savedCollide = {}
    local watchConn = nil
    local cancelledByGone = false

    local speed = math.max(80, tonumber(C.TweenSpeed) or 180)
    local dur = math.clamp(dist / speed, 0.14, 1.5)

    pcall(function()
        if hum then hum.PlatformStand = true end
        if c then
            for _, p in ipairs(c:GetDescendants()) do
                if p:IsA("BasePart") and p.CanCollide then
                    savedCollide[p] = true
                    p.CanCollide = false
                end
            end
        end
        h.AssemblyLinearVelocity = Vector3.zero
        h.AssemblyAngularVelocity = Vector3.zero

        local t = TweenService:Create(h, TweenInfo.new(dur, Enum.EasingStyle.Linear), {CFrame = safeGoal})
        S.activeMoveTween = t
        if watchObj then
            watchConn = watchObj.AncestryChanged:Connect(function(_, newPar)
                if not newPar then
                    cancelledByGone = true
                    pcall(function() t:Cancel() end)
                end
            end)
        end
        t:Play()
        t.Completed:Wait()
        if S.activeMoveTween == t then S.activeMoveTween = nil end
    end)

    if watchConn then pcall(function() watchConn:Disconnect() end) end
    pcall(function()
        if h and h.Parent then
            h.AssemblyLinearVelocity = Vector3.zero
            h.AssemblyAngularVelocity = Vector3.zero
        end
        if hum and hum.Parent then hum.PlatformStand = false end
        if not C.Noclip then
            for p in pairs(savedCollide) do
                if p and p.Parent then p.CanCollide = true end
            end
        end
    end)
    S.isMoving = false
    return not cancelledByGone
end

local function best(o, preferInteract)
    if not o then return nil end
    local ok, res = pcall(function()
        if o:IsA("BasePart") then return o end
        if preferInteract then
            local handle = o:FindFirstChild("Handle")
            if handle and handle:IsA("BasePart") then return handle end
            local pr = o:FindFirstChildWhichIsA("ProximityPrompt", true)
            if pr and pr.Parent and pr.Parent:IsA("BasePart") then return pr.Parent end
            local tt = o:FindFirstChildWhichIsA("TouchTransmitter", true)
            if tt and tt.Parent and tt.Parent:IsA("BasePart") then return tt.Parent end
        end
        if o:IsA("Model") and o.PrimaryPart then return o.PrimaryPart end
        local pr = o:FindFirstChildWhichIsA("ProximityPrompt", true)
        if pr and pr.Parent and pr.Parent:IsA("BasePart") then return pr.Parent end
        return o:FindFirstChildWhichIsA("BasePart", true)
    end)
    return ok and res or nil
end

local function playChime(parentGui)
    if not C.FragChime or tick() - S.lastChime < 2.5 then return end
    S.lastChime = tick()
    pcall(function()
        local snd = Instance.new("Sound")
        snd.SoundId = "rbxassetid://4590662766"
        snd.Volume = 0.65
        snd.Parent = parentGui or workspace
        snd:Play()
        Debris:AddItem(snd, 2.5)
    end)
end

local function markHasFrag(reason)
    S.foundRound = true
    S.sawLoot = true
    S.lockNoHop = true
    if S.pendingHop then
        S.pendingHop = false
        N("取消换服: " .. tostring(reason or "有碎片/Chad"))
    end
end

local function hasFragLock()
    return S.lockNoHop or S.foundRound or S.myF > 0 or S.gotG or (next(Track.kChad) ~= nil)
end

local function isLobbyProtected()
    return S.serverFrag >= (C.LobbyProtectAt or 1)
end

local function isHopBlocked()
    return hasFragLock() or isLobbyProtected()
end

local function resetRoundState(reason)
    S.foundRound = false
    S.sawLoot = false
    S.lockNoHop = false
    S.myF = 0
    S.gotG = false
    S.gotI = false
    S.emptyStreak = 0
    S.joinTime = tick()
    S.failCounts = setmetatable({}, {__mode = "k"})
    S.ignoredPickups = setmetatable({}, {__mode = "k"})
    S.tried = setmetatable({}, {__mode = "k"})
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
    local cg = game:GetService("CoreGui")
    local oldCg = cg:FindFirstChild("tau_mini_xmas")
    if oldCg then oldCg:Destroy() end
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
if not Gui.Parent then pcall(function() if typeof(gethui) == "function" then Gui.Parent = gethui() end end) end
if not Gui.Parent then pcall(function() Gui.Parent = game:GetService("CoreGui") end) end
if not Gui.Parent then return end

local vp = (workspace.CurrentCamera and workspace.CurrentCamera.ViewportSize) or Vector2.new(800, 600)
local isMobile = UIS.TouchEnabled and (vp.X <= 920)
local topSafe = isMobile and 58 or 24
local mainW = isMobile and math.clamp(vp.X - 24, 240, 296) or math.clamp(vp.X - 32, 280, 336)
local mainH = isMobile and math.clamp(vp.Y - topSafe - 16, 200, 390) or math.clamp(vp.Y - 48, 280, 490)
local minW = isMobile and 138 or 176
local loadW = isMobile and math.clamp(vp.X - 48, 228, 276) or 290
local loadH = 114

local UI = {}
UI.Main = Instance.new("Frame")
UI.Main.Size = UDim2.new(0, mainW, 0, 0)
local initYOff = math.max(-math.floor(mainH / 2), -math.floor(vp.Y / 2) + topSafe)
UI.Main.Position = UDim2.new(0, 12, 0.5, initYOff)
UI.Main.BackgroundColor3 = Theme.Bg
UI.Main.BackgroundTransparency = 0.25
UI.Main.ClipsDescendants = true
UI.Main.BorderSizePixel = 0
UI.Main.Active = true
UI.Main.Visible = false
UI.Main.Parent = Gui
Instance.new("UICorner", UI.Main).CornerRadius = UDim.new(0, 10)
do
    local st = Instance.new("UIStroke", UI.Main)
    st.Color = Theme.Border; st.Thickness = 1.2; st.Transparency = 0.35
end

-- Disasters Studio 启动加载界面
UI.Loader = Instance.new("Frame", Gui)
UI.Loader.Size = UDim2.new(0, loadW, 0, 0)
UI.Loader.Position = UDim2.new(0.5, -math.floor(loadW / 2), 0.5, -math.floor(loadH / 2))
UI.Loader.BackgroundColor3 = Theme.Bg
UI.Loader.BackgroundTransparency = 0.2
UI.Loader.ClipsDescendants = true
UI.Loader.BorderSizePixel = 0
UI.Loader.ZIndex = 20
Instance.new("UICorner", UI.Loader).CornerRadius = UDim.new(0, 12)
do
    local ls = Instance.new("UIStroke", UI.Loader)
    ls.Color = Theme.Border; ls.Thickness = 1.5; ls.Transparency = 0.25

    local lt = Instance.new("TextLabel", UI.Loader)
    lt.Size = UDim2.new(1, -24, 0, 26); lt.Position = UDim2.new(0, 14, 0, 14)
    lt.BackgroundTransparency = 1; lt.Text = "Disasters Studio"; lt.TextColor3 = Theme.Text
    lt.Font = Enum.Font.GothamBold; lt.TextSize = 17; lt.TextXAlignment = Enum.TextXAlignment.Left

    local lsub = Instance.new("TextLabel", UI.Loader)
    lsub.Size = UDim2.new(1, -24, 0, 16); lsub.Position = UDim2.new(0, 14, 0, 40)
    lsub.BackgroundTransparency = 1; lsub.Text = Theme.Name .. " · tau mini+"; lsub.TextColor3 = Color3.fromRGB(180, 195, 200)
    lsub.Font = Enum.Font.Gotham; lsub.TextSize = 11; lsub.TextXAlignment = Enum.TextXAlignment.Left

    UI.LStep = Instance.new("TextLabel", UI.Loader)
    UI.LStep.Size = UDim2.new(1, -76, 0, 16); UI.LStep.Position = UDim2.new(0, 14, 0, 62)
    UI.LStep.BackgroundTransparency = 1; UI.LStep.Text = "正在加载组件..."; UI.LStep.TextColor3 = Color3.fromRGB(148, 163, 184)
    UI.LStep.Font = Enum.Font.Gotham; UI.LStep.TextSize = 11; UI.LStep.TextXAlignment = Enum.TextXAlignment.Left

    UI.LPct = Instance.new("TextLabel", UI.Loader)
    UI.LPct.Size = UDim2.new(1, -28, 0, 16); UI.LPct.Position = UDim2.new(0, 14, 0, 62)
    UI.LPct.BackgroundTransparency = 1; UI.LPct.Text = "0%"; UI.LPct.TextColor3 = Theme.Text
    UI.LPct.Font = Enum.Font.GothamBold; UI.LPct.TextSize = 11; UI.LPct.TextXAlignment = Enum.TextXAlignment.Right

    local ltrack = Instance.new("Frame", UI.Loader)
    ltrack.Size = UDim2.new(1, -28, 0, 8); ltrack.Position = UDim2.new(0, 14, 0, 86)
    ltrack.BackgroundColor3 = Theme.Tab; ltrack.BorderSizePixel = 0
    Instance.new("UICorner", ltrack).CornerRadius = UDim.new(1, 0)

    UI.LFill = Instance.new("Frame", ltrack)
    UI.LFill.Size = UDim2.new(0, 0, 1, 0); UI.LFill.BackgroundColor3 = Theme.Accent; UI.LFill.BorderSizePixel = 0
    Instance.new("UICorner", UI.LFill).CornerRadius = UDim.new(1, 0)
end
tw(UI.Loader, 0.28, {Size = UDim2.new(0, loadW, 0, loadH), BackgroundTransparency = 0}, Enum.EasingStyle.Back, Enum.EasingDirection.Out)

-- Title Bar
UI.TB = Instance.new("Frame", UI.Main)
UI.TB.Size = UDim2.new(1, 0, 0, 32); UI.TB.BackgroundColor3 = Theme.Top; UI.TB.BorderSizePixel = 0
Instance.new("UICorner", UI.TB).CornerRadius = UDim.new(0, 10)

UI.Title = Instance.new("TextLabel", UI.TB)
UI.Title.Size = UDim2.new(1, -68, 1, 0); UI.Title.Position = UDim2.new(0, 10, 0, 0)
UI.Title.BackgroundTransparency = 1; UI.Title.Text = "tau mini+ · " .. Theme.Name; UI.Title.TextColor3 = Theme.Text
UI.Title.Font = Enum.Font.GothamBold; UI.Title.TextSize = 11; UI.Title.TextTruncate = Enum.TextTruncate.AtEnd; UI.Title.TextXAlignment = Enum.TextXAlignment.Left

UI.MinB = Instance.new("TextButton", UI.TB)
UI.MinB.Size = UDim2.new(0, 26, 0, 24); UI.MinB.Position = UDim2.new(1, -58, 0, 4)
UI.MinB.BackgroundColor3 = Theme.Tab; UI.MinB.Text = "-"; UI.MinB.TextColor3 = Color3.new(1, 1, 1)
UI.MinB.Font = Enum.Font.GothamBold; UI.MinB.TextSize = 15
Instance.new("UICorner", UI.MinB).CornerRadius = UDim.new(0, 6)

UI.ClB = Instance.new("TextButton", UI.TB)
UI.ClB.Size = UDim2.new(0, 26, 0, 24); UI.ClB.Position = UDim2.new(1, -29, 0, 4)
UI.ClB.BackgroundColor3 = Theme.Accent; UI.ClB.Text = "×"; UI.ClB.TextColor3 = Color3.new(1, 1, 1)
UI.ClB.Font = Enum.Font.GothamBold; UI.ClB.TextSize = 14
Instance.new("UICorner", UI.ClB).CornerRadius = UDim.new(0, 6)

UI.TabBar = Instance.new("Frame", UI.Main)
UI.TabBar.Size = UDim2.new(1, -12, 0, 26); UI.TabBar.Position = UDim2.new(0, 6, 0, 36)
UI.TabBar.BackgroundColor3 = Theme.Tab; UI.TabBar.BorderSizePixel = 0
Instance.new("UICorner", UI.TabBar).CornerRadius = UDim.new(0, 6)
do
    local tl = Instance.new("UIListLayout", UI.TabBar)
    tl.FillDirection = Enum.FillDirection.Horizontal; tl.Padding = UDim.new(0, 4)
end

UI.Content = Instance.new("Frame", UI.Main)
UI.Content.Size = UDim2.new(1, -12, 1, -70); UI.Content.Position = UDim2.new(0, 6, 0, 66); UI.Content.BackgroundTransparency = 1

local Tabs, Pages = {}, {}
local function mkTab(name)
    local b = Instance.new("TextButton", UI.TabBar)
    b.Size = UDim2.new(0.2, -4, 1, -4); b.BackgroundColor3 = Theme.Tab; b.Text = name
    b.TextColor3 = Color3.fromRGB(180, 195, 190); b.Font = Enum.Font.GothamBold; b.TextSize = 10; b.TextTruncate = Enum.TextTruncate.AtEnd
    Instance.new("UICorner", b).CornerRadius = UDim.new(0, 5)
    Tabs[name] = b
    return b
end
local function mkPage(name, canvasH)
    local p = Instance.new("ScrollingFrame", UI.Content)
    p.Name = name; p.Size = UDim2.new(1, 0, 1, 0); p.BackgroundTransparency = 1; p.BorderSizePixel = 0
    p.ScrollBarThickness = 4; p.ScrollingEnabled = true
    p.CanvasSize = UDim2.new(0, 0, 0, canvasH or 460); p.AutomaticCanvasSize = Enum.AutomaticSize.Y; p.Visible = false
    Instance.new("UIPadding", p).PaddingBottom = UDim.new(0, 16)
    Pages[name] = p
    return p
end

local function mkL(par, y, text, col)
    local l = Instance.new("TextLabel", par)
    l.Size = UDim2.new(1, 0, 0, 16); l.Position = UDim2.new(0, 0, 0, y); l.BackgroundTransparency = 1
    l.Text = text; l.TextColor3 = col or Color3.fromRGB(210, 220, 215)
    l.Font = Enum.Font.Gotham; l.TextSize = 11; l.TextXAlignment = Enum.TextXAlignment.Left; l.TextTruncate = Enum.TextTruncate.AtEnd
    return l
end

local Togs = {}
local function mkTog(par, y, key, text)
    local on = C[key]
    local row = Instance.new("Frame", par)
    row.Size = UDim2.new(1, 0, 0, 22); row.Position = UDim2.new(0, 0, 0, y); row.BackgroundTransparency = 1
    local lb = Instance.new("TextLabel", row)
    lb.Size = UDim2.new(1, -44, 1, 0); lb.BackgroundTransparency = 1; lb.Text = text
    lb.TextColor3 = Color3.fromRGB(228, 235, 232); lb.Font = Enum.Font.Gotham; lb.TextSize = 11; lb.TextXAlignment = Enum.TextXAlignment.Left; lb.TextTruncate = Enum.TextTruncate.AtEnd
    local btn = Instance.new("TextButton", row)
    btn.Size = UDim2.new(0, 38, 0, 16); btn.Position = UDim2.new(1, -38, 0.5, -8)
    btn.BackgroundColor3 = on and Theme.On or Color3.fromRGB(55, 65, 62); btn.Text = ""
    Instance.new("UICorner", btn).CornerRadius = UDim.new(1, 0)
    local kn = Instance.new("Frame", btn)
    kn.Size = UDim2.new(0, 12, 0, 12); kn.Position = on and UDim2.new(1, -14, 0.5, -6) or UDim2.new(0, 2, 0.5, -6); kn.BackgroundColor3 = Color3.new(1, 1, 1)
    Instance.new("UICorner", kn).CornerRadius = UDim.new(1, 0)
    Togs[key] = {btn = btn, kn = kn}
    return btn, kn
end

local function setTog(key, on)
    local t = Togs[key]
    if not t then return end
    tw(t.btn, 0.18, {BackgroundColor3 = on and Theme.On or Color3.fromRGB(55, 65, 62)})
    tw(t.kn, 0.18, {Position = on and UDim2.new(1, -14, 0.5, -6) or UDim2.new(0, 2, 0.5, -6)})
end

local function mkBtn(par, y, text, col)
    local baseCol = col or Color3.fromRGB(30, 58, 47)
    local b = Instance.new("TextButton", par)
    b.Size = UDim2.new(1, 0, 0, 25); b.Position = UDim2.new(0, 0, 0, y)
    b.BackgroundColor3 = baseCol; b.AutoButtonColor = false; b.Text = text; b.TextColor3 = Color3.new(1, 1, 1)
    b.Font = Enum.Font.GothamBold; b.TextSize = 11
    Instance.new("UICorner", b).CornerRadius = UDim.new(0, 6)
    b.MouseButton1Down:Connect(function() tw(b, 0.08, {BackgroundColor3 = baseCol:Lerp(Color3.new(1, 1, 1), 0.18)}) end)
    b.MouseButton1Up:Connect(function() tw(b, 0.16, {BackgroundColor3 = baseCol}) end)
    return b
end

mkTab("主页"); mkTab("物品"); mkTab("传送"); mkTab("好玩"); mkTab("储存")
local P1 = mkPage("主页", 624)
local P2 = mkPage("物品", 340)
local P3 = mkPage("传送", 380)
local P5 = mkPage("好玩", 340)
local P4 = mkPage("储存", 260)

local L = {}
-- Page 1: 主页
L.Status = mkL(P1, 0, "状态: 关闭 | 模式: Standard", Color3.fromRGB(255, 110, 110))
L.Frag = mkL(P1, 18, "血月碎片: 地图 0 | 本局 0 | 大厅 0/5", Color3.fromRGB(254, 215, 170))
L.Glass = mkL(P1, 36, "神秘眼镜: 无 | Chad: 无 | Idol: 0", Color3.fromRGB(165, 243, 252))
L.Hop = mkL(P1, 54, "重进状态: 待命", Color3.fromRGB(147, 197, 253))
L.Hazard = mkL(P1, 72, "最近危险源: 安全 (未发现龙卷风)", Color3.fromRGB(134, 239, 172))

local B = {}
mkTog(P1, 96, "Auto", "Auto 自动捡取")
mkTog(P1, 120, "OnlyFrag", "只捡碎片 (关=也捡眼镜招Chad)")
mkTog(P1, 144, "AutoIdol", "自动捡 Idol (避开 Cursed)")
mkTog(P1, 168, "Fullbright", "Fullbright (夜视去血月暗光)")
mkTog(P1, 192, "ESP", "物品/Chad ESP + 距离标签")
mkTog(P1, 216, "TweenMove", "Tween 平滑移动 (丝滑防拉回)")
mkTog(P1, 240, "Noclip", "穿墙 Noclip (进废墟拿碎片)")
mkTog(P1, 264, "InfJump", "无限连跳 InfJump (避风防跌落)")
mkTog(P1, 288, "SpeedBoost", "疾跑加速 (WalkSpeed = 32)")
mkTog(P1, 312, "AutoDodge", "自动避风 AutoDodge (危险自动升空)")
mkTog(P1, 336, "SafePad", "高空安全观战台 (生成浮空玻璃台)")
mkTog(P1, 360, "AutoHop", "75秒无碎片自动重进当前服 (Rejoin)")
mkTog(P1, 384, "KickRejoin", "断开重进 (先 Kick Rejoining... 再传送)")
mkTog(P1, 408, "AutoReload", "重进自动续跑脚本 (Loadstring)")
mkTog(P1, 432, "SkipSpecialMode", "无碎片跳过覆盖模式 (带保底)")
mkTog(P1, 456, "AFK", "Anti-AFK 防踢")
mkTog(P1, 480, "Rejoin", "断线重进 (有碎片/Chad锁)")

B.Shel = mkBtn(P1, 510, "先拿钥匙 → 传送避难所", Color3.fromRGB(30, 64, 50))
B.Reset = mkBtn(P1, 540, "进入下一局 (清本局锁保留大厅)", Color3.fromRGB(55, 65, 81))
B.HopNow = mkBtn(P1, 570, "立即重进当前服 (受碎片/Chad锁保护)", Color3.fromRGB(153, 27, 27))
mkL(P1, 602, "防坑规则: 有碎片/眼镜/Chad 或 大厅>=1/5 绝对不重进", Color3.fromRGB(251, 191, 36))

-- Page 2: 物品清单
mkL(P2, 0, "=== 当前地图扫描清单 ===", Color3.fromRGB(251, 191, 36))
L.RFrag = mkL(P2, 22, "血月碎片: 0 个", Color3.fromRGB(252, 165, 165))
L.RGlass = mkL(P2, 42, "神秘眼镜: 0 个", Color3.fromRGB(103, 232, 249))
L.RChad = mkL(P2, 62, "Chad Boss: 未出现", Color3.fromRGB(253, 224, 71))
L.RIdol = mkL(P2, 82, "Idol / Cursed: 0 / 0", Color3.fromRGB(196, 181, 253))
L.RKey = mkL(P2, 102, "钥匙数量: 0", Color3.fromRGB(134, 239, 172))
L.RLoot = mkL(P2, 122, "普通物资点: 0 个", Color3.fromRGB(209, 213, 219))
L.RHazard = mkL(P2, 142, "最近危险源: 安全", Color3.fromRGB(253, 186, 116))
L.RMode = mkL(P2, 162, "当前模式: Standard (可刷碎片)", Color3.fromRGB(147, 197, 253))
B.ScanNow = mkBtn(P2, 192, "立即全图扫描", Color3.fromRGB(30, 64, 50))

-- Page 3: 传送/求救
mkTog(P3, 0, "AutoHelp", "自动 CallForHelp")
B.HelpNow = mkBtn(P3, 26, "立即 CallForHelp", Color3.fromRGB(127, 29, 29))
L.Help = mkL(P3, 56, "求救: 待命", Color3.fromRGB(147, 197, 253))
mkL(P3, 78, "玩家列表 (点击平滑传送):", Color3.fromRGB(251, 191, 36))
UI.PlrF = Instance.new("ScrollingFrame", P3)
UI.PlrF.Size = UDim2.new(1, 0, 0, 180); UI.PlrF.Position = UDim2.new(0, 0, 0, 98)
UI.PlrF.BackgroundColor3 = Color3.fromRGB(22, 30, 28); UI.PlrF.BorderSizePixel = 0; UI.PlrF.ScrollBarThickness = 3
Instance.new("UICorner", UI.PlrF).CornerRadius = UDim.new(0, 6)
Instance.new("UIListLayout", UI.PlrF).Padding = UDim.new(0, 2)
B.RefPlr = mkBtn(P3, 286, "刷新玩家列表", Color3.fromRGB(30, 58, 47))

-- Page 4: 储存
mkL(P4, 0, "配置存档 & 远程 Loadstring", Color3.fromRGB(147, 197, 253))
B.Save = mkBtn(P4, 24, "保存设置", Color3.fromRGB(22, 163, 74))
B.Load = mkBtn(P4, 56, "读取储存", Color3.fromRGB(30, 64, 50))
B.CopyUrl = mkBtn(P4, 88, "复制 Loadstring 命令", Color3.fromRGB(37, 99, 235))
B.ResetCfg = mkBtn(P4, 120, "恢复默认设置", Color3.fromRGB(127, 29, 29))
L.Save = mkL(P4, 154, "储存: 未操作")

-- Page 5: 好玩
mkL(P5, 0, "=== 趣味物理娱乐 (已保护碎片/眼镜/Chad/玩家) ===", Color3.fromRGB(251, 191, 36))
L.FunStat = mkL(P5, 18, "已捕获散落方块: 0 | 半径: 110", Color3.fromRGB(196, 181, 253))
mkTog(P5, 42, "BlackHole", "黑洞吸方块 (头顶旋涡吞噬)")
mkTog(P5, 68, "PartTornado", "人形龙卷风 (方块绕身螺旋升天)")
mkTog(P5, 94, "LowGravity", "低重力月球模式 (Gravity=48)")
mkTog(P5, 120, "SpinRainbow", "彩虹拖尾 + 角色小旋风自转")
mkTog(P5, 146, "FakeNado", "本地 3D 迷你旋风漏斗云特效")
B.Shock = mkBtn(P5, 180, "💥 震波弹飞周围所有方块", Color3.fromRGB(147, 51, 234))
B.RadUp = mkBtn(P5, 212, "扩大吸物半径 (+30 Studs, 最高 220)", Color3.fromRGB(30, 64, 50))
B.RadDn = mkBtn(P5, 244, "缩小吸物半径 (-30 Studs, 最低 50)", Color3.fromRGB(55, 65, 81))

local function applyToggles()
    for k in pairs(Togs) do setTog(k, C[k]) end
end

local function refPlrList()
    for _, ch in ipairs(UI.PlrF:GetChildren()) do if ch:IsA("TextButton") then ch:Destroy() end end
    local y, list = 0, {}
    for _, pl in ipairs(Players:GetPlayers()) do if pl ~= LP then table.insert(list, pl) end end
    table.sort(list, function(a, b) return a.Name:lower() < b.Name:lower() end)
    for _, pl in ipairs(list) do
        local b = Instance.new("TextButton", UI.PlrF)
        b.Size = UDim2.new(1, -4, 0, 22); b.BackgroundColor3 = Color3.fromRGB(35, 48, 43)
        b.Text = "  " .. pl.Name; b.TextColor3 = Color3.fromRGB(228, 235, 232)
        b.Font = Enum.Font.Gotham; b.TextSize = 11; b.TextXAlignment = Enum.TextXAlignment.Left
        Instance.new("UICorner", b).CornerRadius = UDim.new(0, 4)
        b.MouseButton1Click:Connect(function()
            local th = pl.Character and pl.Character:FindFirstChild("HumanoidRootPart")
            if th then tweenToCFrame(th.CFrame + Vector3.new(0, 3, 0)); N("已传到 " .. pl.Name) end
        end)
        y = y + 24
    end
    UI.PlrF.CanvasSize = UDim2.new(0, 0, 0, math.max(y, 1))
end
B.RefPlr.MouseButton1Click:Connect(function() pcall(refPlrList) end)

local function swTab(name)
    for k, p in pairs(Pages) do
        if k == name then
            p.Visible = true
            p.Position = UDim2.new(0, 0, 0, 12)
            tw(p, 0.22, {Position = UDim2.new(0, 0, 0, 0)}, Enum.EasingStyle.Quart, Enum.EasingDirection.Out)
        else
            p.Visible = false
        end
    end
    for k, tb in pairs(Tabs) do
        tw(tb, 0.18, {
            BackgroundColor3 = (k == name) and Theme.Accent or Theme.Tab,
            TextColor3 = (k == name) and Color3.new(1, 1, 1) or Color3.fromRGB(180, 195, 190)
        })
    end
    if name == "传送" then pcall(refPlrList) end
end
for name, tb in pairs(Tabs) do
    tb.MouseButton1Click:Connect(function() swTab(name) end)
end
swTab("主页")

-- Dragging & Min/RightShift
do
    local drag, d0, p0 = false, nil, nil
    UI.TB.InputBegan:Connect(function(i)
        if i.UserInputType == Enum.UserInputType.MouseButton1 or i.UserInputType == Enum.UserInputType.Touch then
            drag = true; d0 = i.Position; p0 = UI.Main.Position
        end
    end)
    UI.TB.InputEnded:Connect(function(i)
        if i.UserInputType == Enum.UserInputType.MouseButton1 or i.UserInputType == Enum.UserInputType.Touch then drag = false end
    end)
    table.insert(S.conns, UIS.InputChanged:Connect(function(i)
        if drag and (i.UserInputType == Enum.UserInputType.MouseMovement or i.UserInputType == Enum.UserInputType.Touch) then
            local curVp = workspace.CurrentCamera and workspace.CurrentCamera.ViewportSize or vp
            local d = i.Position - d0
            local nx = math.clamp(p0.X.Offset + d.X, 4, math.max(8, curVp.X - (S.isMin and minW or mainW) - 4))
            local curHalfH = math.floor((S.isMin and 32 or mainH) / 2)
            local ny = math.clamp(p0.Y.Offset + d.Y, -math.floor(curVp.Y / 2) + 8, math.floor(curVp.Y / 2) - curHalfH * 2 - 8)
            UI.Main.Position = UDim2.new(0, nx, 0.5, ny)
        end
    end))
end

UI.MinB.MouseButton1Click:Connect(function()
    S.isMin = not S.isMin
    UI.MinB.Text = S.isMin and "+" or "-"
    UI.Title.Text = S.isMin and "tau+ · 已缩小" or ("tau mini+ · " .. Theme.Name)
    if S.isMin then
        tw(UI.Main, 0.24, {Size = UDim2.new(0, minW, 0, 32)}, Enum.EasingStyle.Quart, Enum.EasingDirection.Out)
        task.delay(0.18, function()
            if S.isMin and not S.disposed then UI.TabBar.Visible = false; UI.Content.Visible = false end
        end)
    else
        UI.TabBar.Visible = true; UI.Content.Visible = true
        tw(UI.Main, 0.28, {Size = UDim2.new(0, mainW, 0, mainH)}, Enum.EasingStyle.Back, Enum.EasingDirection.Out)
    end
end)

table.insert(S.conns, UIS.InputBegan:Connect(function(i, gp)
    if gp or S.disposed then return end
    if i.KeyCode == Enum.KeyCode.RightShift then UI.Main.Visible = not UI.Main.Visible end
end))

-- 无限连跳 & 穿墙 & 高空安全台
table.insert(S.conns, UIS.JumpRequest:Connect(function()
    if S.disposed or not C.InfJump then return end
    local hum = HUM()
    if hum and hum.Health > 0 then
        pcall(function() hum:ChangeState(Enum.HumanoidStateType.Jumping) end)
    end
end))

local function rebuildCharParts(c)
    for i = #S.charConns, 1, -1 do pcall(function() S.charConns[i]:Disconnect() end) S.charConns[i] = nil end
    table.clear(S.charParts)
    if not c then return end
    for _, p in ipairs(c:GetDescendants()) do
        if p:IsA("BasePart") then table.insert(S.charParts, p) end
    end
    table.insert(S.charConns, c.DescendantAdded:Connect(function(p)
        if p:IsA("BasePart") then table.insert(S.charParts, p) end
    end))
end
if LP.Character then rebuildCharParts(LP.Character) end
table.insert(S.conns, LP.CharacterAdded:Connect(rebuildCharParts))

table.insert(S.conns, RunService.Stepped:Connect(function()
    if S.disposed then return end
    if C.Noclip then
        for i = #S.charParts, 1, -1 do
            local p = S.charParts[i]
            if p and p.Parent then
                if p.CanCollide then p.CanCollide = false end
            else
                table.remove(S.charParts, i)
            end
        end
    end
    if C.SpeedBoost then
        local hum = HUM()
        if hum and hum.WalkSpeed ~= 32 then
            pcall(function() hum.WalkSpeed = 32 end)
        end
    end
end))

local funFolder = Instance.new("Folder", workspace)
funFolder.Name = "tau_fun_fx"
local safePadPart = nil

local function toggleSafePad(enable)
    if enable then
        local h = HRP()
        if not h then return end
        if not safePadPart or not safePadPart.Parent then
            safePadPart = Instance.new("Part")
            safePadPart.Name = "TauSafePad"
            safePadPart.Size = Vector3.new(26, 1.5, 26)
            safePadPart.Material = Enum.Material.ForceField
            safePadPart.Color = Theme.Accent
            safePadPart.Transparency = 0.28
            safePadPart.Anchored = true
            safePadPart.CanCollide = true
            safePadPart.Parent = funFolder
        end
        safePadPart.Position = Vector3.new(h.Position.X, math.max(h.Position.Y + 72, 110), h.Position.Z)
        tweenToCFrame(CFrame.new(safePadPart.Position + Vector3.new(0, 4, 0)))
        N("已升空至高空安全观战台")
    else
        if safePadPart then pcall(function() safePadPart:Destroy() end) safePadPart = nil end
    end
end

-- Fullbright & Lobby/Mode readers
local FULLBRIGHT_AMB = Color3.fromRGB(128, 128, 128)
local function applyFullbright()
    if not C.Fullbright then return end
    pcall(function()
        if Lighting.Brightness ~= 2 then Lighting.Brightness = 2 end
        if math.abs(Lighting.ClockTime - 14) > 0.1 then Lighting.ClockTime = 14 end
        if Lighting.FogEnd < 99999 then Lighting.FogEnd = 100000 end
        if Lighting.GlobalShadows ~= false then Lighting.GlobalShadows = false end
        if Lighting.OutdoorAmbient ~= FULLBRIGHT_AMB then Lighting.OutdoorAmbient = FULLBRIGHT_AMB end
    end)
end

local function isGuiVisible(obj, stopAt)
    local cur = obj
    while cur and cur ~= stopAt do
        if cur:IsA("GuiObject") and not cur.Visible then return false end
        if cur:IsA("LayerCollector") and not cur.Enabled then return false end
        cur = cur.Parent
    end
    return true
end

local function readLobbyFrag()
    pcall(function()
        local lobby = workspace:FindFirstChild("Lobby")
        local forecast = lobby and (lobby:FindFirstChild("TartarusForecast") or lobby:FindFirstChild("TrartarusForecast"))
        local screen = forecast and (forecast:FindFirstChild("Screen") or forecast:FindFirstChild("屏幕"))
        if not screen then return end
        local foundFrag = nil
        for _, c in ipairs(screen:GetDescendants()) do
            if isGuiVisible(c, forecast) then
                local tx = (c:IsA("TextLabel") or c:IsA("TextButton") or c:IsA("TextBox")) and tostring(c.Text or "")
                    or (c:IsA("StringValue") and tostring(c.Value or "")) or ""
                if tx ~= "" then
                    local low = string.lower(tx)
                    local a, b = string.match(tx, "(%d+)%s*/%s*(%d+)")
                    if a and b and tonumber(b) == S.NEED_FRAG then
                        local na = tonumber(a)
                        if na and na >= 0 and na <= S.NEED_FRAG then foundFrag = na break end
                    end
                    if string.find(low, "remain", 1, true) or string.find(tx, "剩余", 1, true) or string.find(tx, "还差", 1, true) then
                        local n = tonumber(string.match(tx, "(%d+)"))
                        if n and n >= 1 and n <= S.NEED_FRAG then foundFrag = S.NEED_FRAG - n break
                        elseif n == 0 and (string.find(low, "unlock", 1, true) or string.find(tx, "解锁", 1, true)) then foundFrag = S.NEED_FRAG break end
                    end
                elseif c:IsA("IntValue") or c:IsA("NumberValue") then
                    local nm = string.lower(c.Name)
                    if (string.find(nm, "frag", 1, true) or string.find(nm, "count", 1, true) or string.find(nm, "cur", 1, true))
                        and not string.find(nm, "max", 1, true) and not string.find(nm, "need", 1, true) and not string.find(nm, "req", 1, true) then
                        local n = tonumber(c.Value)
                        if n and n >= 0 and n <= S.NEED_FRAG then foundFrag = n end
                    end
                end
            end
        end
        if foundFrag ~= nil then S.serverFrag = foundFrag end
    end)
end

local function detectCurrentMode()
    if S.modeValObj and S.modeValObj.Parent then
        local val = tostring(S.modeValObj.Value or "")
        if val ~= "" then
            S.modeName = val
            S.isSpecial = inL(val, Lists.SpecialModes)
        end
        return
    end
    local now = tick()
    if now - S.lastModeSearch < 60 then return end
    S.lastModeSearch = now
    local detectedObj = nil
    pcall(function()
        local rs = game:GetService("ReplicatedStorage")
        for i, obj in ipairs(rs:GetDescendants()) do
            if obj:IsA("StringValue") then
                local nm = string.lower(obj.Name)
                if string.find(nm, "mode", 1, true) or string.find(nm, "disaster", 1, true) or string.find(nm, "gamemode", 1, true) then
                    if obj.Value ~= "" then detectedObj = obj break end
                end
            end
            if i % 350 == 0 then task.wait() end
        end
    end)
    if detectedObj then
        S.modeValObj = detectedObj
        S.modeName = detectedObj.Value
        S.isSpecial = inL(detectedObj.Value, Lists.SpecialModes)
    end
end

-- ESP + 距离标签（零重建卡顿优化）
local espFolder = Instance.new("Folder", Gui)
espFolder.Name = "tau_esp"

local function clrESP()
    for _, c in ipairs(espFolder:GetChildren()) do c:Destroy() end
    table.clear(S.espItems)
    S.espHlCount = 0
end

local function addESP(o, col, tagText)
    local part = best(o)
    if not part then return end
    pcall(function()
        if S.espHlCount < 18 then
            S.espHlCount = S.espHlCount + 1
            local hl = Instance.new("Highlight", espFolder)
            hl.Adornee = o:IsA("Model") and o or part
            hl.FillColor = col; hl.OutlineColor = col; hl.FillTransparency = 0.55
        end
        if C.ESPLabels then
            local h = HRP()
            local dist = h and math.floor((part.Position - h.Position).Magnitude) or 0
            local bb = Instance.new("BillboardGui", espFolder)
            bb.Adornee = part
            bb.AlwaysOnTop = true
            bb.Size = UDim2.fromOffset(110, 22)
            bb.StudsOffset = Vector3.new(0, 2.8, 0)
            local lbl = Instance.new("TextLabel", bb)
            lbl.Size = UDim2.new(1, 0, 1, 0)
            lbl.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
            lbl.BackgroundTransparency = 0.3
            lbl.TextColor3 = col
            lbl.Font = Enum.Font.GothamBold
            lbl.TextSize = 11
            lbl.Text = string.format("%s [%dm]", tagText, dist)
            Instance.new("UICorner", lbl).CornerRadius = UDim.new(0, 5)
            table.insert(S.espItems, {part = part, lbl = lbl, tag = tagText, lastDist = dist})
        end
    end)
end

local function refreshESPDistances()
    local h = HRP()
    if not h then return end
    local hp = h.Position
    for _, entry in ipairs(S.espItems) do
        if entry.part and entry.part.Parent and entry.lbl and entry.lbl.Parent then
            local dist = math.floor((entry.part.Position - hp).Magnitude)
            if math.abs(dist - entry.lastDist) >= 2 then
                entry.lastDist = dist
                entry.lbl.Text = string.format("%s [%dm]", entry.tag, dist)
            end
        end
    end
end

local function countTable(tbl)
    local n = 0
    for o in pairs(tbl) do
        if o and o.Parent then n = n + 1 else tbl[o] = nil end
    end
    return n
end

local function scanNearestHazard()
    local h = HRP()
    if not h then S.nearestHazard = nil return end
    local lobby = workspace:FindFirstChild("Lobby")
    local minDist, minName = nil, nil
    pcall(function()
        for _, ch in ipairs(workspace:GetChildren()) do
            if ch ~= funFolder and ch ~= LP.Character and ch ~= lobby and inL(ch.Name, Lists.Hazards) then
                local p = best(ch)
                if p and math.abs(p.Position.Y - h.Position.Y) < 95 then
                    local d = (p.Position - h.Position).Magnitude
                    if not minDist or d < minDist then minDist = d; minName = ch.Name end
                end
            end
        end
    end)
    S.nearestHazard = minDist and {dist = math.floor(minDist), name = minName} or nil
end

local function isValidWorldItem(o)
    local p = best(o)
    if not p then return false end
    local y = p.Position.Y
    return y > -180 and y < 1800
end

local function classifyCandidate(o, ptxt, cachedLobby)
    if not o or not o.Parent or not isTrackableClass(o) then return end
    if isLobbyOrDisplay(o, cachedLobby) then return end
    if isF(o, ptxt) then
        Track.kF[o] = true
        return "F"
    elseif isG(o) or (ptxt and ptxt ~= "" and inL(ptxt, Lists.Glass) and not isPlayerDescendant(o)) then
        Track.kG[o] = true
        return "G"
    elseif isChad(o) then
        Track.kChad[o] = true
        return "C"
    elseif isCursedIdol(o) then
        Track.kCI[o] = true
        return "CI"
    elseif isIdol(o) then
        Track.kI[o] = true
        return "I"
    elseif isKey(o) then
        Track.kK[o] = true
        return "K"
    elseif isNormalLoot(o) then
        Track.kLoot[o] = true
        return "L"
    end
end

local function resolvePromptTarget(pr)
    if not pr or not pr.Parent then return nil end
    local p = pr.Parent
    if p:IsA("Model") or p:IsA("Tool") then return p end
    if p:IsA("BasePart") then
        if p.Parent and p.Parent ~= workspace and (p.Parent:IsA("Model") or p.Parent:IsA("Tool")) then
            if nameLooksFrag(p.Parent.Name, "") then return p.Parent end
            return p
        end
        return p
    end
    return nil
end

local function fullScan(yieldBudget)
    if S.scanning then
        return countTable(Track.kF), countTable(Track.kG), countTable(Track.kChad)
    end
    S.scanning = true
    for _, tbl in pairs(Track) do
        for o in pairs(tbl) do if not o or not o.Parent then tbl[o] = nil end end
    end
    local prevF, prevC = countTable(Track.kF), countTable(Track.kChad)
    pcall(function()
        local cachedLobby = workspace:FindFirstChild("Lobby")
        local list = workspace:GetDescendants()
        for i = 1, #list do
            if S.disposed then break end
            local o = list[i]
            if o and o.Parent then
                if o:IsA("ProximityPrompt") then
                    local pt = tostring(o.ObjectText or "") .. " " .. tostring(o.ActionText or "")
                    if pt ~= " " then
                        local target = resolvePromptTarget(o)
                        if target and isTrackableClass(target) then
                            classifyCandidate(target, pt, cachedLobby)
                        end
                    end
                elseif isTrackableClass(o) and mightBeTrackedName(o.Name) then
                    classifyCandidate(o, "", cachedLobby)
                end
            end
            if yieldBudget and i % 250 == 0 then
                task.wait()
            end
        end
    end)
    S.lastFullScan = tick()
    S.scanning = false
    local fc, gc, cc = countTable(Track.kF), countTable(Track.kG), countTable(Track.kChad)
    if fc > 0 or cc > 0 then markHasFrag(cc > 0 and "Chad在场" or "scan") end
    if gc > 0 then S.sawLoot = true end
    if fc > prevF or cc > prevC then playChime(Gui) end
    scanNearestHazard()
    return fc, gc, cc
end

local function quickScanShallow()
    if S.scanning then return end
    local cachedLobby = workspace:FindFirstChild("Lobby")
    local prevF, prevC = countTable(Track.kF), countTable(Track.kChad)
    pcall(function()
        for _, ch in ipairs(workspace:GetChildren()) do
            if ch ~= funFolder and ch ~= LP.Character and ch ~= cachedLobby then
                if isTrackableClass(ch) and mightBeTrackedName(ch.Name) then
                    classifyCandidate(ch, promptText(ch), cachedLobby)
                end
                local n = string.lower(ch.Name)
                if ch:IsA("Folder") or ch:IsA("Model") then
                    if string.find(n, "map", 1, true)
                        or string.find(n, "drop", 1, true)
                        or string.find(n, "item", 1, true)
                        or string.find(n, "loot", 1, true)
                        or string.find(n, "frag", 1, true)
                        or string.find(n, "pickup", 1, true)
                        or string.find(n, "spawn", 1, true)
                        or string.find(n, "event", 1, true) then
                        for _, sub in ipairs(ch:GetChildren()) do
                            if isTrackableClass(sub) and mightBeTrackedName(sub.Name) then
                                classifyCandidate(sub, promptText(sub), cachedLobby)
                            end
                        end
                    end
                end
            end
        end
    end)
    local fc, gc, cc = countTable(Track.kF), countTable(Track.kG), countTable(Track.kChad)
    if fc > 0 or cc > 0 then markHasFrag(cc > 0 and "Chad在场" or "scan") end
    if gc > 0 then S.sawLoot = true end
    if fc > prevF or cc > prevC then playChime(Gui) end
end

local function triggerPickupInteractions(o, part)
    pcall(function()
        -- 1. 触发所有 ProximityPrompt（含父模型上的 Prompt）
        local prompts = {}
        local seen = {}
        local function addPr(pr)
            if pr and pr:IsA("ProximityPrompt") and not seen[pr] then
                seen[pr] = true
                table.insert(prompts, pr)
            end
        end
        if o:IsA("ProximityPrompt") then addPr(o) end
        for _, d in ipairs(o:GetDescendants()) do
            if d:IsA("ProximityPrompt") then addPr(d)
            elseif d:IsA("ClickDetector") and typeof(fireclickdetector) == "function" then
                pcall(fireclickdetector, d)
            end
        end
        if o.Parent and o.Parent ~= workspace and nameLooksFrag(o.Parent.Name, "") then
            addPr(o.Parent:FindFirstChildOfClass("ProximityPrompt"))
        end
        for _, pr in ipairs(prompts) do
            if pr.Parent then
                pcall(function() pr.HoldDuration = 0 end)
                pcall(function() pr.MaxActivationDistance = math.max(pr.MaxActivationDistance, 16) end)
                if typeof(fireproximityprompt) == "function" then
                    local fired = pcall(fireproximityprompt, pr)
                    if not fired then pcall(fireproximityprompt, pr, 0) end
                else
                    pcall(function()
                        pr:InputHoldBegin()
                        task.wait(0.06)
                        pr:InputHoldEnd()
                    end)
                end
            end
        end
        -- 2. 对 Handle / TouchTransmitter 所在部位及若干 BasePart 触发 touch
        if typeof(firetouchinterest) == "function" then
            local curH = HRP()
            if curH then
                local touched = {}
                local count = 0
                local function touchPart(tp)
                    if tp and tp.Parent and tp:IsA("BasePart") and not touched[tp] and count < 4 then
                        touched[tp] = true
                        count = count + 1
                        pcall(function()
                            firetouchinterest(curH, tp, 0)
                            task.wait(0.04)
                            firetouchinterest(curH, tp, 1)
                        end)
                    end
                end
                touchPart(part)
                for _, d in ipairs(o:GetDescendants()) do
                    if d:IsA("TouchTransmitter") and d.Parent then touchPart(d.Parent) end
                end
                if o:IsA("Model") or o:IsA("Tool") then
                    touchPart(o:FindFirstChild("Handle"))
                end
            end
        end
    end)
end

local function recordCollected(o, typ)
    S.failCounts[o] = nil
    if typ == "Fragment" then
        S.myF = S.myF + 1
        S.serverFrag = math.min(S.NEED_FRAG, S.serverFrag + 1)
        N("碎片 +" .. tostring(S.myF))
        pcall(readLobbyFrag)
    elseif typ == "Glasses" then
        S.gotG = true; N("眼镜已捡")
    elseif typ == "Idol" then
        S.gotI = true; N("Idol 已捡")
    end
end

local function pickup(o, typ)
    if not o or not o.Parent or S.isMoving then return end
    if typ ~= "Fragment" and S.ignoredPickups[o] then return end
    if S.tried[o] and tick() < S.tried[o] then return end
    local h = HRP()
    local hum = HUM()
    local part = best(o, true)
    if not h or not hum or hum.Health <= 0 or not part then return end
    if isLobbyOrDisplay(o) or part.Position.Y < -180 or part.Position.Y > 1800 then
        if typ ~= "Fragment" then S.ignoredPickups[o] = true end
        return
    end
    local dist = (part.Position - h.Position).Magnitude
    if dist > 3500 then return end

    S.tried[o] = tick() + 1.2
    if typ == "Fragment" or typ == "Glasses" then markHasFrag("pickup") end

    local arrived = tweenToCFrame(CFrame.new(part.Position + Vector3.new(0, 1.5, 0)), false, o)
    if not o or not o.Parent then
        recordCollected(o, typ)
        return
    end
    if not arrived then
        S.tried[o] = tick() + 0.8
        return
    end

    -- 到达后若目标移动/下落，重新对齐到最新位置再触发拾取
    local livePart = best(o, true) or part
    local curH = HRP()
    if curH and livePart and livePart.Parent and (livePart.Position - curH.Position).Magnitude <= 60 then
        pcall(function()
            curH.AssemblyLinearVelocity = Vector3.zero
            curH.CFrame = uprightCF(livePart.Position + Vector3.new(0, 1.2, 0), curH.CFrame)
        end)
    end

    triggerPickupInteractions(o, livePart)

    task.delay(0.25, function()
        if not o or not o.Parent then
            recordCollected(o, typ)
            return
        end
        -- 若仍在地图上，补一次触发
        local retryPart = best(o, true) or livePart
        if retryPart and retryPart.Parent then
            triggerPickupInteractions(o, retryPart)
        end
        task.delay(0.25, function()
            if not o or not o.Parent then
                recordCollected(o, typ)
            else
                local fails = (S.failCounts[o] or 0) + 1
                S.failCounts[o] = fails
                if typ == "Fragment" then
                    -- 血月碎片永不拉黑删除，短冷却后继续自动拾取
                    S.tried[o] = tick() + math.min(4, 1.2 + fails * 0.6)
                else
                    S.tried[o] = tick() + (fails <= 2 and 4 or 12)
                    if fails >= 5 then
                        S.ignoredPickups[o] = true
                        Track.kG[o] = nil; Track.kI[o] = nil
                    end
                end
            end
        end)
    end)
end

B.Shel.MouseButton1Click:Connect(function()
    local h = HRP()
    if not h then N("无角色") return end
    task.spawn(function()
        for o in pairs(Track.kK) do
            if o and o.Parent and not S.ignoredPickups[o] then
                pickup(o, "Key"); task.wait(0.2) break
            end
        end
        for _, o in ipairs(workspace:GetDescendants()) do
            if not isLobbyOrDisplay(o) and inL(o.Name, Lists.Shel) then
                local p = best(o)
                if p and p.Position.Y > -180 and p.Position.Y < 1800 then
                    tweenToCFrame(CFrame.new(p.Position + Vector3.new(0, 4, 0)), true)
                    local pr = o:FindFirstChildWhichIsA("ProximityPrompt", true)
                    if pr and typeof(fireproximityprompt) == "function" then pcall(fireproximityprompt, pr) end
                    N("已到避难所"); return
                end
            end
        end
        N("未找到避难所")
    end)
end)

local function fireCallForHelp(why)
    if not C.AutoHelp and why ~= "手动" then return end
    if tick() - S.lastHelpFire < 1.5 then return end
    S.lastHelpFire = tick()
    pcall(function()
        game:GetService("ReplicatedStorage").Assets.Signals.CallForHelp:FireServer()
        L.Help.Text = "求救: 已 FireServer"
        L.Help.TextColor3 = Color3.fromRGB(100, 255, 140)
    end)
end
B.HelpNow.MouseButton1Click:Connect(function() fireCallForHelp("手动") end)

local function queueSelfReload()
    if not C.AutoReload then return end
    local url = (C.ReloadUrl and C.ReloadUrl ~= "") and C.ReloadUrl or DEFAULT_RELOAD_URL
    local cmd = 'loadstring(game:HttpGet("' .. url .. '"))()'
    pcall(function()
        local q = (typeof(queue_on_teleport) == "function" and queue_on_teleport)
            or (typeof(queueonteleport) == "function" and queueonteleport)
            or (syn and typeof(syn.queue_on_teleport) == "function" and syn.queue_on_teleport)
            or (fluxus and typeof(fluxus.queue_on_teleport) == "function" and fluxus.queue_on_teleport)
        if q then q(cmd) end
    end)
end

local function isPrivateServer()
    local ok, res = pcall(function()
        return game.PrivateServerId ~= nil and tostring(game.PrivateServerId) ~= ""
    end)
    return ok and res or false
end

local function doSmartHop(reason)
    if S.pendingHop or S.rejoining then return end
    if isHopBlocked() then
        N("防坑拦截: " .. (hasFragLock() and "有碎片/眼镜/Chad" or ("大厅进度 " .. S.serverFrag .. "/5")))
        return
    end
    S.pendingHop = true
    S.teleportTriedFallback = false
    S.teleportRestricted = false
    S.didKickForHop = false
    local targetPlace = game.PlaceId
    local jobId = tostring(game.JobId or "")
    local priv = isPrivateServer()
    local plrCount = #Players:GetPlayers()
    local useSameInstance = (jobId ~= "" and not priv and plrCount > 1)
    print(string.format("[tau] rejoin attempt: PlaceId=%s JobId=%s Private=%s Players=%d SameInstance=%s KickRejoin=%s",
        tostring(targetPlace), jobId, tostring(priv), plrCount, tostring(useSameInstance), tostring(C.KickRejoin)))
    N(useSameInstance
        and ("正在重进当前服: " .. tostring(reason or "倒数结束"))
        or ("正在重进新服务器(同地图): " .. tostring(reason or "倒数结束")))
    queueSelfReload()
    task.spawn(function()
        task.wait(0.2)
        if isHopBlocked() then S.pendingHop = false return end
        if C.KickRejoin then
            S.didKickForHop = true
            pcall(function() LP:Kick("\nRejoining...") end)
            task.wait()
        end
        local ok = false
        if useSameInstance then
            ok = pcall(function() TS:TeleportToPlaceInstance(targetPlace, jobId, LP) end)
        end
        if not ok then
            S.teleportTriedFallback = true
            pcall(function() TS:Teleport(targetPlace, LP) end)
        end
        task.delay(12, function() S.pendingHop = false end)
    end)
end

table.insert(S.conns, TS.TeleportInitFailed:Connect(function(plr, result, msg)
    if S.disposed or plr ~= LP then return end
    S.pendingHop = false
    local txt = tostring(msg or result or "")
    local low = string.lower(txt)
    local is773 = string.find(low, "773", 1, true) ~= nil
        or string.find(low, "restrict", 1, true) ~= nil
        or result == Enum.TeleportResult.Unauthorized
    if not S.teleportTriedFallback and (is773 or result == Enum.TeleportResult.GameFull or result == Enum.TeleportResult.GameEnded) then
        S.teleportTriedFallback = true
        N("原服务器实例受限，改用同地图重进 (PlaceId=" .. tostring(game.PlaceId) .. ")")
        local waitSec = S.didKickForHop and 0.1 or 1
        task.delay(waitSec, function()
            if S.disposed or isHopBlocked() then return end
            pcall(function() TS:Teleport(game.PlaceId, LP) end)
        end)
    else
        -- 重置 75s 倒计时而不永久关停 AutoHop
        S.joinTime = tick()
        L.Hop.Text = is773 and "Error 773：当前子地图/私服限制传送，等待重试" or ("传送失败，重置倒数: " .. txt)
        N(is773 and "Error 773: 当前服限制客户端传送，已重置倒计时" or ("传送失败: " .. txt))
    end
end))

-- Save / Load / Copy Loadstring
B.Save.MouseButton1Click:Connect(function()
    local ok = pcall(function()
        if typeof(writefile) ~= "function" then error("no writefile") end
        writefile(SAVE_FILE, HS:JSONEncode({V = 5, C = C}))
    end)
    L.Save.Text = ok and "储存: 已保存" or "储存失败"
    if ok then N("已保存") end
end)

local function loadConfig()
    local ok = pcall(function()
        if typeof(readfile) ~= "function" then error("no readfile") end
        if typeof(isfile) == "function" and not isfile(SAVE_FILE) then return end
        local data = HS:JSONDecode(readfile(SAVE_FILE))
        if typeof(data.C) == "table" then
            for k, v in pairs(data.C) do if C[k] ~= nil then C[k] = v end end
            if data.V ~= 5 then
                C.MinStaySec = 75
                C.FastHop = false
                if typeof(writefile) == "function" then
                    pcall(writefile, SAVE_FILE, HS:JSONEncode({V = 5, C = C}))
                end
            end
        end
    end)
    if ok then
        applyToggles()
        if C.SafePad then toggleSafePad(true) end
        L.Save.Text = "储存: 已读取"
    end
end
B.Load.MouseButton1Click:Connect(loadConfig)

B.CopyUrl.MouseButton1Click:Connect(function()
    local cmd = 'loadstring(game:HttpGet("' .. DEFAULT_RELOAD_URL .. '"))()'
    local clip = (typeof(setclipboard) == "function" and setclipboard) or (typeof(toclipboard) == "function" and toclipboard)
    if clip then
        pcall(clip, cmd)
        L.Save.Text = "已复制远程 Loadstring"
        N("已复制 Loadstring 到剪贴板")
    else
        L.Save.Text = "注入器不支持自动复制"
        N("请使用源码页的 Loadstring")
    end
end)

B.ResetCfg.MouseButton1Click:Connect(function()
    for k, v in pairs(DEFAULT_C) do C[k] = v end
    applyToggles()
    toggleSafePad(false)
    L.Save.Text = "已恢复默认配置"
    N("已恢复默认设置")
end)

table.insert(S.conns, workspace.DescendantAdded:Connect(function(o)
    if S.disposed then return end
    if o:IsA("ProximityPrompt") then
        task.defer(function()
            if S.disposed or not o or not o.Parent then return end
            pcall(function()
                local pt = tostring(o.ObjectText or "") .. " " .. tostring(o.ActionText or "")
                local target = resolvePromptTarget(o)
                if target and isTrackableClass(target) then
                    local kind = classifyCandidate(target, pt)
                    if kind == "F" then markHasFrag("出现碎片"); playChime(Gui)
                    elseif kind == "G" then S.sawLoot = true; playChime(Gui) end
                end
            end)
        end)
        return
    end
    if not isTrackableClass(o) or not mightBeTrackedName(o.Name) then return end
    task.defer(function()
        if S.disposed or not o or not o.Parent then return end
        pcall(function()
            local kind = classifyCandidate(o, promptText(o))
            if kind == "F" then markHasFrag("出现碎片"); playChime(Gui)
            elseif kind == "G" then S.sawLoot = true; playChime(Gui)
            elseif kind == "C" then markHasFrag("Chad登场"); playChime(Gui); N("⚠ Chad 已刷新，自动锁服防重进！") end
        end)
    end)
end))

-- ===== 好玩 Tab 物理引擎 =====
local Fun = {
    origGravity = workspace.Gravity,
    holeOrb = nil, holeRing = nil, nadoRings = {},
    parts = {}, lastScan = 0, rainbowTrail = nil,
}

local function clearFunFX()
    if Fun.holeOrb then pcall(function() Fun.holeOrb:Destroy() end) Fun.holeOrb = nil end
    if Fun.holeRing then pcall(function() Fun.holeRing:Destroy() end) Fun.holeRing = nil end
    for i = #Fun.nadoRings, 1, -1 do pcall(function() Fun.nadoRings[i]:Destroy() end) Fun.nadoRings[i] = nil end
    if Fun.rainbowTrail then pcall(function() Fun.rainbowTrail:Destroy() end) Fun.rainbowTrail = nil end
end

local function isProtectedFunPart(p)
    if not p or not p.Parent or not p:IsA("BasePart") then return true end
    if p.Anchored or p:IsA("Terrain") or p:IsDescendantOf(funFolder) or isPlayerDescendant(p) or isLobbyOrDisplay(p) then return true end
    if Track.kF[p] or Track.kG[p] or Track.kChad[p] or Track.kI[p] or Track.kK[p] then return true end
    if isF(p) or isG(p) or isChad(p) or isIdol(p) or isCursedIdol(p) or isKey(p) then return true end
    if p.Parent and (nameLooksFrag(p.Parent.Name) or inL(p.Parent.Name, Lists.Glass) or inL(p.Parent.Name, Lists.Chad) or inL(p.Parent.Name, Lists.Idol) or nameLooksKey(p.Parent.Name)) then
        return true
    end
    return false
end

local function scanFunParts()
    for i = #Fun.parts, 1, -1 do Fun.parts[i] = nil end
    local h = HRP()
    if not h then return end
    local rad = C.FunRadius or 110
    local okSpatial = pcall(function()
        local op = OverlapParams.new()
        op.FilterType = Enum.RaycastFilterType.Exclude
        local excl = {funFolder}
        if LP.Character then table.insert(excl, LP.Character) end
        local lobby = workspace:FindFirstChild("Lobby")
        if lobby then table.insert(excl, lobby) end
        op.FilterDescendantsInstances = excl
        local hits = workspace:GetPartBoundsInRadius(h.Position, rad, op)
        for _, o in ipairs(hits) do
            if not isProtectedFunPart(o) then
                table.insert(Fun.parts, o)
                if #Fun.parts >= 48 then break end
            end
        end
    end)
    if not okSpatial then
        pcall(function()
            for _, o in ipairs(workspace:GetDescendants()) do
                if o:IsA("BasePart") and not isProtectedFunPart(o) and (o.Position - h.Position).Magnitude <= rad then
                    table.insert(Fun.parts, o)
                    if #Fun.parts >= 48 then break end
                end
            end
        end)
    end
    L.FunStat.Text = string.format("已捕获散落方块: %d | 半径: %d", #Fun.parts, rad)
end

B.Shock.MouseButton1Click:Connect(function()
    local h = HRP()
    if not h then N("无角色") return end
    scanFunParts()
    local count = 0
    for _, p in ipairs(Fun.parts) do
        if p and p.Parent and not p.Anchored then
            pcall(function()
                local dir = p.Position - h.Position
                local unit = dir.Magnitude > 0.5 and dir.Unit or Vector3.new(1, 0.5, 0)
                p.AssemblyLinearVelocity = unit * 155 + Vector3.new(0, 80, 0)
                count = count + 1
            end)
        end
    end
    local wave = Instance.new("Part", funFolder)
    wave.Shape = Enum.PartType.Ball; wave.Material = Enum.Material.Neon; wave.Color = Color3.fromRGB(192, 132, 252)
    wave.Transparency = 0.35; wave.Anchored = true; wave.CanCollide = false; wave.Size = Vector3.new(3, 3, 3); wave.Position = h.Position
    local t = tw(wave, 0.45, {Size = Vector3.new(80, 80, 80), Transparency = 1})
    if t then t.Completed:Connect(function() pcall(function() wave:Destroy() end) end) else Debris:AddItem(wave, 0.5) end
    N("💥 震波已弹飞 " .. count .. " 个散落方块")
end)
B.RadUp.MouseButton1Click:Connect(function()
    C.FunRadius = math.min(220, (C.FunRadius or 110) + 30)
    L.FunStat.Text = string.format("已捕获散落方块: %d | 半径: %d", #Fun.parts, C.FunRadius)
end)
B.RadDn.MouseButton1Click:Connect(function()
    C.FunRadius = math.max(50, (C.FunRadius or 110) - 30)
    L.FunStat.Text = string.format("已捕获散落方块: %d | 半径: %d", #Fun.parts, C.FunRadius)
end)

table.insert(S.conns, RunService.Heartbeat:Connect(function(dt)
    if S.disposed then return end
    local h = HRP()
    if not h then return end
    local now = tick()

    if (C.BlackHole or C.PartTornado) and now - Fun.lastScan >= 0.45 then
        Fun.lastScan = now
        scanFunParts()
    end

    if C.BlackHole then
        if not Fun.holeOrb or not Fun.holeOrb.Parent then
            Fun.holeOrb = Instance.new("Part", funFolder)
            Fun.holeOrb.Shape = Enum.PartType.Ball; Fun.holeOrb.Size = Vector3.new(5.5, 5.5, 5.5)
            Fun.holeOrb.Material = Enum.Material.Neon; Fun.holeOrb.Color = Color3.fromRGB(28, 12, 48)
            Fun.holeOrb.Anchored = true; Fun.holeOrb.CanCollide = false; Fun.holeOrb.CastShadow = false

            Fun.holeRing = Instance.new("Part", funFolder)
            Fun.holeRing.Size = Vector3.new(12, 0.35, 12); Fun.holeRing.Material = Enum.Material.Neon
            Fun.holeRing.Color = Color3.fromRGB(168, 85, 247); Fun.holeRing.Transparency = 0.35
            Fun.holeRing.Anchored = true; Fun.holeRing.CanCollide = false; Fun.holeRing.CastShadow = false
            Instance.new("SpecialMesh", Fun.holeRing).MeshType = Enum.MeshType.Cylinder
        end
        local center = h.Position + Vector3.new(0, 15, 0)
        Fun.holeOrb.Position = center
        Fun.holeRing.CFrame = CFrame.new(center) * CFrame.Angles(0, now * 5, math.rad(90))
        for _, p in ipairs(Fun.parts) do
            if p and p.Parent and not p.Anchored then
                pcall(function()
                    local off = center - p.Position
                    local dist = off.Magnitude
                    if dist > 0.5 then
                        local pull = off.Unit * math.clamp(dist * 3.8, 20, 125)
                        local swirl = off:Cross(Vector3.yAxis)
                        local swUnit = swirl.Magnitude > 0.1 and swirl.Unit or Vector3.xAxis
                        p.AssemblyLinearVelocity = pull + swUnit * 38 + Vector3.new(0, 5, 0)
                    end
                end)
            end
        end
    elseif Fun.holeOrb then
        pcall(function() Fun.holeOrb:Destroy() end) Fun.holeOrb = nil
        if Fun.holeRing then pcall(function() Fun.holeRing:Destroy() end) Fun.holeRing = nil end
    end

    if C.PartTornado then
        for idx, p in ipairs(Fun.parts) do
            if p and p.Parent and not p.Anchored then
                pcall(function()
                    local hSlot = (idx % 10) * 2.6 + 2
                    local rad = 8 + hSlot * 0.55
                    local ang = now * 5.4 + idx * 0.75
                    local target = h.Position + Vector3.new(math.cos(ang) * rad, hSlot, math.sin(ang) * rad)
                    p.AssemblyLinearVelocity = (target - p.Position) * 7.5 + Vector3.new(0, 8, 0)
                end)
            end
        end
    end

    if C.FakeNado then
        if #Fun.nadoRings == 0 or not Fun.nadoRings[1].Parent then
            for i = #Fun.nadoRings, 1, -1 do Fun.nadoRings[i] = nil end
            for i = 1, 6 do
                local r = Instance.new("Part", funFolder)
                local w = 4 + i * 2.6
                r.Size = Vector3.new(w, 0.8, w); r.Material = Enum.Material.ForceField
                r.Color = Color3.fromRGB(148, 197, 255); r.Transparency = 0.45
                r.Anchored = true; r.CanCollide = false; r.CastShadow = false
                table.insert(Fun.nadoRings, r)
            end
        end
        for i, r in ipairs(Fun.nadoRings) do
            if r and r.Parent then
                local yOff = (i - 1) * 3.2 + 1
                r.CFrame = CFrame.new(h.Position + Vector3.new(math.cos(now * 3.5 + i) * (i * 0.45), yOff, math.sin(now * 3.5 + i) * (i * 0.45))) * CFrame.Angles(0, now * (6 - i * 0.4), 0)
            end
        end
    elseif #Fun.nadoRings > 0 then
        for i = #Fun.nadoRings, 1, -1 do pcall(function() Fun.nadoRings[i]:Destroy() end) Fun.nadoRings[i] = nil end
    end

    if C.SpinRainbow then
        if not Fun.rainbowTrail or Fun.rainbowTrail.Parent ~= h then
            local a0 = h:FindFirstChild("TauTrailA0") or Instance.new("Attachment", h)
            a0.Name = "TauTrailA0"; a0.Position = Vector3.new(0, 2, 0)
            local a1 = h:FindFirstChild("TauTrailA1") or Instance.new("Attachment", h)
            a1.Name = "TauTrailA1"; a1.Position = Vector3.new(0, -2, 0)
            Fun.rainbowTrail = Instance.new("Trail", h)
            Fun.rainbowTrail.Attachment0 = a0; Fun.rainbowTrail.Attachment1 = a1
            Fun.rainbowTrail.Lifetime = 0.65; Fun.rainbowTrail.LightEmission = 1
            Fun.rainbowTrail.Color = ColorSequence.new({
                ColorSequenceKeypoint.new(0, Color3.fromRGB(255, 60, 90)),
                ColorSequenceKeypoint.new(0.25, Color3.fromRGB(250, 204, 21)),
                ColorSequenceKeypoint.new(0.5, Color3.fromRGB(52, 211, 153)),
                ColorSequenceKeypoint.new(0.75, Color3.fromRGB(56, 189, 248)),
                ColorSequenceKeypoint.new(1, Color3.fromRGB(192, 132, 252)),
            })
        end
        if not S.isMoving then
            pcall(function() h.CFrame = h.CFrame * CFrame.Angles(0, dt * 14, 0) end)
        end
    elseif Fun.rainbowTrail then
        pcall(function() Fun.rainbowTrail:Destroy() end) Fun.rainbowTrail = nil
    end
end))

local function shutdownScript()
    if S.disposed then return end
    S.disposed = true
    for k in pairs(C) do if type(C[k]) == "boolean" then C[k] = false end end
    pcall(function() workspace.Gravity = Fun.origGravity end)
    pcall(function() local hum = HUM(); if hum then hum.WalkSpeed = 16 end end)
    clearFunFX()
    pcall(function() if funFolder then funFolder:Destroy() end end)
    if S.activeMoveTween then pcall(function() S.activeMoveTween:Cancel() end) S.activeMoveTween = nil end
    for i = #S.charConns, 1, -1 do pcall(function() S.charConns[i]:Disconnect() end) S.charConns[i] = nil end
    for i = #S.conns, 1, -1 do pcall(function() S.conns[i]:Disconnect() end) S.conns[i] = nil end
    pcall(clrESP)
    if UI.Loader and UI.Loader.Parent then pcall(function() UI.Loader:Destroy() end) end
    local t = tw(UI.Main, 0.18, {Size = UDim2.new(0, mainW, 0, 0), BackgroundTransparency = 0.6}, Enum.EasingStyle.Quad, Enum.EasingDirection.In)
    if t then t.Completed:Connect(function() if Gui then pcall(function() Gui:Destroy() end) end end)
    elseif Gui then pcall(function() Gui:Destroy() end) end
    N("已彻底关闭并停止 tau mini+")
end
UI.ClB.MouseButton1Click:Connect(shutdownScript)

-- 主循环（零周期性全图卡顿 + 75 秒倒数重进当前服）
task.spawn(function()
    pcall(loadConfig)
    task.spawn(function() pcall(fullScan, true); pcall(detectCurrentMode) end)
    pcall(readLobbyFrag)
    S.lastLobbyRead = tick()
    while not S.disposed and Gui and Gui.Parent do
        pcall(function()
            local now = tick()
            if C.Fullbright then applyFullbright() end
            scanNearestHazard()
            if S.modeValObj and S.modeValObj.Parent then
                detectCurrentMode()
            elseif now - S.lastModeSearch >= 60 then
                task.spawn(detectCurrentMode)
            end
            if now - S.lastLobbyRead >= 120 then S.lastLobbyRead = now; task.spawn(readLobbyFrag) end
            if now - (S.lastQuickScan or 0) >= 2.5 then
                S.lastQuickScan = now
                quickScanShallow()
            end

            local fc, gc, cc = countTable(Track.kF), countTable(Track.kG), countTable(Track.kChad)
            local ic, cic, kc, lc = countTable(Track.kI), countTable(Track.kCI), countTable(Track.kK), countTable(Track.kLoot)

            if fc == 0 and not S.isMoving and not S.scanning and now - S.lastFullScan >= 35 then
                task.spawn(function() pcall(fullScan, true) end)
            end

            L.Status.Text = (C.Auto and "状态: Auto ON" or "状态: 关闭") .. " | 模式: " .. S.modeName
            L.Frag.Text = string.format("血月碎片: 地图 %d | 本局 %d | 大厅 %d/%d", fc, S.myF, S.serverFrag, S.NEED_FRAG)
            L.Glass.Text = string.format("眼镜: %s(%d) | Chad: %d | Idol: %d", (S.gotG or gc > 0) and "有" or "无", gc, cc, ic)
            L.RFrag.Text = "血月碎片: " .. fc .. " 个"
            L.RGlass.Text = "神秘眼镜: " .. gc .. " 个"
            L.RChad.Text = cc > 0 and ("Chad Boss: 在场 (" .. cc .. ") [已锁换服]") or "Chad Boss: 未出现"
            L.RIdol.Text = string.format("Idol / Cursed: %d / %d", ic, cic)
            L.RKey.Text = "钥匙数量: " .. kc
            L.RLoot.Text = "普通物资点: " .. lc .. " 个"
            L.RMode.Text = "当前模式: " .. S.modeName .. (S.isSpecial and " (覆盖物资)" or " (可刷碎片)")

            if S.nearestHazard then
                L.Hazard.Text = string.format("最近危险: %s (%dm)", S.nearestHazard.name, S.nearestHazard.dist)
                L.Hazard.TextColor3 = S.nearestHazard.dist < 58 and Color3.fromRGB(248, 113, 113) or Color3.fromRGB(253, 224, 71)
                L.RHazard.Text = string.format("最近危险源: %s (%dm)", S.nearestHazard.name, S.nearestHazard.dist)
                local h = HRP()
                if C.AutoDodge and not C.SafePad and not S.isMoving and S.nearestHazard.dist < 48 and fc == 0 and h and h.Position.Y < 95 and now - S.lastDodgeTick > 2.6 then
                    S.lastDodgeTick = now
                    local dodgePos = Vector3.new(h.Position.X, math.min(h.Position.Y + 36, 115), h.Position.Z)
                    task.spawn(function() tweenToCFrame(CFrame.new(dodgePos)) end)
                    N("AutoDodge: 躲避 " .. S.nearestHazard.name)
                end
            else
                L.Hazard.Text = "最近危险源: 安全 (未发现龙卷风)"
                L.Hazard.TextColor3 = Color3.fromRGB(134, 239, 172)
                L.RHazard.Text = "最近危险源: 安全"
            end

            if C.Auto and not S.isMoving and now - S.lastLootTick >= 0.8 then
                S.lastLootTick = now
                local h = HRP()
                local hp = h and h.Position or Vector3.zero
                local function pickClosest(tbl, allowIgnored)
                    local bestObj, bestDist = nil, math.huge
                    for o in pairs(tbl) do
                        if o and o.Parent and (allowIgnored or not S.ignoredPickups[o]) and (not S.tried[o] or now >= S.tried[o]) and isValidWorldItem(o) then
                            local p = best(o, true)
                            if p then
                                local d = (p.Position - hp).Magnitude
                                if d < bestDist then bestDist = d; bestObj = o end
                            end
                        end
                    end
                    return bestObj
                end
                local targetObj, targetTyp = pickClosest(Track.kF, true), "Fragment"
                if not targetObj and not C.OnlyFrag and not S.gotG then
                    targetObj, targetTyp = pickClosest(Track.kG, false), "Glasses"
                end
                if not targetObj and C.AutoIdol and not S.gotI then
                    targetObj, targetTyp = pickClosest(Track.kI, false), "Idol"
                end
                if targetObj then
                    task.spawn(function() pickup(targetObj, targetTyp) end)
                end
            end

            if C.ESP and now - S.lastEspTick >= 1.5 then
                S.lastEspTick = now
                local key = fc .. ":" .. gc .. ":" .. cc .. ":" .. ic .. ":" .. kc
                if key ~= S.lastEspKey or C.ESPLabels ~= S.lastEspLabels then
                    S.lastEspKey = key
                    S.lastEspLabels = C.ESPLabels
                    clrESP()
                    for o in pairs(Track.kF) do addESP(o, Color3.fromRGB(255, 70, 70), "血月碎片") end
                    for o in pairs(Track.kG) do addESP(o, Color3.fromRGB(80, 220, 220), "神秘眼镜") end
                    for o in pairs(Track.kChad) do addESP(o, Color3.fromRGB(251, 191, 36), "Chad Boss") end
                    for o in pairs(Track.kI) do addESP(o, Color3.fromRGB(190, 140, 255), "Idol") end
                    for o in pairs(Track.kK) do addESP(o, Color3.fromRGB(100, 255, 140), "钥匙") end
                elseif C.ESPLabels then
                    refreshESPDistances()
                end
            elseif not C.ESP and S.lastEspKey ~= "" then
                S.lastEspKey = ""; clrESP()
            end

            if C.AFK and now - S.lastAfkTick >= 25 then
                S.lastAfkTick = now
                pcall(function()
                    if VU and typeof(VU.CaptureController) == "function" then VU:CaptureController() end
                    if VU and typeof(VU.ClickButton2) == "function" then VU:ClickButton2(Vector2.new()) end
                end)
            end
            if C.AutoHelp and now - S.lastHelpFire >= 4 then fireCallForHelp("auto") end

            if isHopBlocked() then
                S.emptyStreak = 0
                S.joinTime = now
                L.Hop.Text = hasFragLock() and "有碎片/眼镜/Chad → 禁止重进" or string.format("大厅 %d/%d → 保房不重进", S.serverFrag, S.NEED_FRAG)
            elseif fc == 0 and (C.OnlyFrag or gc == 0) and C.Auto and C.AutoHop then
                local elapsed = now - S.joinTime
                local targetSec = tonumber(C.MinStaySec) or 75
                local remain = math.max(0, math.ceil(targetSec - elapsed))
                if C.SkipSpecialMode and S.isSpecial then
                    doSmartHop("覆盖物资模式无碎片")
                elseif C.FastHop and lc > 0 then
                    S.emptyStreak = S.emptyStreak + 1
                    L.Hop.Text = string.format("快速检测无碎片 %d/2 → 重进", S.emptyStreak)
                    if S.emptyStreak >= 2 then doSmartHop("物资已刷且无碎片") end
                elseif remain <= 0 then
                    L.Hop.Text = "倒数结束 → 正在重进当前服..."
                    doSmartHop(string.format("倒数 %ds 无碎片重进", targetSec))
                else
                    L.Hop.Text = string.format("无碎片倒数 %ds → 重进当前服", remain)
                end
            else
                S.emptyStreak = 0
                S.joinTime = now
                L.Hop.Text = "重进状态: 待命"
            end
        end)
        task.wait(1)
    end
end)

B.ScanNow.MouseButton1Click:Connect(function()
    S.failCounts = setmetatable({}, {__mode = "k"})
    S.ignoredPickups = setmetatable({}, {__mode = "k"})
    S.tried = setmetatable({}, {__mode = "k"})
    task.spawn(function()
        local fc, gc, cc = fullScan(true)
        N(string.format("扫描: 碎片 %d | 眼镜 %d | Chad %d", fc, gc, cc))
    end)
end)
B.Reset.MouseButton1Click:Connect(function() resetRoundState("手动") end)
B.HopNow.MouseButton1Click:Connect(function() doSmartHop("手动重进当前服") end)

local simpleKeys = {"Auto", "OnlyFrag", "AutoIdol", "Fullbright", "ESP", "TweenMove", "Noclip", "InfJump", "AutoDodge", "AutoHop", "KickRejoin", "AutoReload", "SkipSpecialMode", "AFK", "Rejoin", "AutoHelp", "SpinRainbow", "FakeNado"}
for _, key in ipairs(simpleKeys) do
    local t = Togs[key]
    if t then
        t.btn.MouseButton1Click:Connect(function()
            C[key] = not C[key]
            if (key == "Auto" or key == "AutoHop") and C[key] then
                S.joinTime = tick()
                S.emptyStreak = 0
            end
            setTog(key, C[key])
        end)
    end
end

Togs.SpeedBoost.btn.MouseButton1Click:Connect(function()
    C.SpeedBoost = not C.SpeedBoost
    setTog("SpeedBoost", C.SpeedBoost)
    pcall(function() local hum = HUM(); if hum then hum.WalkSpeed = C.SpeedBoost and 32 or 16 end end)
end)

Togs.SafePad.btn.MouseButton1Click:Connect(function()
    C.SafePad = not C.SafePad
    setTog("SafePad", C.SafePad)
    toggleSafePad(C.SafePad)
end)

Togs.BlackHole.btn.MouseButton1Click:Connect(function()
    C.BlackHole = not C.BlackHole
    if C.BlackHole and C.PartTornado then C.PartTornado = false; setTog("PartTornado", false) end
    setTog("BlackHole", C.BlackHole)
    if C.BlackHole then scanFunParts() end
end)

Togs.PartTornado.btn.MouseButton1Click:Connect(function()
    C.PartTornado = not C.PartTornado
    if C.PartTornado and C.BlackHole then C.BlackHole = false; setTog("BlackHole", false) end
    setTog("PartTornado", C.PartTornado)
    if C.PartTornado then scanFunParts() end
end)

Togs.LowGravity.btn.MouseButton1Click:Connect(function()
    C.LowGravity = not C.LowGravity
    setTog("LowGravity", C.LowGravity)
    pcall(function() workspace.Gravity = C.LowGravity and 48 or Fun.origGravity end)
end)

-- 防 277 / 断线恢复（受碎片/Chad锁保护）
pcall(function()
    local GuiService = game:GetService("GuiService")
    table.insert(S.conns, GuiService.ErrorMessageChanged:Connect(function()
        if S.disposed then return end
        pcall(function()
            local msg = tostring(GuiService:GetErrorMessage() or "")
            if msg == "" or not C.Rejoin or isHopBlocked() then return end
            local low = string.lower(msg)
            if string.find(low, "277", 1, true) or string.find(low, "connection", 1, true) or string.find(low, "disconnect", 1, true) then
                N("检测到断线/277 → 安全重进")
                task.wait(1.2)
                doSmartHop("277:" .. msg)
            end
        end)
    end))
end)

-- Disasters Studio 加载完成后弹出主界面
task.spawn(function()
    local steps = {
        {0.34, 0.32, "32%", "正在初始化服务与节日主题..."},
        {0.38, 0.72, "72%", "正在装载避风/Chad锁与物理模块..."},
        {0.34, 1.00, "100%", "Disasters Studio 加载完成！"},
    }
    for _, stp in ipairs(steps) do
        if S.disposed then return end
        UI.LStep.Text = stp[4]; UI.LPct.Text = stp[3]
        tw(UI.LFill, stp[1], {Size = UDim2.new(stp[2], 0, 1, 0)}, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
        task.wait(stp[1] + 0.05)
    end
    task.wait(0.18)
    if S.disposed then return end
    local outAnim = tw(UI.Loader, 0.22, {Size = UDim2.new(0, loadW, 0, 0), BackgroundTransparency = 1}, Enum.EasingStyle.Quad, Enum.EasingDirection.In)
    if outAnim then outAnim.Completed:Wait() end
    pcall(function() if UI.Loader then UI.Loader:Destroy() end end)
    if S.disposed or not Gui or not Gui.Parent then return end
    UI.Main.Visible = true
    tw(UI.Main, 0.34, {Size = UDim2.new(0, mainW, 0, mainH), BackgroundTransparency = 0}, Enum.EasingStyle.Back, Enum.EasingDirection.Out)
    N(isMobile and "📱 Disasters Studio · 手机版已就绪" or "💻 Disasters Studio · 电脑版已就绪 (RightShift 隐显)")
end) 
