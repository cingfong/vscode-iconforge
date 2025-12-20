import * as vscode from 'vscode';
import { IconLoader } from '../utils/iconLoader';

/**
 * DecoratorProvider 負責在程式碼中顯示 SVG 圖示預覽
 * 將 name="xxx" 中的圖示名稱替換顯示為實際的 SVG 圖示
 */
export class DecoratorProvider {
  private iconLoader: IconLoader;
  private disposables: vscode.Disposable[] = [];

  // 保存當前使用的裝飾器類型，用於清理
  private activeDecorationTypes = new Map<string, vscode.TextEditorDecorationType>();

  // Icon name 的正則表達式：匹配 name="xxx" 或 name='xxx' 中的引號內容
  private readonly iconNameRegex = /name=(["'])([^"']+)\1/g;

  constructor(iconLoader: IconLoader) {
    this.iconLoader = iconLoader;
  }

  /**
   * 註冊裝飾器並開始監聽文件變化
   */
  register(context: vscode.ExtensionContext): void {
    // 當前活動編輯器變化時更新裝飾
    this.disposables.push(
      vscode.window.onDidChangeActiveTextEditor(editor => {
        if (editor) {
          this.updateDecorations(editor);
        }
      })
    );

    // 文件內容變化時更新裝飾
    this.disposables.push(
      vscode.workspace.onDidChangeTextDocument(event => {
        const editor = vscode.window.activeTextEditor;
        if (editor && event.document === editor.document) {
          this.updateDecorations(editor);
        }
      })
    );

    // 游標位置變化時更新裝飾（重要！讓 focus 時顯示原始文字）
    this.disposables.push(
      vscode.window.onDidChangeTextEditorSelection(event => {
        this.updateDecorations(event.textEditor);
      })
    );

    // 監聽圖示變更事件
    this.disposables.push(
      this.iconLoader.onIconsChanged(() => {
        // 清除所有快取的裝飾器類型（這樣會強制重新載入 SVG）
        this.clearAllDecorationTypes();

        // 刷新所有打開的編輯器
        vscode.window.visibleTextEditors.forEach(editor => {
          this.updateDecorations(editor);
        });
      })
    );

    // 立即為當前編輯器更新裝飾
    if (vscode.window.activeTextEditor) {
      this.updateDecorations(vscode.window.activeTextEditor);
    }

    context.subscriptions.push(...this.disposables);
  }

  /**
   * 更新指定編輯器的裝飾
   */
  private async updateDecorations(editor: vscode.TextEditor): Promise<void> {
    const document = editor.document;

    // 只處理 TypeScript/JavaScript React 檔案
    if (!['typescriptreact', 'javascriptreact'].includes(document.languageId)) {
      // 清理裝飾
      this.clearDecorations(editor);
      return;
    }

    const text = document.getText();
    const decorationsMap = new Map<string, vscode.DecorationOptions[]>();

    // 取得目前游標所在的所有選擇範圍（支援多游標和選取）
    const selections = editor.selections;

    // 找到所有 name="xxx" 的位置
    let match;
    this.iconNameRegex.lastIndex = 0; // 重置正則表達式

    while ((match = this.iconNameRegex.exec(text)) !== null) {
      const quoteChar = match[1]; // " 或 '
      const iconName = match[2]; // 圖示名稱（引號內的內容）
      const icon = this.iconLoader.getIconByName(iconName);

      if (!icon?.svgPath) {
        continue; // 跳過沒有 SVG 路徑的圖示
      }

      // 計算 name="xxx" 的完整範圍（包含 name= 和引號）
      const matchStart = match.index;
      const matchEnd = match.index + match[0].length;

      // 計算引號內文字的位置（不包含引號，只替換引號內的內容）
      const quoteStartIndex = match.index + match[0].indexOf(quoteChar) + 1; // +1 跳過開頭引號
      const quoteEndIndex = quoteStartIndex + iconName.length; // 引號內文字的結束位置

      const startPos = document.positionAt(quoteStartIndex);
      const endPos = document.positionAt(quoteEndIndex);
      const range = new vscode.Range(startPos, endPos);

      // 檢查游標或選取是否與這個屬性重疊（精確檢測）
      const isCursorInRange = selections.some(selection => {
        const selStart = document.offsetAt(selection.start);
        const selEnd = document.offsetAt(selection.end);

        // 如果游標或選取範圍與 name="xxx" 這整個屬性有重疊，就顯示原始文字
        return !(selEnd < matchStart || selStart > matchEnd);
      });

      if (isCursorInRange) {
        continue; // 跳過這個裝飾，讓使用者可以看到原始文字
      }

      // 取得或建立該 SVG 的裝飾類型
      if (!decorationsMap.has(icon.svgPath)) {
        decorationsMap.set(icon.svgPath, []);
      }

      // 建立 hover 訊息，包含 SVG 圖示預覽
      const hoverMessage = new vscode.MarkdownString();
      hoverMessage.supportHtml = true;
      hoverMessage.isTrusted = true; // 允許顯示圖片

      // 使用 Markdown 語法嵌入圖片（VSCode 支援本地檔案路徑）
      hoverMessage.appendMarkdown(`### 圖示: \`${iconName}\`\n\n`);
      hoverMessage.appendMarkdown(`![${iconName}](${vscode.Uri.file(icon.svgPath).toString()}|width=64,height=64)\n\n`);

      // 添加裝飾選項
      decorationsMap.get(icon.svgPath)!.push({
        range,
        hoverMessage,
      });
    }

    // 清除之前的所有裝飾
    this.clearDecorations(editor);

    // 應用新的裝飾
    for (const [svgPath, decorations] of decorationsMap.entries()) {
      // 複用或建立裝飾器類型
      let decorationType = this.activeDecorationTypes.get(svgPath);
      if (!decorationType) {
        decorationType = this.createDecorationType(svgPath);
        this.activeDecorationTypes.set(svgPath, decorationType);
      }

      editor.setDecorations(decorationType, decorations);
    }
  }

  /**
   * 清理編輯器中的所有裝飾
   */
  private clearDecorations(editor: vscode.TextEditor): void {
    for (const decorationType of this.activeDecorationTypes.values()) {
      editor.setDecorations(decorationType, []);
    }
  }

  /**
   * 清除所有快取的裝飾器類型（用於強制刷新 SVG）
   */
  private clearAllDecorationTypes(): void {
    // 先清除所有編輯器中的裝飾
    vscode.window.visibleTextEditors.forEach(editor => {
      this.clearDecorations(editor);
    });

    // 然後釋放所有裝飾器類型
    for (const decorationType of this.activeDecorationTypes.values()) {
      decorationType.dispose();
    }

    // 清空快取
    this.activeDecorationTypes.clear();
  }

  /**
   * 建立裝飾類型，將文字替換為 SVG 圖示顯示
   */
  private createDecorationType(svgPath: string): vscode.TextEditorDecorationType {
    return vscode.window.createTextEditorDecorationType({
      // 完全移除文字佔據的空間
      textDecoration: 'none; font-size: 0; letter-spacing: -100em',
      // 在文字位置顯示 SVG 圖示
      before: {
        contentIconPath: vscode.Uri.file(svgPath),
        margin: '0 2px 0 0', // 右邊距 2px，與後續內容保持間距
        width: '16px', // 圖示寬度
        height: '16px', // 圖示高度
      },
    });
  }

  /**
   * 清理資源
   */
  dispose(): void {
    // 清理所有裝飾器類型
    for (const decorationType of this.activeDecorationTypes.values()) {
      decorationType.dispose();
    }
    this.activeDecorationTypes.clear();

    // 清理事件監聽器
    this.disposables.forEach(d => d.dispose());
  }
}

/**
 * 註冊 DecoratorProvider
 */
export function registerDecoratorProvider(
  context: vscode.ExtensionContext,
  iconLoader: IconLoader
): void {
  const provider = new DecoratorProvider(iconLoader);
  provider.register(context);
}
