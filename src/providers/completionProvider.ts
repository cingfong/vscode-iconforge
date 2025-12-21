import * as vscode from 'vscode';
import { IconLoader } from '../utils/iconLoader';

/**
 * IconCompletionProvider 提供圖示名稱的自動補全功能
 */
export class IconCompletionProvider implements vscode.CompletionItemProvider {
  constructor(private iconLoader: IconLoader) {}

  provideCompletionItems(
    document: vscode.TextDocument,
    position: vscode.Position,
    _token: vscode.CancellationToken,
    _context: vscode.CompletionContext
  ): vscode.CompletionItem[] {
    const lineText = document.lineAt(position).text;
    const linePrefix = lineText.substring(0, position.character);

    // 檢查是否在 Icon 元件的 name 屬性中
    // 匹配 <Icon name=" 或 <Icon name='
    if (!this.isInIconNameAttribute(linePrefix)) {
      return [];
    }

    const icons = this.iconLoader.getIcons();

    return icons.map((icon, index) => {
      const item = new vscode.CompletionItem(
        icon.name,
        vscode.CompletionItemKind.Variable  // 改用 Variable，可能顯示效果更好
      );

      // 設定顯示標籤（在列表中顯示的文字）
      item.label = {
        label: icon.name,
        description: icon.svgPath ? '✓' : '✗'  // 顯示是否有 SVG
      };

      item.detail = `IconForge Icon${icon.svgPath ? '' : ' (無預覽)'}`;

      // 建立文件說明（選中補全項目時顯示的詳細資訊）
      const docs = new vscode.MarkdownString();
      docs.isTrusted = true; // 允許顯示圖片
      docs.supportHtml = true; // 允許 HTML
      docs.supportThemeIcons = true; // 支援主題圖示

      docs.appendMarkdown(`### 圖示: \`${icon.name}\`\n\n`);

      // 在文件說明中顯示 SVG 預覽
      if (icon.svgPath) {
        // 使用 Markdown 語法顯示圖片
        const imageUri = vscode.Uri.file(icon.svgPath);

        // 嘗試多種圖片顯示方式
        docs.appendMarkdown(`![preview](${imageUri.toString()}|width=64,height=64)\n\n`);

        docs.appendMarkdown(`📁 路徑: \`${icon.svgPath}\`\n\n`);

        if (icon.size) {
          docs.appendMarkdown(`📦 大小: ${(icon.size / 1024).toFixed(2)} KB\n\n`);
        }
      } else {
        docs.appendMarkdown(`⚠️ **無 SVG 路徑** - 請確保已執行 \`iconforge build\` 並且圖示檔案存在於 \`src/assets/icons\` 目錄\n\n`);
      }

      docs.appendMarkdown(`---\n\n**使用範例：**\n\n`);
      docs.appendCodeblock(`<Icon name="${icon.name}" size={24} />`, 'tsx');

      item.documentation = docs;

      // 插入文字
      item.insertText = icon.name;

      // 排序：有 SVG 的排前面
      item.sortText = `${icon.svgPath ? '0' : '1'}_${icon.name.padStart(50, '0')}`;

      // 設定為高優先級
      item.preselect = index === 0; // 第一個項目預選

      return item;
    });
  }

  /**
   * 檢查游標是否在 Icon 元件的 name 屬性中
   */
  private isInIconNameAttribute(linePrefix: string): boolean {
    // 匹配各種可能的模式
    const patterns = [
      /<Icon\s+name=["']/,                    // <Icon name="
      /<Icon\s+[^>]*name=["']/,               // <Icon size={24} name="
      /<Icon\s+[^>]*\s+name=["']/,            // 多個屬性
    ];

    return patterns.some(pattern => pattern.test(linePrefix));
  }
}

/**
 * 註冊 CompletionProvider
 */
export function registerCompletionProvider(
  context: vscode.ExtensionContext,
  iconLoader: IconLoader
): void {
  const provider = new IconCompletionProvider(iconLoader);

  // 註冊到多種語言
  const disposable = vscode.languages.registerCompletionItemProvider(
    [
      { scheme: 'file', language: 'typescriptreact' },
      { scheme: 'file', language: 'typescript' },
      { scheme: 'file', language: 'javascriptreact' },
      { scheme: 'file', language: 'javascript' },
    ],
    provider,
    '"',  // 觸發字元：雙引號
    "'"   // 觸發字元：單引號
  );

  context.subscriptions.push(disposable);
  console.log('IconForge CompletionProvider 已註冊');
}
