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
    token: vscode.CancellationToken,
    context: vscode.CompletionContext
  ): vscode.CompletionItem[] {
    const lineText = document.lineAt(position).text;
    const linePrefix = lineText.substring(0, position.character);

    // 檢查是否在 Icon 元件的 name 屬性中
    // 匹配 <Icon name=" 或 <Icon name='
    if (!this.isInIconNameAttribute(linePrefix)) {
      return [];
    }

    const icons = this.iconLoader.getIcons();

    return icons.map(icon => {
      const item = new vscode.CompletionItem(
        icon.name,
        vscode.CompletionItemKind.Value
      );

      item.detail = 'IconForge Icon';

      // 建立文件說明
      const docs = new vscode.MarkdownString();
      docs.appendMarkdown(`**${icon.name}**\n\n`);

      if (icon.size) {
        docs.appendMarkdown(`📦 Size: ${(icon.size / 1024).toFixed(2)} KB\n\n`);
      }

      if (icon.svgPath) {
        docs.appendMarkdown(`📁 Path: \`${icon.svgPath}\`\n\n`);
      }

      docs.appendCodeblock(`<Icon name="${icon.name}" size={24} />`, 'tsx');

      item.documentation = docs;

      // 插入文字
      item.insertText = icon.name;

      // 排序
      item.sortText = icon.name;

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
