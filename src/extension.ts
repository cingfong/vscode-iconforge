import * as vscode from 'vscode';
import { IconLoader } from './utils/iconLoader';
import { registerCompletionProvider } from './providers/completionProvider';
import { registerHoverProvider } from './providers/hoverProvider';

let iconLoader: IconLoader | undefined;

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

  // 註冊指令：重新載入圖示
  context.subscriptions.push(
    vscode.commands.registerCommand('iconforge.refreshIcons', async () => {
      await iconLoader?.loadIcons();
      const count = iconLoader?.getIcons().length || 0;
      vscode.window.showInformationMessage(`IconForge: 已重新載入 ${count} 個圖示`);
    })
  );

  // 註冊指令：顯示圖示瀏覽器（暫時顯示清單）
  context.subscriptions.push(
    vscode.commands.registerCommand('iconforge.showIconBrowser', async () => {
      const icons = iconLoader?.getIcons() || [];
      const iconNames = icons.map(i => i.name).join(', ');
      vscode.window.showInformationMessage(
        `可用圖示 (${icons.length}): ${iconNames || '無'}`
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
