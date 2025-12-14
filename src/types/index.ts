/**
 * 圖示資訊介面
 */
export interface IconInfo {
  /** 圖示名稱 */
  name: string;
  /** SVG 檔案路徑 */
  svgPath?: string;
  /** 檔案大小（bytes） */
  size?: number;
}

/**
 * IconForge 配置介面
 */
export interface IconForgeConfig {
  /** SVG 來源目錄 */
  srcDirs: string[];
  /** 輸出配置 */
  output: {
    /** 輸出目錄 */
    dir: string;
    /** 輸出格式 */
    formats: {
      svg?: boolean;
      typescript?: boolean;
      react?: boolean;
    };
  };
  /** 顏色處理策略 */
  colorProcessing?: {
    strategy?: 'currentColor' | 'strip' | 'preserve';
    preserveColors?: string[];
  };
}
