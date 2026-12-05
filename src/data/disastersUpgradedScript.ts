export const DISASTERS_UPGRADED_LUA = `-- 灾难警告 · VIP 翻新版（含 4 列灾难网格 + 随几月几日自动切换主题）
-- PlaceId: 7479931846
local Players = game:GetService("Players")
local TeleportService = game:GetService("TeleportService")
local LocalPlayer = Players.LocalPlayer
local CoreGui = game:GetService("CoreGui")
local StarterGui = game:GetService("StarterGui")
local UserInputService = game:GetService("UserInputService")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local SoundService = game:GetService("SoundService")
local Workspace = game:GetService("Workspace")
local PLACE_ID = 7479931846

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
end)

local ScreenGui = Instance.new("ScreenGui")
ScreenGui.Name = "DisasterWarning_VIP_V2"
ScreenGui.ResetOnSpawn = false
ScreenGui.DisplayOrder = 999999
ScreenGui.Parent = (typeof(gethui) == "function" and gethui()) or CoreGui

local Main = Instance.new("Frame", ScreenGui)
Main.Size = UDim2.new(0, 520, 0, 420)
Main.Position = UDim2.new(0.5, -260, 0.5, -210)
Main.BackgroundColor3 = T.Bg
Main.BorderSizePixel = 0
Instance.new("UICorner", Main).CornerRadius = UDim.new(0, 12)
local st = Instance.new("UIStroke", Main); st.Color = T.Border; st.Thickness = 1.2; st.Transparency = 0.35

local TitleBar = Instance.new("Frame", Main)
TitleBar.Size = UDim2.new(1, 0, 0, 40)
TitleBar.BackgroundColor3 = T.Top
TitleBar.BorderSizePixel = 0
Instance.new("UICorner", TitleBar).CornerRadius = UDim.new(0, 12)

local Title = Instance.new("TextLabel", TitleBar)
Title.Size = UDim2.new(1, -80, 1, 0)
Title.Position = UDim2.new(0, 14, 0, 0)
Title.BackgroundTransparency = 1
Title.Text = "灾难警告 · VIP · " .. T.Name
Title.TextColor3 = T.Text
Title.Font = Enum.Font.GothamBold
Title.TextSize = 14
Title.TextXAlignment = Enum.TextXAlignment.Left

local CloseBtn = Instance.new("TextButton", TitleBar)
CloseBtn.Size = UDim2.new(0, 26, 0, 26)
CloseBtn.Position = UDim2.new(1, -34, 0, 7)
CloseBtn.BackgroundColor3 = Color3.fromRGB(185, 28, 28)
CloseBtn.Text = "×"
CloseBtn.TextColor3 = Color3.new(1, 1, 1)
CloseBtn.Font = Enum.Font.GothamBold
CloseBtn.TextSize = 15
Instance.new("UICorner", CloseBtn).CornerRadius = UDim.new(0, 6)
CloseBtn.MouseButton1Click:Connect(function() ScreenGui:Destroy() end)

-- 顶部横向 5 标签栏（替代老旧侧边栏）
local TabBar = Instance.new("Frame", Main)
TabBar.Size = UDim2.new(1, -20, 0, 32)
TabBar.Position = UDim2.new(0, 10, 0, 48)
TabBar.BackgroundColor3 = T.Side
TabBar.BorderSizePixel = 0
Instance.new("UICorner", TabBar).CornerRadius = UDim.new(0, 8)
local tabLayout = Instance.new("UIListLayout", TabBar)
tabLayout.FillDirection = Enum.FillDirection.Horizontal
tabLayout.Padding = UDim.new(0, 4)

local Content = Instance.new("Frame", Main)
Content.Size = UDim2.new(1, -20, 1, -94)
Content.Position = UDim2.new(0, 10, 0, 86)
Content.BackgroundTransparency = 1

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
    pg.Visible = false
    Pages[name] = pg
    Tabs[name] = tb
    tb.MouseButton1Click:Connect(function()
        for k, p in pairs(Pages) do p.Visible = (k == name) end
        for k, b in pairs(Tabs) do
            b.BackgroundColor3 = (k == name) and T.On or T.Side
            b.TextColor3 = (k == name) and Color3.new(1, 1, 1) or Color3.fromRGB(180, 190, 205)
        end
    end)
    return pg
end

local PFarm = makeTabPage("Farm")
local PExtra = makeTabPage("Extra")
local PTool = makeTabPage("Tool")
local PSave = makeTabPage("Save")
local PMusic = makeTabPage("Music")

local function addBtn(parent, text, x, y, w, h, col)
    local b = Instance.new("TextButton", parent)
    b.Position = UDim2.new(0, x, 0, y)
    b.Size = UDim2.new(0, w, 0, h)
    b.BackgroundColor3 = col or T.Off
    b.Text = text
    b.TextColor3 = T.Text
    b.Font = Enum.Font.GothamBold
    b.TextSize = 12
    Instance.new("UICorner", b).CornerRadius = UDim.new(0, 7)
    return b
end

-- Tool 页采用 4 列网格排列 28 种灾难
local KeyBtn = addBtn(PTool, "只拿钥匙", 0, 4, 120, 30, T.Card)
local AidBtn = addBtn(PTool, "拿急救包", 128, 4, 120, 30, T.Card)
local PtsBtn = addBtn(PTool, "加 10000 积分", 256, 4, 140, 30, T.On)
KeyBtn.MouseButton1Click:Connect(function() pcall(function() ReplicatedStorage.Misc.Key:FireServer() end); Notify("已拿钥匙") end)
AidBtn.MouseButton1Click:Connect(function() pcall(function() ReplicatedStorage.Misc.FirstAid:FireServer() end); Notify("已拿急救包") end)
PtsBtn.MouseButton1Click:Connect(function() pcall(function() ReplicatedStorage.Misc.Points:FireServer(10000) end); Notify("已加积分 +10000") end)

local gridWrap = Instance.new("Frame", PTool)
gridWrap.Position = UDim2.new(0, 0, 0, 44)
gridWrap.Size = UDim2.new(1, -6, 0, 280)
gridWrap.BackgroundTransparency = 1
local grid = Instance.new("UIGridLayout", gridWrap)
grid.CellSize = UDim2.new(0.25, -4, 0, 30)
grid.CellPadding = UDim2.new(0, 4, 0, 4)

for _, item in ipairs(DisasterList) do
    local dName, rName = item[1], item[2]
    local btn = Instance.new("TextButton", gridWrap)
    btn.BackgroundColor3 = T.Card
    btn.Text = dName
    btn.TextColor3 = T.Text
    btn.Font = Enum.Font.Gotham
    btn.TextSize = 11
    Instance.new("UICorner", btn).CornerRadius = UDim.new(0, 6)
    btn.MouseButton1Click:Connect(function()
        local ok = pcall(function() ReplicatedStorage.VIPServer.Disasters[rName]:FireServer() end)
        Notify(ok and ("已排队: " .. dName) or "排队失败 (需 3.1/VIP)")
    end)
end

-- Farm / Extra / Save / Music 核心按钮
local AutoBtn = addBtn(PFarm, "Auto Farm", 0, 6, 240, 34, T.Off)
AutoBtn.MouseButton1Click:Connect(function()
    Settings.AutoFarm = not Settings.AutoFarm
    AutoBtn.BackgroundColor3 = Settings.AutoFarm and T.On or T.Off
end)

local KeyEnterBtn = addBtn(PFarm, "拿钥匙 → 到避难所门", 250, 6, 240, 34, T.On)
KeyEnterBtn.MouseButton1Click:Connect(function()
    pcall(function() ReplicatedStorage.Misc.Key:FireServer() end)
    Notify("已触发拿钥匙流程")
end)

local GodBtn = addBtn(PExtra, "God / 锁血", 0, 6, 160, 34, T.Off)
GodBtn.MouseButton1Click:Connect(function()
    Settings.God = not Settings.God
    GodBtn.BackgroundColor3 = Settings.God and T.On or T.Off
end)

local SavePosBtn = addBtn(PSave, "保存当前位置", 0, 6, 155, 34, T.On)
local LoadPosBtn = addBtn(PSave, "传送到保存位置", 165, 6, 155, 34, T.Off)
local HopBtn = addBtn(PSave, "Server Hop", 330, 6, 155, 34, T.Card)
SavePosBtn.MouseButton1Click:Connect(function()
    local c = LocalPlayer.Character
    local h = c and c:FindFirstChild("HumanoidRootPart")
    if h then savedCFrame = h.CFrame; Notify("位置已保存") end
end)
LoadPosBtn.MouseButton1Click:Connect(function()
    local c = LocalPlayer.Character
    local h = c and c:FindFirstChild("HumanoidRootPart")
    if h and savedCFrame then h.CFrame = savedCFrame; Notify("已传送") end
end)
HopBtn.MouseButton1Click:Connect(function() pcall(function() TeleportService:Teleport(PLACE_ID, LocalPlayer) end) end)

local MuteBtn = addBtn(PMusic, "静音 / 取消静音", 0, 6, 200, 34, T.Off)
MuteBtn.MouseButton1Click:Connect(function()
    Settings.MusicMuted = not Settings.MusicMuted
    pcall(function() SoundService.Volume = Settings.MusicMuted and 0 or Settings.MusicVolume end)
    MuteBtn.BackgroundColor3 = Settings.MusicMuted and T.On or T.Off
end)

Pages["Farm"].Visible = true
Tabs["Farm"].BackgroundColor3 = T.On
Tabs["Farm"].TextColor3 = Color3.new(1, 1, 1)

-- Dragging
local dragging, dragStart, startPos
TitleBar.InputBegan:Connect(function(i)
    if i.UserInputType == Enum.UserInputType.MouseButton1 or i.UserInputType == Enum.UserInputType.Touch then
        dragging = true; dragStart = i.Position; startPos = Main.Position
    end
end)
TitleBar.InputEnded:Connect(function(i)
    if i.UserInputType == Enum.UserInputType.MouseButton1 or i.UserInputType == Enum.UserInputType.Touch then dragging = false end
end)
UserInputService.InputChanged:Connect(function(i)
    if dragging and (i.UserInputType == Enum.UserInputType.MouseMovement or i.UserInputType == Enum.UserInputType.Touch) then
        local d = i.Position - dragStart
        Main.Position = UDim2.new(startPos.X.Scale, startPos.X.Offset + d.X, startPos.Y.Scale, startPos.Y.Offset + d.Y)
    end
end)

Notify("灾难警告 VIP 翻新版已加载 · " .. T.Name)
`;
