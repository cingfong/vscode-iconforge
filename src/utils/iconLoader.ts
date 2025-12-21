import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs/promises';
import { IconInfo } from '../types';

/**
 * IconLoader 負責載入和管理圖示資訊
 */
export class IconLoader {
  private icons: IconInfo[] = [];
  private workspaceRoot: string;
  private watcher?: vscode.FileSystemWatcher;
  private svgWatcher?: vscode.FileSystemWatcher;

  // 事件發射器：當圖示更新時通知訂閱者
  private onIconsChangedEmitter = new vscode.EventEmitter<void>();
  public readonly onIconsChanged = this.onIconsChangedEmitter.event;

  constructor(workspaceRoot: string) {
    this.workspaceRoot = workspaceRoot;
  }

  /**
   * 初始化：載入圖示並設定監聽器
   */
  async initialize(): Promise<void> {
    await this.loadIcons();
    this.setupWatcher();
  }

  /**
   * 載入所有圖示資訊
   */
  async loadIcons(): Promise<void> {
    this.icons = [];

    try {
      // 從生成的 types.ts 讀取圖示名稱
      const typesPath = path.join(
        this.workspaceRoot,
        'src/generated/icons/react/types.ts'
      );

      const typeContent = await fs.readFile(typesPath, 'utf-8');

      // 解析 IconName 型別
      // export type IconName = 'home' | 'search' | ...;
      const match = typeContent.match(/export type IconName\s*=\s*([^;]+);/);

      if (match) {
        const iconNames = match[1]
          .split('|')
          .map(s => s.trim())
          .filter(s => s.startsWith("'") || s.startsWith('"'))
          .map(s => s.slice(1, -1));

        this.icons = iconNames.map(name => ({ name }));

        // 嘗試補充 SVG 檔案資訊
        await this.enrichIconInfo();
      }
    } catch (error) {
      console.error('載入圖示失敗:', error);
      // 如果無法從 types.ts 載入，嘗試直接掃描 SVG 目錄
      await this.scanSvgDirectories();
    }

    console.log(`IconLoader: 載入了 ${this.icons.length} 個圖示`);
  }

  /**
   * 補充圖示的 SVG 路徑和大小資訊
   */
  private async enrichIconInfo(): Promise<void> {
    const srcDirs = ['src/assets/icons']; // 預設路徑，之後可以從配置讀取

    for (const srcDir of srcDirs) {
      const fullPath = path.join(this.workspaceRoot, srcDir);

      try {
        const files = await fs.readdir(fullPath);

        for (const file of files) {
          if (file.endsWith('.svg')) {
            const iconName = file.replace('.svg', '');
            const icon = this.icons.find(i => i.name === iconName);

            if (icon) {
              icon.svgPath = path.join(fullPath, file);

              try {
                const stats = await fs.stat(icon.svgPath);
                icon.size = stats.size;
              } catch {
                // 忽略錯誤
              }
            }
          }
        }
      } catch {
        // 目錄不存在，忽略
      }
    }
  }

  /**
   * 直接掃描 SVG 目錄（備用方案）
   */
  private async scanSvgDirectories(): Promise<void> {
    const srcDirs = ['src/assets/icons'];

    for (const srcDir of srcDirs) {
      const fullPath = path.join(this.workspaceRoot, srcDir);

      try {
        const files = await fs.readdir(fullPath);

        for (const file of files) {
          if (file.endsWith('.svg')) {
            const iconName = file.replace('.svg', '');
            const svgPath = path.join(fullPath, file);

            try {
              const stats = await fs.stat(svgPath);

              this.icons.push({
                name: iconName,
                svgPath,
                size: stats.size,
              });
            } catch {
              // 忽略錯誤
            }
          }
        }
      } catch {
        // 目錄不存在，忽略
      }
    }
  }

  /**
   * 取得所有圖示
   */
  getIcons(): IconInfo[] {
    return this.icons;
  }

  /**
   * 根據名稱取得圖示
   */
  getIconByName(name: string): IconInfo | undefined {
    return this.icons.find(i => i.name === name);
  }

  /**
   * 取得圖示的 SVG 內容
   */
  async getIconSvgContent(iconName: string): Promise<string | null> {
    const icon = this.getIconByName(iconName);

    if (!icon?.svgPath) {
      return null;
    }

    try {
      return await fs.readFile(icon.svgPath, 'utf-8');
    } catch {
      return null;
    }
  }

  /**
   * 設定檔案監聽器
   */
  private setupWatcher(): void {
    // 監聽 types.ts 變更
    this.watcher = vscode.workspace.createFileSystemWatcher(
      '**/generated/icons/react/types.ts'
    );

    this.watcher.onDidChange(async () => {
      await this.loadIcons();
      this.onIconsChangedEmitter.fire();
      vscode.window.showInformationMessage('IconForge: 圖示已更新');
    });

    // 監聽 SVG 檔案變更
    this.svgWatcher = vscode.workspace.createFileSystemWatcher(
      '**/src/assets/icons/*.svg'
    );

    // SVG 檔案變更時重新載入
    this.svgWatcher.onDidChange(async () => {
      await this.loadIcons();
      this.onIconsChangedEmitter.fire();
      vscode.window.showInformationMessage('IconForge: SVG 圖示已更新');
    });

    // SVG 檔案新增時重新載入
    this.svgWatcher.onDidCreate(async () => {
      await this.loadIcons();
      this.onIconsChangedEmitter.fire();
    });

    // SVG 檔案刪除時重新載入
    this.svgWatcher.onDidDelete(async () => {
      await this.loadIcons();
      this.onIconsChangedEmitter.fire();
    });
  }

  /**
   * 清理資源
   */
  dispose(): void {
    this.watcher?.dispose();
    this.svgWatcher?.dispose();
    this.onIconsChangedEmitter.dispose();
  }
}
