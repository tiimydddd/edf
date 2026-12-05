-- 灾难警告 · VIP 翻新版（含 4 列灾难网格 + 随几月几日自动切换主题 + Disasters Studio 启动加载）
-- PlaceId: 7479931846
local Players = game:GetService("Players")
local TeleportService = game:GetService("TeleportService")
local LocalPlayer = Players.LocalPlayer
local CoreGui = game:GetService("CoreGui")
local StarterGui = game:GetService("StarterGui")
local UserInputService = game:GetService("UserInputService")
local TweenService = game:GetService("TweenService")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local SoundService = game:GetService("SoundService")
local Workspace = game:GetService("Workspace")
local PLACE_ID = 7479931846

local function tw(obj, dur, props, style, dir)
    if not obj then return nil end
    local ok, anim = pcall(function()
        local t = TweenService:Create(obj, TweenInfo.new(dur or 0.2, style or Enum.EasingStyle.Quad, dir or Enum.EasingDirection.Out), props)
        t:Play()
        return t
    end)
    return ok and anim or nil
end

local function tweenToCF(cf)
    local c = LocalPlayer.Character
    local h = c and c:FindFirstChild("HumanoidRootPart")
    if not h or not cf then return end
    local dist = (h.Position - cf.Position).Magnitude
    if dist <= 3 or dist >= 2500 then
        pcall(function() h.CFrame = cf end)
        return
    end
    local dur = math.clamp(dist / 180, 0.14, 1.8)
    local ok = pcall(function()
        h.AssemblyLinearVelocity = Vector3.zero
        local t = TweenService:Create(h, TweenInfo.new(dur, Enum.EasingStyle.Linear), {CFrame = cf})
        t:Play()
        t.Completed:Wait()
        h.AssemblyLinearVelocity = Vector3.zero
    end)
    if not ok then pcall(function() h.CFrame = cf end) end
end

local function getDateTheme()
    local d = os.date("*t")
    local m, day = d.month, d.day
    local dateStr = string.format("%d月%d日", m, day)
    if m == 12 then
        local tag = (day >= 24 and day <= 26) and "圣诞节" or "圣诞冬季"
        return { Name = dateStr .. " · " .. tag, Bg = Color3.fromRGB(17, 25, 23), Side = Color3.fromRGB(13, 20, 18), Top = Color3.fromRGB(127, 29, 29), Card = Color3.fromRGB(23, 34, 31), On = Color3.fromRGB(185, 28, 28), Off = Color3.fromRGB(38, 52, 48), Border = Color3.fromRGB(217, 119, 6), Text = Color3.fromRGB(244, 246, 245) }
    elseif (m == 1 and (day <= 3 or day >= 20)) or (m == 2 and day <= 20 and day ~= 14) then
        return { Name = dateStr .. " · 新春", Bg = Color3.fromRGB(27, 17, 19), Side = Color3.fromRGB(20, 12, 14), Top = Color3.fromRGB(153, 27, 27), Card = Color3.fromRGB(36, 22, 25), On = Color3.fromRGB(220, 38, 38), Off = Color3.fromRGB(58, 36, 40), Border = Color3.fromRGB(245, 158, 11), Text = Color3.fromRGB(254, 243, 199) }
    elseif (m == 10 and day >= 24) or (m == 11 and day <= 2) then
        return { Name = dateStr .. " · 万圣夜", Bg = Color3.fromRGB(26, 20, 16), Side = Color3.fromRGB(20, 15, 12), Top = Color3.fromRGB(154, 52, 18), Card = Color3.fromRGB(35, 27, 21), On = Color3.fromRGB(234, 88, 12), Off = Color3.fromRGB(58, 45, 36), Border = Color3.fromRGB(251, 146, 60), Text = Color3.fromRGB(255, 237, 213) }
    else
        return { Name = dateStr, Bg = Color3.fromRGB(17, 22, 32), Side = Color3.fromRGB(13, 17, 26), Top = Color3.fromRGB(24, 33, 50), Card = Color3.fromRGB(25, 33, 48), On = Color3.fromRGB(55, 120, 220), Off = Color3.fromRGB(40, 50, 72), Border = Color3.fromRGB(70, 95, 140), Text = Color3.fromRGB(235, 240, 250) }
    end
end
local T = getDateTheme()

local DisasterList = {
    {"Meteors", "Meteors"}, {"Hurricane", "Hurricane"}, {"Tornado", "Tornado"}, {"Solar Flares", "SolarFlares"},
    {"Hostile Planes", "HostilePlanes"}, {"Volcano", "Volcano"}, {"Tsunamis", "Tsunamis"}, {"Limnic Eruptions", "LimnicEruptions"},
    {"Avalanche", "Avalanche"}, {"Dust Bowl", "DustBowl"}, {"Gamma Rays", "GammaRays"}, {"Blizzard", "Blizzard"},
    {"Krampus", "Krampus"}, {"Krampus 2021", "Krampus2021"}, {"Nian", "Nian"}, {"Jellybean", "Jellybean"},
    {"Hoshi Attack", "HoshiAttack"}, {"Air Strikes", "AirStrikes"}, {"Acid Rain", "AcidRain"}, {"Toast Attack", "ToastAttack"},
    {"Ritual Storm", "RitualStorm"}, {"Battleship", "Battleship"}, {"Chemical Storm", "ChemicalStorm"}, {"Typhoon", "Typhoon"},
    {"Homing Rays", "HomingRays"}, {"Comet Shower", "CometShower"}, {"Stonenado", "Stonenado"}, {"Random", "Random"},
}

local Settings = { AutoFarm = false, DangerAuto = false, RejoinUntilDanger = false, AntiAFK = false, God = false, ChestESP = false, CardESP = false, AutoCard = false, SpdOn = false, Spd = 24, JumpOn = false, MusicMuted = false, MusicVolume = 0.5 }
local savedCFrame = nil

local function Notify(msg)
    pcall(function() StarterGui:SetCore("SendNotification", { Title = "灾难警告 VIP", Text = tostring(msg), Duration = 3 }) end)
end

pcall(function()
    local old = CoreGui:FindFirstChild("DisasterWarning_VIP_V2")
    if old then old:Destroy() end
    local pg = LocalPlayer and LocalPlayer:FindFirstChild("PlayerGui")
    if pg then
        local oldPg = pg:FindFirstChild("DisasterWarning_VIP_V2")
        if oldPg then oldPg:Destroy() end
    end
end)

local ScreenGui = Instance.new("ScreenGui")
ScreenGui.Name = "DisasterWarning_VIP_V2"
ScreenGui.ResetOnSpawn = false
ScreenGui.DisplayOrder = 999999
pcall(function()
    local pg = LocalPlayer and (LocalPlayer:FindFirstChild("PlayerGui") or LocalPlayer:WaitForChild("PlayerGui", 5))
    if pg then ScreenGui.Parent = pg end
end)
if not ScreenGui.Parent then
    ScreenGui.Parent = (typeof(gethui) == "function" and gethui()) or CoreGui
end

local cam = Workspace.CurrentCamera
local vp = cam and cam.ViewportSize or Vector2.new(800, 600)
local isMobile = UserInputService.TouchEnabled and (vp.X <= 920)
local mainW = isMobile and math.clamp(vp.X - 24, 276, 420) or math.clamp(vp.X - 32, 320, 520)
local mainH = isMobile and math.clamp(vp.Y - 36, 230, 390) or math.clamp(vp.Y - 48, 280, 425)
local minW = isMobile and 146 or 190
local isMin = false
local disposed = false
local conns = {}

local Main = Instance.new("Frame", ScreenGui)
Main.Size = UDim2.new(0, mainW, 0, 0)
Main.Position = UDim2.new(0.5, -math.floor(mainW / 2), 0.5, -math.floor(mainH / 2))
Main.BackgroundColor3 = T.Bg
Main.BackgroundTransparency = 0.25
Main.ClipsDescendants = true
Main.BorderSizePixel = 0
Main.Visible = false
Instance.new("UICorner", Main).CornerRadius = UDim.new(0, 12)
local st = Instance.new("UIStroke", Main); st.Color = T.Border; st.Thickness = 1.2; st.Transparency = 0.35

-- Disasters Studio 启动加载界面
local loadW = isMobile and math.clamp(vp.X - 48, 232, 280) or 300
local loadH = 114
local Loader = Instance.new("Frame", ScreenGui)
Loader.Size = UDim2.new(0, loadW, 0, 0)
Loader.Position = UDim2.new(0.5, -math.floor(loadW / 2), 0.5, -math.floor(loadH / 2))
Loader.BackgroundColor3 = T.Bg
Loader.BackgroundTransparency = 0.2
Loader.ClipsDescendants = true
Loader.BorderSizePixel = 0
Loader.ZIndex = 20
Instance.new("UICorner", Loader).CornerRadius = UDim.new(0, 12)
local lSt = Instance.new("UIStroke", Loader); lSt.Color = T.Border; lSt.Thickness = 1.5; lSt.Transparency = 0.25

local LTitle = Instance.new("TextLabel", Loader)
LTitle.Size = UDim2.new(1, -28, 0, 26); LTitle.Position = UDim2.new(0, 14, 0, 14)
LTitle.BackgroundTransparency = 1; LTitle.Text = "Disasters Studio"; LTitle.TextColor3 = T.Text
LTitle.Font = Enum.Font.GothamBold; LTitle.TextSize = 17; LTitle.TextXAlignment = Enum.TextXAlignment.Left

local LSub = Instance.new("TextLabel", Loader)
LSub.Size = UDim2.new(1, -28, 0, 16); LSub.Position = UDim2.new(0, 14, 0, 40)
LSub.BackgroundTransparency = 1; LSub.Text = T.Name .. " · 灾难警告 VIP"; LSub.TextColor3 = Color3.fromRGB(180, 190, 205)
LSub.Font = Enum.Font.Gotham; LSub.TextSize = 11; LSub.TextXAlignment = Enum.TextXAlignment.Left

local LStep = Instance.new("TextLabel", Loader)
LStep.Size = UDim2.new(1, -76, 0, 16); LStep.Position = UDim2.new(0, 14, 0, 62)
LStep.BackgroundTransparency = 1; LStep.Text = "正在加载模块..."; LStep.TextColor3 = Color3.fromRGB(148, 163, 184)
LStep.Font = Enum.Font.Gotham; LStep.TextSize = 11; LStep.TextXAlignment = Enum.TextXAlignment.Left

local LPct = Instance.new("TextLabel", Loader)
LPct.Size = UDim2.new(1, -28, 0, 16); LPct.Position = UDim2.new(0, 14, 0, 62)
LPct.BackgroundTransparency = 1; LPct.Text = "0%"; LPct.TextColor3 = T.Text
LPct.Font = Enum.Font.GothamBold; LPct.TextSize = 11; LPct.TextXAlignment = Enum.TextXAlignment.Right

local LTrack = Instance.new("Frame", Loader)
LTrack.Size = UDim2.new(1, -28, 0, 8); LTrack.Position = UDim2.new(0, 14, 0, 86)
LTrack.BackgroundColor3 = T.Side; LTrack.BorderSizePixel = 0
Instance.new("UICorner", LTrack).CornerRadius = UDim.new(1, 0)

local LFill = Instance.new("Frame", LTrack)
LFill.Size = UDim2.new(0, 0, 1, 0); LFill.BackgroundColor3 = T.On; LFill.BorderSizePixel = 0
Instance.new("UICorner", LFill).CornerRadius = UDim.new(1, 0)

tw(Loader, 0.28, {Size = UDim2.new(0, loadW, 0, loadH), BackgroundTransparency = 0}, Enum.EasingStyle.Back, Enum.EasingDirection.Out)

local TitleBar = Instance.new("Frame", Main)
TitleBar.Size = UDim2.new(1, 0, 0, 38)
TitleBar.BackgroundColor3 = T.Top
TitleBar.BorderSizePixel = 0
Instance.new("UICorner", TitleBar).CornerRadius = UDim.new(0, 12)

local Title = Instance.new("TextLabel", TitleBar)
Title.Size = UDim2.new(1, -80, 1, 0)
Title.Position = UDim2.new(0, 12, 0, 0)
Title.BackgroundTransparency = 1
Title.Text = "灾难警告 · VIP · " .. T.Name
Title.TextColor3 = T.Text
Title.Font = Enum.Font.GothamBold
Title.TextSize = 12
Title.TextTruncate = Enum.TextTruncate.AtEnd
Title.TextXAlignment = Enum.TextXAlignment.Left

local MinBtn = Instance.new("TextButton", TitleBar)
MinBtn.Size = UDim2.new(0, 28, 0, 26)
MinBtn.Position = UDim2.new(1, -66, 0, 6)
MinBtn.BackgroundColor3 = T.Card
MinBtn.Text = "-"
MinBtn.TextColor3 = Color3.new(1, 1, 1)
MinBtn.Font = Enum.Font.GothamBold
MinBtn.TextSize = 16
Instance.new("UICorner", MinBtn).CornerRadius = UDim.new(0, 6)

local CloseBtn = Instance.new("TextButton", TitleBar)
CloseBtn.Size = UDim2.new(0, 28, 0, 26)
CloseBtn.Position = UDim2.new(1, -34, 0, 6)
CloseBtn.BackgroundColor3 = Color3.fromRGB(185, 28, 28)
CloseBtn.Text = "×"
CloseBtn.TextColor3 = Color3.new(1, 1, 1)
CloseBtn.Font = Enum.Font.GothamBold
CloseBtn.TextSize = 15
Instance.new("UICorner", CloseBtn).CornerRadius = UDim.new(0, 6)
CloseBtn.MouseButton1Click:Connect(function()
    if disposed then return end
    disposed = true
    for k in pairs(Settings) do
        if type(Settings[k]) == "boolean" then Settings[k] = false end
    end
    for i = #conns, 1, -1 do pcall(function() conns[i]:Disconnect() end) conns[i] = nil end
    if Loader and Loader.Parent then pcall(function() Loader:Destroy() end) end
    local t = tw(Main, 0.18, {Size = UDim2.new(0, mainW, 0, 0), BackgroundTransparency = 0.6}, Enum.EasingStyle.Quad, Enum.EasingDirection.In)
    if t then t.Completed:Connect(function() if ScreenGui then ScreenGui:Destroy() end end) else ScreenGui:Destroy() end
    Notify("已彻底关闭并停止灾难警告脚本")
end)

-- 顶部横向 5 标签栏
local TabBar = Instance.new("Frame", Main)
TabBar.Size = UDim2.new(1, -20, 0, 32)
TabBar.Position = UDim2.new(0, 10, 0, 44)
TabBar.BackgroundColor3 = T.Side
TabBar.BorderSizePixel = 0
Instance.new("UICorner", TabBar).CornerRadius = UDim.new(0, 8)
local tabLayout = Instance.new("UIListLayout", TabBar)
tabLayout.FillDirection = Enum.FillDirection.Horizontal
tabLayout.Padding = UDim.new(0, 4)

local Content = Instance.new("Frame", Main)
Content.Size = UDim2.new(1, -20, 1, -88)
Content.Position = UDim2.new(0, 10, 0, 82)
Content.BackgroundTransparency = 1

MinBtn.MouseButton1Click:Connect(function()
    isMin = not isMin
    MinBtn.Text = isMin and "+" or "-"
    Title.Text = isMin and "灾难 · 已缩小" or ("灾难警告 · VIP · " .. T.Name)
    if isMin then
        tw(Main, 0.24, {Size = UDim2.new(0, minW, 0, 38)}, Enum.EasingStyle.Quart, Enum.EasingDirection.Out)
        task.delay(0.18, function()
            if isMin and not disposed then
                TabBar.Visible = false
                Content.Visible = false
            end
        end)
    else
        TabBar.Visible = true
        Content.Visible = true
        tw(Main, 0.28, {Size = UDim2.new(0, mainW, 0, mainH)}, Enum.EasingStyle.Back, Enum.EasingDirection.Out)
    end
end)

local Pages, Tabs = {}, {}
local function makeTabPage(name)
    local tb = Instance.new("TextButton", TabBar)
    tb.Size = UDim2.new(0.2, -4, 1, -4)
    tb.BackgroundColor3 = T.Side
    tb.Text = name
    tb.TextColor3 = Color3.fromRGB(180, 190, 205)
    tb.Font = Enum.Font.GothamBold
    tb.TextSize = 12
    Instance.new("UICorner", tb).CornerRadius = UDim.new(0, 6)

    local pg = Instance.new("ScrollingFrame", Content)
    pg.Size = UDim2.new(1, 0, 1, 0)
    pg.BackgroundTransparency = 1
    pg.BorderSizePixel = 0
    pg.ScrollBarThickness = 4
    pg.ScrollingEnabled = true
    pg.AutomaticCanvasSize = Enum.AutomaticSize.Y
    pg.CanvasSize = UDim2.new(0, 0, 0, 340)
    pg.Visible = false
    local pad = Instance.new("UIPadding", pg)
    pad.PaddingBottom = UDim.new(0, 16)
    Pages[name] = pg
    Tabs[name] = tb
    tb.MouseButton1Click:Connect(function()
        for k, p in pairs(Pages) do
            if k == name then
                p.Visible = true
                p.Position = UDim2.new(0, 0, 0, 12)
                tw(p, 0.22, {Position = UDim2.new(0, 0, 0, 0)}, Enum.EasingStyle.Quart, Enum.EasingDirection.Out)
            else
                p.Visible = false
            end
        end
        for k, b in pairs(Tabs) do
            tw(b, 0.18, {
                BackgroundColor3 = (k == name) and T.On or T.Side,
                TextColor3 = (k == name) and Color3.new(1, 1, 1) or Color3.fromRGB(180, 190, 205)
            })
        end
    end)
    return pg
end

local PFarm = makeTabPage("Farm")
local PExtra = makeTabPage("Extra")
local PTool = makeTabPage("Tool")
local PSave = makeTabPage("Save")
local PMusic = makeTabPage("Music")

local function addBtnRel(parent, text, xs, xo, y, ws, wo, h, col)
    local b = Instance.new("TextButton", parent)
    b.Position = UDim2.new(xs, xo, 0, y)
    b.Size = UDim2.new(ws, wo, 0, h)
    b.BackgroundColor3 = col or T.Off
    b.Text = text
    b.TextColor3 = T.Text
    b.Font = Enum.Font.GothamBold
    b.TextSize = 11
    b.TextWrapped = true
    Instance.new("UICorner", b).CornerRadius = UDim.new(0, 7)
    return b
end

-- Tool 页采用自适应列网格排列 28 种灾难
local KeyBtn = addBtnRel(PTool, "只拿钥匙", 0, 0, 4, 0.32, -2, 30, T.Card)
local AidBtn = addBtnRel(PTool, "拿急救包", 0.33, 0, 4, 0.32, -2, 30, T.Card)
local PtsBtn = addBtnRel(PTool, "加 10000 积分", 0.66, 0, 4, 0.34, -4, 30, T.On)
KeyBtn.MouseButton1Click:Connect(function() pcall(function() ReplicatedStorage.Misc.Key:FireServer() end); Notify("已拿钥匙") end)
AidBtn.MouseButton1Click:Connect(function() pcall(function() ReplicatedStorage.Misc.FirstAid:FireServer() end); Notify("已拿急救包") end)
PtsBtn.MouseButton1Click:Connect(function() pcall(function() ReplicatedStorage.Misc.Points:FireServer(10000) end); Notify("已加积分 +10000") end)

local gridCols = (mainW < 400) and 2 or 4
local gridWrap = Instance.new("Frame", PTool)
gridWrap.Position = UDim2.new(0, 0, 0, 44)
gridWrap.Size = UDim2.new(1, -6, 0, math.ceil(#DisasterList / gridCols) * 34)
gridWrap.BackgroundTransparency = 1
local grid = Instance.new("UIGridLayout", gridWrap)
grid.CellSize = UDim2.new(1 / gridCols, -4, 0, 30)
grid.CellPadding = UDim2.new(0, 4, 0, 4)

for _, item in ipairs(DisasterList) do
    local dName, rName = item[1], item[2]
    local btn = Instance.new("TextButton", gridWrap)
    btn.BackgroundColor3 = T.Card
    btn.Text = dName
    btn.TextColor3 = T.Text
    btn.Font = Enum.Font.Gotham
    btn.TextSize = 11
    btn.TextTruncate = Enum.TextTruncate.AtEnd
    Instance.new("UICorner", btn).CornerRadius = UDim.new(0, 6)
    btn.MouseButton1Click:Connect(function()
        local ok = pcall(function() ReplicatedStorage.VIPServer.Disasters[rName]:FireServer() end)
        Notify(ok and ("已排队: " .. dName) or "排队失败 (需 3.1/VIP)")
    end)
end

-- Farm / Extra / Save / Music 核心按钮
local AutoBtn = addBtnRel(PFarm, "Auto Farm", 0, 0, 6, 0.49, -2, 34, T.Off)
AutoBtn.MouseButton1Click:Connect(function()
    Settings.AutoFarm = not Settings.AutoFarm
    tw(AutoBtn, 0.18, {BackgroundColor3 = Settings.AutoFarm and T.On or T.Off})
end)

local KeyEnterBtn = addBtnRel(PFarm, "拿钥匙 → 避难所门", 0.51, 0, 6, 0.49, -4, 34, T.On)
KeyEnterBtn.MouseButton1Click:Connect(function()
    pcall(function() ReplicatedStorage.Misc.Key:FireServer() end)
    Notify("已触发拿钥匙流程")
end)

local GodBtn = addBtnRel(PExtra, "God / 锁血", 0, 0, 6, 0.49, -2, 34, T.Off)
GodBtn.MouseButton1Click:Connect(function()
    Settings.God = not Settings.God
    tw(GodBtn, 0.18, {BackgroundColor3 = Settings.God and T.On or T.Off})
end)

local SpdBtn = addBtnRel(PExtra, "疾跑 WalkSpeed=32", 0.51, 0, 6, 0.49, -4, 34, T.Off)
SpdBtn.MouseButton1Click:Connect(function()
    Settings.SpdOn = not Settings.SpdOn
    tw(SpdBtn, 0.18, {BackgroundColor3 = Settings.SpdOn and T.On or T.Off})
    pcall(function()
        local hum = LocalPlayer.Character and LocalPlayer.Character:FindFirstChildOfClass("Humanoid")
        if hum then hum.WalkSpeed = Settings.SpdOn and 32 or 16 end
    end)
end)

table.insert(conns, RunService.Heartbeat:Connect(function()
    if disposed then return end
    local c = LocalPlayer.Character
    local hum = c and c:FindFirstChildOfClass("Humanoid")
    if not hum then return end
    if Settings.God and hum.Health > 0 and hum.Health < hum.MaxHealth then
        pcall(function() hum.Health = hum.MaxHealth end)
    end
    if Settings.SpdOn and hum.WalkSpeed ~= 32 then
        pcall(function() hum.WalkSpeed = 32 end)
    end
end))

local SavePosBtn = addBtnRel(PSave, "保存当前位置", 0, 0, 6, 0.32, -2, 34, T.On)
local LoadPosBtn = addBtnRel(PSave, "Tween 传送保存点", 0.33, 0, 6, 0.32, -2, 34, T.Off)
local HopBtn = addBtnRel(PSave, "Server Hop", 0.66, 0, 6, 0.34, -4, 34, T.Card)
SavePosBtn.MouseButton1Click:Connect(function()
    local c = LocalPlayer.Character
    local h = c and c:FindFirstChild("HumanoidRootPart")
    if h then savedCFrame = h.CFrame; Notify("位置已保存") end
end)
LoadPosBtn.MouseButton1Click:Connect(function()
    if savedCFrame then tweenToCF(savedCFrame); Notify("已平滑传送到保存位置") end
end)
HopBtn.MouseButton1Click:Connect(function() pcall(function() TeleportService:Teleport(PLACE_ID, LocalPlayer) end) end)

local MuteBtn = addBtnRel(PMusic, "静音 / 取消静音", 0, 0, 6, 0.6, 0, 34, T.Off)
MuteBtn.MouseButton1Click:Connect(function()
    Settings.MusicMuted = not Settings.MusicMuted
    pcall(function() SoundService.Volume = Settings.MusicMuted and 0 or Settings.MusicVolume end)
    tw(MuteBtn, 0.18, {BackgroundColor3 = Settings.MusicMuted and T.On or T.Off})
end)

Pages["Farm"].Visible = true
Tabs["Farm"].BackgroundColor3 = T.On
Tabs["Farm"].TextColor3 = Color3.new(1, 1, 1)

-- Dragging (带边界钳制) & 电脑端 RightShift 隐显
local dragging, dragStart, startPos
TitleBar.InputBegan:Connect(function(i)
    if i.UserInputType == Enum.UserInputType.MouseButton1 or i.UserInputType == Enum.UserInputType.Touch then
        dragging = true; dragStart = i.Position; startPos = Main.Position
    end
end)
TitleBar.InputEnded:Connect(function(i)
    if i.UserInputType == Enum.UserInputType.MouseButton1 or i.UserInputType == Enum.UserInputType.Touch then dragging = false end
end)
table.insert(conns, UserInputService.InputChanged:Connect(function(i)
    if dragging and (i.UserInputType == Enum.UserInputType.MouseMovement or i.UserInputType == Enum.UserInputType.Touch) then
        local curVp = Workspace.CurrentCamera and Workspace.CurrentCamera.ViewportSize or vp
        local d = i.Position - dragStart
        local halfW = math.floor((isMin and minW or mainW) / 2)
        local halfH = math.floor((isMin and 38 or mainH) / 2)
        local nx = math.clamp(startPos.X.Offset + d.X, -math.floor(curVp.X / 2) + 8, math.floor(curVp.X / 2) - halfW * 2 - 8)
        local ny = math.clamp(startPos.Y.Offset + d.Y, -math.floor(curVp.Y / 2) + 8, math.floor(curVp.Y / 2) - halfH * 2 - 8)
        Main.Position = UDim2.new(0.5, nx, 0.5, ny)
    end
end))
table.insert(conns, UserInputService.InputBegan:Connect(function(i, gp)
    if gp or disposed then return end
    if i.KeyCode == Enum.KeyCode.RightShift then
        Main.Visible = not Main.Visible
    end
end))

-- Disasters Studio 加载完成后弹出主界面
task.spawn(function()
    local steps = {
        {0.34, 0.35, "35%", "正在同步主题与灾难列表..."},
        {0.38, 0.78, "78%", "正在初始化避难所与工具模块..."},
        {0.32, 1.00, "100%", "Disasters Studio 加载完成！"},
    }
    for _, stp in ipairs(steps) do
        if disposed then return end
        LStep.Text = stp[4]; LPct.Text = stp[3]
        tw(LFill, stp[1], {Size = UDim2.new(stp[2], 0, 1, 0)}, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
        task.wait(stp[1] + 0.05)
    end
    task.wait(0.18)
    if disposed then return end
    local outAnim = tw(Loader, 0.22, {Size = UDim2.new(0, loadW, 0, 0), BackgroundTransparency = 1}, Enum.EasingStyle.Quad, Enum.EasingDirection.In)
    if outAnim then outAnim.Completed:Wait() end
    pcall(function() if Loader then Loader:Destroy() end end)
    if disposed or not ScreenGui or not ScreenGui.Parent then return end
    Main.Visible = true
    tw(Main, 0.34, {Size = UDim2.new(0, mainW, 0, mainH), BackgroundTransparency = 0}, Enum.EasingStyle.Back, Enum.EasingDirection.Out)
    Notify(isMobile and "📱 Disasters Studio · 灾难警告手机版已就绪" or "💻 Disasters Studio · 灾难警告电脑版已就绪")
end)
