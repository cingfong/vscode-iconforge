import * as vscode from 'vscode';
import { IconLoader } from './utils/iconLoader';
import { registerCompletionProvider } from './providers/completionProvider';
import { registerHoverProvider } from './providers/hoverProvider';
import { registerDecoratorProvider } from './providers/decoratorProvider';

let iconLoader: IconLoader | undefined;
let outputChannel: vscode.OutputChannel | undefined;

export async function activate(context: vscode.ExtensionContext) {
  console.log('IconForge IntelliSense is now active!');

  const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;

  if (!workspaceRoot) {
    vscode.window.showWarningMessage('請在工作區中開啟一個專案');
    return;
  }

  // 初始化 IconLoader
  iconLoader = new IconLoader(workspaceRoot);
  await iconLoader.initialize();

  const iconCount = iconLoader.getIcons().length;
  console.log(`載入了 ${iconCount} 個圖示`);

  if (iconCount === 0) {
    vscode.window.showInformationMessage(
      'IconForge: 未找到圖示。請確保已執行 "iconforge build"。'
    );
  }

  // 註冊 Providers
  registerCompletionProvider(context, iconLoader);
  registerHoverProvider(context, iconLoader);
  registerDecoratorProvider(context, iconLoader); // 註冊圖示預覽裝飾器

  // 註冊指令：重新載入圖示
  context.subscriptions.push(
    vscode.commands.registerCommand('iconforge.refreshIcons', async () => {
      await iconLoader?.loadIcons();
      const count = iconLoader?.getIcons().length || 0;
      vscode.window.showInformationMessage(`IconForge: 已重新載入 ${count} 個圖示`);
    })
  );

  // 創建共用的輸出頻道
  outputChannel = vscode.window.createOutputChannel('IconForge');
  context.subscriptions.push(outputChannel);

  // 註冊指令：顯示圖示瀏覽器
  context.subscriptions.push(
    vscode.commands.registerCommand('iconforge.showIconBrowser', async () => {
      const icons = iconLoader?.getIcons() || [];
      const iconsWithPath = icons.filter(i => i.svgPath).length;
      const iconsWithoutPath = icons.length - iconsWithPath;

      if (!outputChannel) {
        return;
      }

      // 清空之前的輸出
      outputChannel.clear();

      // 顯示摘要資訊
      outputChannel.appendLine('╔══════════════════════════════════════════════════════╗');
      outputChannel.appendLine('║           IconForge 圖示資訊                         ║');
      outputChannel.appendLine('╚══════════════════════════════════════════════════════╝\n');
      outputChannel.appendLine(`📊 總圖示數量: ${icons.length}`);
      outputChannel.appendLine(`✅ 有 SVG 預覽: ${iconsWithPath}`);
      outputChannel.appendLine(`❌ 無 SVG 預覽: ${iconsWithoutPath}`);
      outputChannel.appendLine('\n' + '─'.repeat(56) + '\n');

      if (icons.length === 0) {
        outputChannel.appendLine('⚠️  未找到任何圖示');
        outputChannel.appendLine('\n建議：');
        outputChannel.appendLine('1. 確保已執行 "iconforge build"');
        outputChannel.appendLine('2. 檢查 iconforge.config.ts 設定是否正確');
        outputChannel.appendLine('3. 確認 src/assets/icons 目錄中有 SVG 檔案');
      } else {
        // 顯示所有圖示列表
        outputChannel.appendLine('📋 圖示列表:\n');

        icons.forEach((icon, index) => {
          if (!outputChannel) {
            return;
          }

          const status = icon.svgPath ? '✓' : '✗';
          const size = icon.size ? `(${(icon.size / 1024).toFixed(2)} KB)` : '';
          outputChannel.appendLine(`${(index + 1).toString().padStart(3)}. ${status} ${icon.name} ${size}`);

          if (icon.svgPath) {
            outputChannel.appendLine(`     📁 ${icon.svgPath}`);
          }

          if ((index + 1) % 10 === 0 && index < icons.length - 1) {
            outputChannel.appendLine('');
          }
        });
      }

      outputChannel.appendLine('\n' + '─'.repeat(56));
      outputChannel.appendLine(`\n⏰ 更新時間: ${new Date().toLocaleString('zh-TW')}`);
      outputChannel.show();

      // 同時顯示簡單的訊息通知
      vscode.window.showInformationMessage(
        `IconForge: 共 ${icons.length} 個圖示 (${iconsWithPath} 個有預覽)`
      );
    })
  );

  // 狀態列項目
  const statusBarItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    100
  );
  statusBarItem.text = `$(symbol-color) ${iconCount} icons`;
  statusBarItem.tooltip = 'IconForge 圖示數量';
  statusBarItem.command = 'iconforge.showIconBrowser';
  statusBarItem.show();

  context.subscriptions.push(statusBarItem);

  vscode.window.showInformationMessage(
    `IconForge IntelliSense 已啟動！載入了 ${iconCount} 個圖示`
  );
}

export function deactivate() {
  iconLoader?.dispose();
}
