import * as vscode from 'vscode';
import { IconLoader } from '../utils/iconLoader';

/**
 * IconHoverProvider 提供圖示的 Hover 預覽功能
 */
export class IconHoverProvider implements vscode.HoverProvider {
  constructor(private iconLoader: IconLoader) {}

  async provideHover(
    document: vscode.TextDocument,
    position: vscode.Position,
    token: vscode.CancellationToken
  ): Promise<vscode.Hover | null> {
    // 取得當前位置的文字範圍（引號內的內容）
    const range = document.getWordRangeAtPosition(position, /["']([^"']+)["']/);

    if (!range) {
      return null;
    }

    const lineText = document.lineAt(position).text;

    // 檢查是否在 Icon 元件的 name 屬性中
    if (!lineText.includes('<Icon') || !lineText.includes('name=')) {
      return null;
    }

    // 提取圖示名稱
    const iconName = document.getText(range).replace(/["']/g, '');
    const icon = this.iconLoader.getIconByName(iconName);

    if (!icon) {
      return null;
    }

    // 建立 Hover 內容
    const markdown = new vscode.MarkdownString();
    markdown.isTrusted = true;
    markdown.supportHtml = true;

    markdown.appendMarkdown(`### 🎨 ${icon.name}\n\n`);

    // 嘗試載入 SVG 內容並預覽
    const svgContent = await this.iconLoader.getIconSvgContent(iconName);

    if (svgContent) {
      // 將 SVG 編碼為 base64 data URI
      const svgBase64 = Buffer.from(svgContent).toString('base64');
      const svgDataUri = `data:image/svg+xml;base64,${svgBase64}`;

      markdown.appendMarkdown(
        `<img src="${svgDataUri}" width="64" height="64" />\n\n`
      );
    }

    // 顯示檔案資訊
    if (icon.size) {
      markdown.appendMarkdown(`**大小:** ${(icon.size / 1024).toFixed(2)} KB\n\n`);
    }

    if (icon.svgPath) {
      markdown.appendMarkdown(`**路徑:** \`${icon.svgPath}\`\n\n`);
    }

    // 顯示使用範例
    markdown.appendMarkdown('**使用範例:**\n\n');
    markdown.appendCodeblock(`<Icon name="${iconName}" size={24} />`, 'tsx');

    return new vscode.Hover(markdown, range);
  }
}

/**
 * 註冊 HoverProvider
 */
export function registerHoverProvider(
  context: vscode.ExtensionContext,
  iconLoader: IconLoader
): void {
  const provider = new IconHoverProvider(iconLoader);

  const disposable = vscode.languages.registerHoverProvider(
    [
      { scheme: 'file', language: 'typescriptreact' },
      { scheme: 'file', language: 'typescript' },
      { scheme: 'file', language: 'javascriptreact' },
      { scheme: 'file', language: 'javascript' },
    ],
    provider
  );

  context.subscriptions.push(disposable);
  console.log('IconForge HoverProvider 已註冊');
}
