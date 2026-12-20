import { AnalysisResult } from '@/services/api';

export type RootStackParamList = {
  ScanInput: undefined;
  Scanning: {
    imageUri: string;
  };
  Result: {
    imageUri: string;
    result: AnalysisResult;
  };
};

export interface ScanInputScreenProps {
  onNavigateToScanning?: (imageUri: string) => void;
}

export interface ScanningScreenProps {
  imageUri?: string;
  onNavigateToResult?: (imageUri: string, result: AnalysisResult) => void;
}

export interface ResultScreenProps {
  imageUri?: string;
  result?: AnalysisResult;
  onScanAgain?: () => void;
}
