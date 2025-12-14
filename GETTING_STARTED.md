# 🚀 快速開始指南

恭喜！你的 IconForge IntelliSense VSCode 插件專案已經建立完成！

## 📁 專案結構

```
vscode-iconforge/
├── src/
│   ├── extension.ts              # 插件入口
│   ├── types/
│   │   └── index.ts              # TypeScript 型別定義
│   ├── utils/
│   │   └── iconLoader.ts         # 圖示載入器
│   └── providers/
│       ├── completionProvider.ts # 自動補全
│       └── hoverProvider.ts      # Hover 預覽
├── .vscode/
│   ├── launch.json               # 除錯配置
│   └── tasks.json                # 建置任務
├── package.json                  # 套件配置
├── tsconfig.json                 # TypeScript 配置
└── README.md                     # 說明文件
```

## 🔧 立即開始

### 步驟 1: 安裝依賴

```bash
cd /Users/chien-wei/work/vscode-iconforge
npm install
```

### 步驟 2: 編譯專案

```bash
npm run compile
```

### 步驟 3: 啟動除錯模式

在 VSCode 中：

1. 開啟 `vscode-iconforge` 資料夾
2. 按 `F5` 或點擊「執行 > 開始偵錯」
3. 會開啟一個新的 VSCode 視窗（Extension Development Host）
4. 在新視窗中開啟 IconForge 專案（例如 `/Users/chien-wei/work/iconforge`）

### 步驟 4: 測試功能

在新視窗中：

1. **測試自動補全**
   - 開啟一個 `.tsx` 檔案
   - 輸入 `<Icon name="`
   - 應該會看到圖示清單

2. **測試 Hover 預覽**
   - 將滑鼠移到 `<Icon name="home" />` 的 `"home"` 上
   - 應該會看到圖示預覽

3. **查看狀態列**
   - 右下角會顯示載入的圖示數量

## 📝 已實作的功能

### ✅ 自動補全（CompletionProvider）

- 在 `<Icon name="` 後自動觸發
- 顯示所有可用圖示
- 支援 TypeScript React、JavaScript React
- 顯示圖示大小和路徑資訊

### ✅ Hover 預覽（HoverProvider）

- 滑鼠移到圖示名稱顯示預覽
- 使用 base64 編碼顯示 SVG
- 顯示檔案大小和路徑
- 提供使用範例

### ✅ 圖示載入器（IconLoader）

- 從 `src/generated/icons/react/types.ts` 讀取圖示名稱
- 自動補充 SVG 檔案資訊
- 監聽檔案變更自動更新

### ✅ 指令

- `IconForge: Refresh Icons` - 重新載入圖示
- `IconForge: Show Icon Browser` - 顯示圖示清單（暫時）

## 🔍 測試建議

### 測試專案設定

在 IconForge 專案中確保：

```bash
# 1. 已安裝 IconForge
cd /Users/chien-wei/work/iconforge
pnpm install

# 2. 已初始化
npx iconforge init

# 3. 有一些 SVG 圖示
ls src/assets/icons/
# 應該要有 .svg 檔案

# 4. 已生成元件
npx iconforge build

# 5. 確認生成的檔案存在
ls src/generated/icons/react/
# 應該要有 types.ts, Icon.tsx, SvgSymbols.tsx
```

### 建立測試檔案

建立 `src/test.tsx`：

```tsx
import { Icon } from '@/generated/icons/react';

export function TestComponent() {
  return (
    <div>
      {/* 測試 1: 自動補全 - 在這裡輸入 <Icon name=" 看看 */}

      {/* 測試 2: Hover 預覽 - 滑鼠移到 "home" 上 */}
      <Icon name="home" size={24} />

      {/* 測試 3: 多個圖示 */}
      <Icon name="search" size={20} />
      <Icon name="user" size={24} />
    </div>
  );
}
```

## 🐛 除錯技巧

### 查看控制台輸出

在 Extension Development Host 視窗：

1. 按 `Cmd/Ctrl + Shift + P`
2. 輸入 `Developer: Toggle Developer Tools`
3. 切換到 Console 標籤
4. 應該會看到：
   ```
   IconForge IntelliSense is now active!
   IconLoader: 載入了 X 個圖示
   ```

### 如果插件沒有啟動

檢查：

1. 是否有 `iconforge.config.ts` 檔案？
2. 執行指令：`Developer: Show Running Extensions`
3. 搜尋 `iconforge-intellisense`

### 如果沒有自動補全

檢查：

1. 檔案類型是否為 `.tsx` 或 `.jsx`？
2. 是否在 `<Icon name="` 後面？
3. 控制台是否有錯誤訊息？

## 🎨 下一步：擴展功能

### 建議的進階功能

1. **圖示瀏覽器 Webview**
   - 建立檔案：`src/views/iconBrowser.ts`
   - 使用 Webview API 顯示圖示網格
   - 點擊可複製程式碼

2. **診斷功能**
   - 建立檔案：`src/providers/diagnosticProvider.ts`
   - 檢測不存在的圖示名稱
   - 顯示紅色波浪線錯誤

3. **快速修復**
   - 建立檔案：`src/providers/codeActionProvider.ts`
   - 提供圖示名稱建議
   - 一鍵修正錯誤

4. **讀取配置檔**
   - 建立檔案：`src/utils/configReader.ts`
   - 動態讀取 `iconforge.config.ts`
   - 支援多個 srcDirs

## 📚 參考資源

### VSCode API 文件

- [Extension API](https://code.visualstudio.com/api)
- [CompletionItemProvider](https://code.visualstudio.com/api/references/vscode-api#CompletionItemProvider)
- [HoverProvider](https://code.visualstudio.com/api/references/vscode-api#HoverProvider)
- [Webview API](https://code.visualstudio.com/api/extension-guides/webview)

### 範例專案

- [Iconify IntelliSense](https://github.com/antfu/vscode-iconify)
- [Tailwind CSS IntelliSense](https://github.com/tailwindlabs/tailwindcss-intellisense)

## 💬 需要幫助？

如果遇到問題：

1. 檢查控制台的錯誤訊息
2. 確認 IconForge 專案設定正確
3. 嘗試重新啟動 Extension Development Host
4. 查看 `/Users/chien-wei/work/iconforge/VSCode插件開發指南.md`

## 🎉 開發愉快！

你現在有一個完整的 VSCode 插件專案架構！開始實驗、測試和擴展功能吧！
