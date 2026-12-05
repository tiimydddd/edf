-- Disasters Studio 全能自动识别入口 (Hub Auto-Loader)
-- 用法: loadstring(game:HttpGet("https://raw.githubusercontent.com/tiimydddd/edf/main/loader.lua"))()
print("[Disasters Studio] Hub Loader 启动中...")

local BASE = "https://raw.githubusercontent.com/tiimydddd/edf/main/"
local CACHE_TAG = "?v=" .. tostring(os.time())

local SCRIPTS = {
    [2313058949] = {
        name = "tau mini+ · Tornado Alley Ultimate",
        path = "src/data/tauUpgradedScript.lua",
    },
    [7479931846] = {
        name = "灾难警告 · VIP",
        path = "src/data/disastersUpgradedScript.lua",
    },
}

local function loadRemote(relPath)
    local url = BASE .. relPath .. CACHE_TAG
    local ok, src = pcall(function()
        return game:HttpGet(url)
    end)
    if not ok or type(src) ~= "string" or #src < 32 then
        warn("[Disasters Studio] 拉取失败:", url)
        pcall(function()
            game:GetService("StarterGui"):SetCore("SendNotification", {
                Title = "Disasters Studio",
                Text = "脚本拉取失败，请检查 GitHub 仓库是否为 Public 并已推送 main 分支",
                Duration = 5,
            })
        end)
        return
    end
    local fn, err = loadstring(src)
    if not fn then
        warn("[Disasters Studio] 编译错误:", err)
        return
    end
    fn()
end

local entry = SCRIPTS[game.PlaceId]
if entry then
    pcall(function()
        game:GetService("StarterGui"):SetCore("SendNotification", {
            Title = "Disasters Studio",
            Text = "已识别地图: " .. entry.name,
            Duration = 3,
        })
    end)
    loadRemote(entry.path)
else
    -- 若当前不在预设 PlaceId，默认弹窗提示并加载 tau mini+ 或提供选择
    local Players = game:GetService("Players")
    local LP = Players.LocalPlayer or Players.PlayerAdded:Wait()
    local Gui = Instance.new("ScreenGui")
    Gui.Name = "DisastersStudio_HubPicker"
    Gui.ResetOnSpawn = false
    Gui.DisplayOrder = 999999
    pcall(function()
        local pg = LP:FindFirstChild("PlayerGui") or LP:WaitForChild("PlayerGui", 5)
        Gui.Parent = pg or (typeof(gethui) == "function" and gethui()) or game:GetService("CoreGui")
    end)

    local Box = Instance.new("Frame", Gui)
    Box.Size = UDim2.new(0, 290, 0, 152)
    Box.Position = UDim2.new(0.5, -145, 0.5, -76)
    Box.BackgroundColor3 = Color3.fromRGB(18, 24, 32)
    Box.BorderSizePixel = 0
    Instance.new("UICorner", Box).CornerRadius = UDim.new(0, 12)
    local st = Instance.new("UIStroke", Box)
    st.Color = Color3.fromRGB(217, 119, 6)
    st.Thickness = 1.4

    local T = Instance.new("TextLabel", Box)
    T.Size = UDim2.new(1, -24, 0, 28)
    T.Position = UDim2.new(0, 12, 0, 10)
    T.BackgroundTransparency = 1
    T.Text = "Disasters Studio · 请选择要加载的脚本"
    T.TextColor3 = Color3.new(1, 1, 1)
    T.Font = Enum.Font.GothamBold
    T.TextSize = 13
    T.TextXAlignment = Enum.TextXAlignment.Left

    local Sub = Instance.new("TextLabel", Box)
    Sub.Size = UDim2.new(1, -24, 0, 18)
    Sub.Position = UDim2.new(0, 12, 0, 36)
    Sub.BackgroundTransparency = 1
    Sub.Text = "当前 PlaceId: " .. tostring(game.PlaceId)
    Sub.TextColor3 = Color3.fromRGB(148, 163, 184)
    Sub.Font = Enum.Font.Gotham
    Sub.TextSize = 11
    Sub.TextXAlignment = Enum.TextXAlignment.Left

    local B1 = Instance.new("TextButton", Box)
    B1.Size = UDim2.new(1, -24, 0, 34)
    B1.Position = UDim2.new(0, 12, 0, 62)
    B1.BackgroundColor3 = Color3.fromRGB(185, 28, 28)
    B1.Text = "加载 tau mini+ (Tornado Alley Ultimate)"
    B1.TextColor3 = Color3.new(1, 1, 1)
    B1.Font = Enum.Font.GothamBold
    B1.TextSize = 11
    Instance.new("UICorner", B1).CornerRadius = UDim.new(0, 8)
    B1.MouseButton1Click:Connect(function()
        Gui:Destroy()
        loadRemote("src/data/tauUpgradedScript.lua")
    end)

    local B2 = Instance.new("TextButton", Box)
    B2.Size = UDim2.new(1, -24, 0, 34)
    B2.Position = UDim2.new(0, 12, 0, 104)
    B2.BackgroundColor3 = Color3.fromRGB(30, 64, 50)
    B2.Text = "加载 灾难警告 · VIP (Disaster Warning)"
    B2.TextColor3 = Color3.new(1, 1, 1)
    B2.Font = Enum.Font.GothamBold
    B2.TextSize = 11
    Instance.new("UICorner", B2).CornerRadius = UDim.new(0, 8)
    B2.MouseButton1Click:Connect(function()
        Gui:Destroy()
        loadRemote("src/data/disastersUpgradedScript.lua")
    end)
end
